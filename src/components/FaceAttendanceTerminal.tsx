import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, CheckCircle2, Fingerprint, Loader2, ShieldCheck, UserPlus, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { averageFaceDescriptors, getSingleFaceDescriptor, loadFaceModels } from "@/lib/faceRecognition";

type FaceStudent = { id: string; name: string; class: string; consentStatus: string };
type MatchResponse = { ok?: boolean; reason?: string; student_ref?: string; match_token?: string; suggested?: "in" | "out"; ambiguous?: boolean };

export function FaceAttendanceTerminal({ students }: { students: FaceStudent[] }) {
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const busyRef = useRef(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [faceReady, setFaceReady] = useState(false);
  const [deviceToken, setDeviceToken] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [enrolling, setEnrolling] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [saving, setSaving] = useState(false);
  const [match, setMatch] = useState<{ student: FaceStudent; token: string; direction: "in" | "out" } | null>(null);
  const [lastMessage, setLastMessage] = useState("");

  const stopCamera = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setCameraActive(false);
    setFaceReady(false);
  };

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  useEffect(() => {
    if (!cameraActive) return;
    let cancelled = false;
    const detect = async () => {
      if (cancelled || busyRef.current || !videoRef.current) return;
      busyRef.current = true;
      try {
        const descriptor = await getSingleFaceDescriptor(videoRef.current);
        if (!cancelled) setFaceReady(Boolean(descriptor));
      } catch {
        if (!cancelled) setFaceReady(false);
      } finally {
        busyRef.current = false;
        if (!cancelled) timerRef.current = window.setTimeout(detect, 650);
      }
    };
    timerRef.current = window.setTimeout(detect, 650);
    return () => {
      cancelled = true;
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [cameraActive]);

  const startCamera = async () => {
    setCameraError("");
    setModelsLoading(true);
    try {
      await loadFaceModels();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 } }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Camera or model loading failed.";
      setCameraError(message);
      toast({ title: "Face camera unavailable", description: message, variant: "destructive" });
    } finally {
      setModelsLoading(false);
    }
  };

  const captureSamples = async () => {
    if (!videoRef.current) throw new Error("Camera is not ready.");
    const samples: Float32Array[] = [];
    for (let index = 0; index < 3; index += 1) {
      const descriptor = await getSingleFaceDescriptor(videoRef.current);
      if (!descriptor) throw new Error("Keep only one face centred in the camera and try again.");
      samples.push(descriptor);
      if (index < 2) await new Promise((resolve) => window.setTimeout(resolve, 700));
    }
    return averageFaceDescriptors(samples);
  };

  const enroll = async () => {
    const student = students.find((item) => item.id === selectedStudent);
    if (!student || student.consentStatus !== "granted") {
      toast({ title: "Guardian consent required", description: "Only students with recorded parent/guardian consent can be enrolled.", variant: "destructive" });
      return;
    }
    setEnrolling(true);
    try {
      const descriptor = await captureSamples();
      const { error } = await supabase.rpc("save_student_face_template", {
        p_student_id: student.id,
        p_descriptor: descriptor,
        p_model: "vladmandic-face-api-1.7.12-128d",
      });
      if (error) throw error;
      toast({ title: "Face template enrolled", description: `${student.name}: descriptor stored securely; camera image was not uploaded.` });
      setLastMessage(`Face enrolment completed for ${student.name}.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Face enrolment failed.";
      toast({ title: "Enrolment failed", description: message, variant: "destructive" });
    } finally {
      setEnrolling(false);
    }
  };

  const verifyFace = async () => {
    if (!deviceToken.trim()) {
      toast({ title: "Kiosk token required", description: "Register a kiosk in the Kiosk Devices tab and paste its one-time token here.", variant: "destructive" });
      return;
    }
    if (!videoRef.current) return;
    setVerifying(true);
    setMatch(null);
    try {
      const descriptor = await getSingleFaceDescriptor(videoRef.current);
      if (!descriptor) throw new Error("One clear face must be visible in the camera.");
      const { data, error } = await supabase.rpc("match_attendance_face", {
        p_device_token: deviceToken.trim(),
        p_descriptor: Array.from(descriptor, (value) => Number(value.toFixed(6))),
        p_threshold: 0.52,
      });
      if (error) throw error;
      const result = data as MatchResponse;
      if (!result?.ok || !result.student_ref || !result.match_token) {
        throw new Error(result?.reason || "No reliable match. Use QR or manual attendance instead.");
      }
      const student = students.find((item) => item.id === result.student_ref);
      if (!student) throw new Error("Matched student is not in the current active student list.");
      setMatch({ student, token: result.match_token, direction: result.suggested === "out" ? "out" : "in" });
      setLastMessage(`Identity matched: ${student.name}. Confirm the attendance action below.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Face verification failed.";
      toast({ title: "Face not verified", description: message, variant: "destructive" });
    } finally {
      setVerifying(false);
    }
  };

  const recordAttendance = async () => {
    if (!match || !deviceToken.trim()) return;
    setSaving(true);
    try {
      const { data, error } = await supabase.rpc("kiosk_record_face", {
        p_device_token: deviceToken.trim(),
        p_match_token: match.token,
        p_direction: match.direction,
        p_idempotency_key: crypto.randomUUID(),
      });
      if (error) throw error;
      const result = data as { ok?: boolean; reason?: string; occurred_at?: string };
      if (!result?.ok) throw new Error(result?.reason || "Attendance was not recorded.");
      toast({ title: `Student ${match.direction === "in" ? "checked in" : "checked out"}`, description: match.student.name });
      setLastMessage(`${match.student.name} — ${match.direction.toUpperCase()} recorded successfully.`);
      setMatch(null);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Attendance could not be recorded.";
      toast({ title: "Attendance failed", description: message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const consentedStudents = students.filter((student) => student.consentStatus === "granted");

  return (
    <div className="grid gap-4 xl:grid-cols-[1.25fr_.75fr]">
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Fingerprint className="h-5 w-5" />Face Attendance Terminal</CardTitle>
          <CardDescription>Camera frames are processed in this browser. Only a 128-number face descriptor is sent to the protected Supabase RPC.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="relative min-h-[280px] overflow-hidden rounded-xl bg-slate-950">
            {cameraActive ? <video ref={videoRef} muted playsInline className="h-full min-h-[280px] w-full object-cover" /> : <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 p-6 text-center text-white"><Camera className="h-10 w-10 text-cyan-300" /><p className="font-medium">Camera is off</p><p className="text-xs text-white/70">Start the camera after entering the kiosk device token.</p></div>}
            {cameraActive && <div className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/70 px-3 py-2 text-xs text-white"><span className={faceReady ? "h-2 w-2 rounded-full bg-emerald-400" : "h-2 w-2 rounded-full bg-amber-400"} />{faceReady ? "One face detected" : "Position one face in view"}</div>}
          </div>
          <div className="flex flex-wrap gap-2">
            {!cameraActive ? <Button onClick={() => void startCamera()} disabled={modelsLoading}>{modelsLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}<Camera className="mr-2 h-4 w-4" />Start face camera</Button> : <Button variant="outline" onClick={stopCamera}><CameraOff className="mr-2 h-4 w-4" />Stop camera</Button>}
            <Button onClick={() => void verifyFace()} disabled={!cameraActive || !faceReady || verifying || !deviceToken.trim()}>{verifying && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}<ShieldCheck className="mr-2 h-4 w-4" />Verify identity</Button>
          </div>
          {cameraError && <p className="text-sm text-destructive">{cameraError}</p>}
          {lastMessage && <div className="rounded-lg border bg-muted/40 p-3 text-sm">{lastMessage}</div>}
          {match && <div className="space-y-3 rounded-xl border border-emerald-500/40 bg-emerald-500/5 p-4"><div className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 text-emerald-600" /><div><div className="font-semibold">{match.student.name}</div><div className="text-xs text-muted-foreground">Class {match.student.class} · Identity verified</div></div></div><div className="flex flex-wrap items-center gap-2"><Badge>{match.direction === "in" ? "Suggested check-in" : "Suggested check-out"}</Badge><Button onClick={() => void recordAttendance()} disabled={saving}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Confirm {match.direction === "in" ? "IN" : "OUT"}</Button><Button variant="outline" onClick={() => setMatch(null)} disabled={saving}>Cancel</Button></div><p className="text-xs text-muted-foreground">The match token expires quickly and can be used only once. Attendance is never auto-recorded without confirmation.</p></div>}
        </CardContent>
      </Card>

      <div className="space-y-4">
        <Card><CardHeader><CardTitle className="text-base">Kiosk authentication</CardTitle><CardDescription>Paste the one-time token generated in Kiosk Devices. Keep it private to this device.</CardDescription></CardHeader><CardContent className="space-y-2"><Label>Device token</Label><Input type="password" autoComplete="off" value={deviceToken} onChange={(event) => { setDeviceToken(event.target.value); setMatch(null); }} placeholder="Paste kiosk token" /></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base flex items-center gap-2"><UserPlus className="h-4 w-4" />Enrol a consented student</CardTitle><CardDescription>Three samples are averaged locally. Only the descriptor is saved; the photo/video is not stored.</CardDescription></CardHeader><CardContent className="space-y-3"><div className="space-y-1"><Label>Student with guardian consent</Label><Select value={selectedStudent} onValueChange={setSelectedStudent}><SelectTrigger><SelectValue placeholder="Select a student" /></SelectTrigger><SelectContent>{consentedStudents.map((student) => <SelectItem key={student.id} value={student.id}>{student.name} · Class {student.class}</SelectItem>)}</SelectContent></Select></div><Button className="w-full" variant="outline" onClick={() => void enroll()} disabled={!cameraActive || !faceReady || !selectedStudent || enrolling}>{enrolling && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}<UserPlus className="mr-2 h-4 w-4" />Capture and enrol face</Button><p className="text-xs text-muted-foreground">{consentedStudents.length} students have recorded guardian consent. Students without consent cannot be enrolled or matched.</p></CardContent></Card>
        <Card><CardContent className="space-y-2 p-4 text-xs text-muted-foreground"><div className="flex items-center gap-2 font-semibold text-foreground"><ShieldCheck className="h-4 w-4 text-emerald-600" />Privacy safeguards</div><p>• Parent/guardian consent is checked again by the database before enrolment.</p><p>• Face matching is limited to active students with granted consent.</p><p>• No raw camera image is uploaded or stored.</p><p>• Use QR/manual attendance whenever a face match is uncertain or consent is unavailable.</p><p>• Revoking consent removes the saved face template.</p></CardContent></Card>
      </div>
    </div>
  );
}
