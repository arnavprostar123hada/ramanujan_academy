import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Camera, CheckCircle2, ClipboardCheck, Fingerprint, MessageCircle, QrCode, RefreshCw, ShieldCheck, Smartphone, UserRoundCheck, XCircle } from "lucide-react";
import { StudentAttendanceScanner } from "@/components/StudentAttendanceScanner";
import { FaceAttendanceTerminal } from "@/components/FaceAttendanceTerminal";
import { FaceAttendanceTerminal } from "@/components/FaceAttendanceTerminal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

type Student = { id: string; name: string; class: string; batch: string | null; parent_name: string | null };
type Consent = { student_id: string; status: "not_requested" | "granted" | "revoked"; guardian_name: string | null; notes: string | null; updated_at: string };

export default function AdminAttendanceHub() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [students, setStudents] = useState<Student[]>([]);
  const [consents, setConsents] = useState<Consent[]>([]);
  const [filter, setFilter] = useState("");
  const [guardianNames, setGuardianNames] = useState<Record<string, string>>({});
  const [consentNotes, setConsentNotes] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deviceName, setDeviceName] = useState("Ramanujan Academy Attendance Kiosk");
  const [branch, setBranch] = useState("Main");
  const [deviceToken, setDeviceToken] = useState<string | null>(null);
  const [deviceLabel, setDeviceLabel] = useState<string | null>(null);
  const [devices, setDevices] = useState<{ id: string; name: string; branch: string; is_active: boolean; last_seen_at: string | null }[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    const [{ data: studentRows, error: studentError }, { data: consentRows, error: consentError }, { data: deviceRows }] = await Promise.all([
      supabase.from("students").select("id,name,class,batch,parent_name").order("name"),
      supabase.from("student_face_consent").select("student_id,status,guardian_name,notes,updated_at"),
      supabase.from("attendance_kiosk_devices").select("id,name,branch,is_active,last_seen_at").order("created_at", { ascending: false }),
    ]);
    if (studentError) toast({ title: "Could not load students", description: studentError.message, variant: "destructive" });
    if (consentError) toast({ title: "Could not load face-consent register", description: consentError.message, variant: "destructive" });
    setStudents((studentRows || []) as Student[]);
    setConsents((consentRows || []) as Consent[]);
    setDevices((deviceRows || []) as typeof devices);
    setLoading(false);
  }, [toast]);

  useEffect(() => {
    let alive = true;
    const verify = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate("/admin"); return; }
      const { data, error } = await supabase.rpc("get_my_access_profile");
      const profile = data?.[0] as { active?: boolean; role?: string } | undefined;
      if (!alive) return;
      if (error || profile?.active !== true || !["admin", "owner"].includes(profile.role || "")) {
        await supabase.auth.signOut();
        navigate("/admin");
        return;
      }
      setAuthorized(true);
      await load();
    };
    void verify();
    return () => { alive = false; };
  }, [load, navigate]);

  const consentByStudent = useMemo(() => new Map(consents.map((item) => [item.student_id, item])), [consents]);
  const filteredStudents = useMemo(() => students.filter((student) =>
    `${student.name} ${student.class} ${student.parent_name || ""}`.toLowerCase().includes(filter.toLowerCase())
  ), [students, filter]);
  const grantedCount = consents.filter((item) => item.status === "granted").length;

  const recordConsent = async (student: Student, status: "granted" | "revoked") => {
    const guardian = (guardianNames[student.id] || "").trim();
    if (status === "granted" && !guardian) {
      toast({ title: "Guardian name required", description: "Record the parent/guardian who provided the signed consent.", variant: "destructive" });
      return;
    }
    setSavingId(student.id);
    const { error } = await supabase.rpc("set_face_consent", {
      p_student_id: student.id,
      p_status: status,
      p_guardian_name: guardian || null,
      p_notes: (consentNotes[student.id] || "").trim() || null,
    });
    setSavingId(null);
    if (error) {
      toast({ title: "Consent could not be saved", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: status === "granted" ? "Guardian consent recorded" : "Consent revoked", description: status === "revoked" ? "Any stored face template is deleted by the database." : "The student is now eligible for biometric enrolment once the face model is installed." });
    await load();
  };

  const registerDevice = async () => {
    if (!deviceName.trim() || !branch.trim()) return;
    const { data, error } = await supabase.rpc("register_kiosk_device", { p_name: deviceName.trim(), p_branch: branch.trim() });
    if (error) {
      toast({ title: "Kiosk registration failed", description: error.message, variant: "destructive" });
      return;
    }
    const result = data as { id?: string; token?: string };
    if (!result?.token) {
      toast({ title: "Kiosk registered", description: "The server did not return a one-time token. Refresh the device list." });
      await load();
      return;
    }
    setDeviceToken(result.token);
    setDeviceLabel(deviceName.trim());
    toast({ title: "Kiosk registered", description: "Copy the device token now. It is shown only once." });
    await load();
  };

  if (!authorized || loading) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading secure attendance workspace…</div>;
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 md:px-8">
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Button asChild variant="ghost" size="sm" className="-ml-3 mb-2"><Link to="/admin/dashboard"><ArrowLeft className="mr-2 h-4 w-4" />Back to dashboard</Link></Button>
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Smart Attendance Centre</h1>
            <p className="text-sm text-muted-foreground">Student QR attendance, kiosk administration and parent-consent register</p>
          </div>
          <Button variant="outline" onClick={load}><RefreshCw className="mr-2 h-4 w-4" />Refresh</Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Card><CardContent className="flex items-center gap-3 p-4"><UserRoundCheck className="h-8 w-8 text-primary" /><div><div className="text-2xl font-bold">{students.length}</div><div className="text-xs text-muted-foreground">Active student records</div></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4"><ShieldCheck className="h-8 w-8 text-emerald-600" /><div><div className="text-2xl font-bold">{grantedCount}</div><div className="text-xs text-muted-foreground">Guardian consents granted</div></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4"><Smartphone className="h-8 w-8 text-primary" /><div><div className="text-2xl font-bold">{devices.filter((d) => d.is_active).length}</div><div className="text-xs text-muted-foreground">Active attendance kiosks</div></div></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4"><MessageCircle className="h-8 w-8 text-primary" /><div><div className="text-sm font-semibold">Communication Centre</div><div className="text-xs text-muted-foreground">Existing parent-message queue</div></div></CardContent></Card>
        </div>

        <Tabs defaultValue="qr" className="space-y-4">
          <TabsList className="grid h-auto w-full grid-cols-4">
            <TabsTrigger value="qr"><QrCode className="mr-2 h-4 w-4" />QR Attendance</TabsTrigger>
            <TabsTrigger value="consent"><ShieldCheck className="mr-2 h-4 w-4" />Face Consent</TabsTrigger>
            <TabsTrigger value="face"><Fingerprint className="mr-2 h-4 w-4" />Face Terminal</TabsTrigger>
            <TabsTrigger value="face"><Fingerprint className="mr-2 h-4 w-4" />Face Terminal</TabsTrigger>
            <TabsTrigger value="kiosk"><Smartphone className="mr-2 h-4 w-4" />Kiosk Devices</TabsTrigger>
          </TabsList>
          <TabsContent value="qr">
            <StudentAttendanceScanner students={students.map(({ id, name, class: studentClass, batch }) => ({ id, name, class: studentClass, batch }))} attendanceDate={new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })} onMarked={load} />
          </TabsContent>
          <TabsContent value="consent" className="space-y-4">
            <Card className="border-amber-500/30">
              <CardHeader><CardTitle className="flex items-center gap-2"><Fingerprint className="h-5 w-5" />Biometric consent register</CardTitle><CardDescription>Face enrolment is permitted only after the parent/guardian has provided and the academy has recorded explicit consent. QR/manual attendance remains available without biometrics.</CardDescription></CardHeader>
              <CardContent className="flex flex-wrap items-start gap-3 text-sm">
                <Badge variant="outline">No automatic consent</Badge><Badge variant="outline">Revocation deletes saved template</Badge>
                <p className="basis-full text-muted-foreground">The consent database and revocation safeguard are connected. The face-capture model files from the ZIP still need to be added to the repository before camera enrolment and live matching can be enabled.</p>
              </CardContent>
            </Card>
            <div className="flex flex-wrap gap-3"><Input className="max-w-sm" value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search student, class or guardian" /><span className="self-center text-xs text-muted-foreground">{filteredStudents.length} students</span></div>
            <div className="space-y-3">
              {filteredStudents.map((student) => {
                const consent = consentByStudent.get(student.id);
                const status = consent?.status || "not_requested";
                return <Card key={student.id}><CardContent className="grid gap-3 p-4 lg:grid-cols-[1fr_1.2fr_auto] lg:items-center">
                  <div><div className="font-semibold">{student.name}</div><div className="text-xs text-muted-foreground">Class {student.class}{student.batch ? ` · ${student.batch}` : ""} · Parent: {student.parent_name || "Not recorded"}</div></div>
                  <div className="space-y-2">
                    <Input value={guardianNames[student.id] ?? consent?.guardian_name ?? ""} onChange={(e) => setGuardianNames((prev) => ({ ...prev, [student.id]: e.target.value }))} placeholder="Parent/guardian name on consent form" />
                    <Textarea rows={2} value={consentNotes[student.id] ?? consent?.notes ?? ""} onChange={(e) => setConsentNotes((prev) => ({ ...prev, [student.id]: e.target.value }))} placeholder="Consent form reference / date / notes (no sensitive details)" />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={status === "granted" ? "default" : status === "revoked" ? "destructive" : "secondary"}>{status.replace("_", " ")}</Badge>
                    <Button size="sm" disabled={savingId === student.id || status === "granted"} onClick={() => void recordConsent(student, "granted")}><CheckCircle2 className="mr-1 h-4 w-4" />Record consent</Button>
                    {status === "granted" && <Button size="sm" variant="outline" disabled={savingId === student.id} onClick={() => void recordConsent(student, "revoked")}><XCircle className="mr-1 h-4 w-4" />Revoke</Button>}
                  </div>
                </CardContent></Card>;
              })}
              {filteredStudents.length === 0 && <Card><CardContent className="p-8 text-center text-muted-foreground">No matching students.</CardContent></Card>}
            </div>
          </TabsContent>
          <TabsContent value="face" className="space-y-4">
            <Card className="border-amber-500/30">
              <CardHeader><CardTitle className="flex items-center gap-2"><Fingerprint className="h-5 w-5" />Consent-gated biometric attendance</CardTitle><CardDescription>Face recognition runs locally in the browser. Only a face descriptor is sent to the protected Supabase functions; raw camera frames are not uploaded.</CardDescription></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">Use only after verifying the guardian consent record. A non-biometric QR/manual attendance option remains available for every student.</p></CardContent>
            </Card>
            <FaceAttendanceTerminal students={students.map((student) => ({ id: student.id, name: student.name, class: student.class, consentStatus: consentByStudent.get(student.id)?.status || "not_requested" }))} />
          </TabsContent>
          <TabsContent value="face" className="space-y-4">
            <Card className="border-amber-500/30">
              <CardHeader><CardTitle className="flex items-center gap-2"><Fingerprint className="h-5 w-5" />Consent-gated biometric attendance</CardTitle><CardDescription>Face recognition runs locally in the browser. Only a face descriptor is sent to the protected Supabase functions; raw camera frames are not uploaded.</CardDescription></CardHeader>
              <CardContent><p className="text-sm text-muted-foreground">Use only after verifying the guardian consent record. A non-biometric QR/manual attendance option remains available for every student.</p></CardContent>
            </Card>
            <FaceAttendanceTerminal students={students.map((student) => ({ id: student.id, name: student.name, class: student.class, consentStatus: consentByStudent.get(student.id)?.status || "not_requested" }))} />
          </TabsContent>
          <TabsContent value="kiosk" className="space-y-4">
            <Card>
              <CardHeader><CardTitle className="flex items-center gap-2"><Smartphone className="h-5 w-5" />Register an attendance kiosk</CardTitle><CardDescription>Device tokens are generated by Supabase and stored only as hashes. Copy the token immediately; it cannot be retrieved later.</CardDescription></CardHeader>
              <CardContent className="grid gap-3 md:grid-cols-3">
                <div className="space-y-1"><Label>Device name</Label><Input value={deviceName} onChange={(e) => setDeviceName(e.target.value)} /></div>
                <div className="space-y-1"><Label>Branch</Label><Input value={branch} onChange={(e) => setBranch(e.target.value)} /></div>
                <div className="flex items-end"><Button className="w-full" onClick={() => void registerDevice()}><Smartphone className="mr-2 h-4 w-4" />Register device</Button></div>
              </CardContent>
            </Card>
            {deviceToken && <Card className="border-emerald-500/40"><CardHeader><CardTitle className="text-base">One-time device token — {deviceLabel}</CardTitle><CardDescription>Copy and store this securely on the designated kiosk only. It will disappear when you leave this page.</CardDescription></CardHeader><CardContent className="space-y-2"><code className="block break-all rounded-md bg-muted p-3 text-sm">{deviceToken}</code><Button variant="outline" onClick={() => void navigator.clipboard.writeText(deviceToken)}>Copy device token</Button></CardContent></Card>}
            <Card><CardHeader><CardTitle>Registered devices</CardTitle></CardHeader><CardContent className="space-y-2">{devices.length === 0 ? <p className="text-sm text-muted-foreground">No kiosk devices registered.</p> : devices.map((device) => <div key={device.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><div className="font-medium">{device.name}</div><div className="text-xs text-muted-foreground">{device.branch} · Last seen: {device.last_seen_at ? new Date(device.last_seen_at).toLocaleString("en-IN") : "Never"}</div></div><Badge variant={device.is_active ? "default" : "secondary"}>{device.is_active ? "Active" : "Disabled"}</Badge></div>)}</CardContent></Card>
          </TabsContent>
        </Tabs>

        <Card><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4"><div><div className="font-semibold">Parent alerts and AI tools</div><p className="text-sm text-muted-foreground">Continue using the academy's existing Communication Centre and AI workspace; this module does not create duplicate parent or student records.</p></div><div className="flex gap-2"><Button asChild variant="outline"><Link to="/admin/dashboard"><ClipboardCheck className="mr-2 h-4 w-4" />Admin dashboard</Link></Button><Button asChild variant="outline"><Link to="/ai"><Camera className="mr-2 h-4 w-4" />AI workspace</Link></Button></div></CardContent></Card>
      </div>
    </main>
  );
}
