import { useEffect, useMemo, useState } from "react";
import { Activity, Archive, BookOpen, CalendarCheck, FileText, IndianRupee, LockKeyhole, Printer, RefreshCw, UserRound } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Student = { id: string; access_code: string; name: string; email: string | null; phone: string; class: string; board: string | null; batch: string | null; parent_name: string | null; created_at: string; status: string };
type Row = Record<string, any>;
const money = (v: unknown) => "₹" + Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 });
const dateLabel = (v: string | null | undefined) => v ? new Date(v + (v.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN") : "—";

function printAdmissionDecision(student: Student, enrollment: Row) {
  const w=window.open("", "_blank", "width=900,height=900");
  if(!w) return;
  const safe=(v: unknown)=>String(v??"—").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]||c));
  const rows=[["Student ID",student.access_code],["Student name",student.name],["Parent name",student.parent_name],["Contact number",student.phone],["Academic year",enrollment.academic_year],["Class / Board",String(enrollment.class_name||student.class)+" / "+(enrollment.board||student.board||"—")],["Branch",enrollment.branch_name||"—"],["Batch",enrollment.batch],["Course",enrollment.course_name],["Class timing",enrollment.class_timing],["Agreed total fee",enrollment.agreed_total_fee],["Scholarship",enrollment.agreed_scholarship],["Discount",enrollment.agreed_discount],["Payment plan",enrollment.payment_schedule_note],["Admission WhatsApp number",enrollment.admission_whatsapp_number],["Counselling / admission notes",enrollment.counselling_notes]];
  const html=rows.map(([k,v])=>"<tr><th>"+safe(k)+"</th><td>"+safe(v)+"</td></tr>").join("");
  w.document.write("<!doctype html><html><head><title>Admission Decision - "+safe(student.name)+"</title><style>body{font:13px Arial;color:#172033;margin:28px}header{border-bottom:3px solid #1e3a8a;padding-bottom:12px;margin-bottom:18px}h1{margin:0;color:#1e3a8a;font-size:22px}h2{font-size:16px;margin-top:22px}p{color:#64748b}table{width:100%;border-collapse:collapse}th,td{padding:10px;border:1px solid #dbe2ea;text-align:left;vertical-align:top}th{width:30%;background:#f1f5f9}.sign{display:flex;justify-content:space-between;margin-top:70px}.sign div{width:40%;border-top:1px solid #64748b;padding-top:8px}@media print{body{margin:12mm}}</style></head><body><header><h1>RAMANUJAN ACADEMY</h1><b>ADMISSION DECISION & FEE COMMITMENT</b><p>Simplifying Your Academic Preparations</p></header><p>Prepared on "+new Date().toLocaleDateString("en-IN")+" · This document records the terms discussed and saved for this admission.</p><table>"+html+"</table><div class=\"sign\"><div>Parent / Guardian Signature</div><div>Authorised Academy Representative</div></div><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>");
  w.document.close();
}
export function Student360Profile({ student, open, onOpenChange, onRefresh }: { student: Student | null; open: boolean; onOpenChange: (open: boolean) => void; onRefresh?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [attendance, setAttendance] = useState<Row[]>([]);
  const [enrollments, setEnrollments] = useState<Row[]>([]);
  const [subjects, setSubjects] = useState<Row[]>([]);
  const [tests, setTests] = useState<Row[]>([]);
  const [results, setResults] = useState<Row[]>([]);
  const [fees, setFees] = useState<Row[]>([]);
  const [payments, setPayments] = useState<Row[]>([]);
  const [installments, setInstallments] = useState<Row[]>([]);
  const [reviews, setReviews] = useState<Row[]>([]);
  const [concerns, setConcerns] = useState<Row[]>([]);
  const [complaints, setComplaints] = useState<Row[]>([]);
  const [meetings, setMeetings] = useState<Row[]>([]);
  const [meetingAccessDenied, setMeetingAccessDenied] = useState(false);

  const archiveStudent = async () => {
    if (!student) return;
    const reason = window.prompt("Enter the reason for archiving this incorrect student entry. The record and its linked history will be retained:");
    if (!reason || !reason.trim()) return;
    if (!window.confirm("Archive " + student.name + " (ID " + student.access_code + ")? It will be removed from active student lists, but its fee and attendance history will be preserved.")) return;
    setArchiving(true);
    const { error } = await (supabase as any).rpc("archive_student_record", { p_student_id: student.id, p_reason: reason.trim() });
    setArchiving(false);
    if (error) { window.alert("Could not archive this student: " + error.message); return; }
    window.alert("Student record archived. Historical records have been preserved.");
    onOpenChange(false);
  };

  const restoreStudent = async () => {
    if (!student || student.status !== "archived") return;
    if (!window.confirm("Restore " + student.name + " (ID " + student.access_code + ") as an active student? Existing historical fees, attendance and tests will remain unchanged. Create a new academic-year enrolment separately.")) return;
    setRestoring(true);
    const { error } = await (supabase as any).rpc("restore_student_record", { p_student_id: student.id });
    setRestoring(false);
    if (error) { window.alert("Could not restore this student: " + error.message); return; }
    window.alert("Student restored. The permanent Student ID and all historical records are unchanged. Create a new academic-year enrolment for the current branch.");
    onOpenChange(false);
    onRefresh?.();
  };

  const refresh = async () => {
    if (!student) return;
    setLoading(true);
    const sid = student.id;
    const queries = await Promise.all([
      supabase.from("student_attendance").select("id,attendance_date,status,remarks").eq("student_id",sid).order("attendance_date",{ascending:false}).limit(100),
      (supabase as any).from("student_enrollments").select("*").eq("student_id",sid).order("academic_year",{ascending:false}),
      (supabase as any).from("student_subjects").select("subject,target_marks,current_marks,weak_topics,status,is_enrolled").eq("student_id",sid).order("subject"),
      supabase.from("test_results").select("id,test_id,marks_obtained,remarks,approval_status,published_at,created_at").eq("student_id",sid).order("created_at",{ascending:false}).limit(100),
      supabase.from("fee_accounts").select("*").eq("student_id",sid).order("created_at",{ascending:false}),
      supabase.from("student_progress_reviews").select("*").eq("student_id",sid).order("review_date",{ascending:false}).limit(30),
      supabase.from("student_concerns").select("*").eq("student_id",sid).order("created_at",{ascending:false}).limit(50),
      supabase.from("student_complaints").select("id,complaint,is_sent_to_parent,sent_at,created_at").eq("student_id",sid).order("created_at",{ascending:false}).limit(50),
      (supabase as any).from("student_counselling_sessions").select("*").eq("student_id",sid).order("session_date",{ascending:false}).limit(50),
    ]);
    const [a,e,sub,res,fee,rev,con,comp,meet] = queries;
    setAttendance(a.data || []);
    setEnrollments(e.data || []);
    setSubjects(sub.data || []);
    setResults(res.data || []);
    setFees(fee.data || []);
    setReviews(rev.data || []);
    setConcerns(con.data || []);
    setComplaints(comp.data || []);
    setMeetingAccessDenied(Boolean(meet.error && (meet.error.code === "42501" || meet.error.code === "PGRST301")));
    setMeetings(meet.error ? [] : meet.data || []);
    const testIds = [...new Set((res.data || []).map((r: Row) => r.test_id))];
    if (testIds.length) {
      const t = await supabase.from("tests").select("id,title,subject,class,test_date,max_marks,batch,board").in("id",testIds);
      setTests(t.data || []);
    } else setTests([]);
    const accountIds = (fee.data || []).map((f: Row) => f.id);
    if (accountIds.length) {
      const [p,i] = await Promise.all([
        supabase.from("fee_payments").select("id,fee_account_id,payment_date,amount,payment_mode,receipt_number,fee_type").in("fee_account_id",accountIds).order("payment_date",{ascending:false}),
        supabase.from("fee_installments").select("id,fee_account_id,due_date,amount,paid_amount,status").in("fee_account_id",accountIds).order("due_date"),
      ]);
      setPayments(p.data || []);
      setInstallments(i.data || []);
    } else { setPayments([]); setInstallments([]); }
    setLoading(false);
  };

  useEffect(() => { if (open && student) void refresh(); }, [open, student?.id]);
  const presentCount = attendance.filter(r => ["present","late"].includes(String(r.status).toLowerCase())).length;
  const attendancePct = attendance.length ? Math.round(presentCount / attendance.length * 100) : null;
  const testMap = useMemo(() => new Map(tests.map(t => [t.id,t])), [tests]);
  const resultRows = results.map(r => ({...r,test:testMap.get(r.test_id)}));

  if (!student) return null;
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[92vh] max-w-6xl overflow-y-auto">
    <DialogHeader><div className="flex flex-wrap items-center justify-between gap-2"><DialogTitle className="flex flex-wrap items-center gap-2 text-xl"><UserRound className="h-5 w-5"/>{student.name}<Badge variant="secondary">Student ID: {student.access_code}</Badge><Badge variant={student.status === "archived" ? "destructive" : "default"}>{student.status === "archived" ? "Archived legacy record" : "Active student"}</Badge></DialogTitle>{student.status === "archived" ? <Button size="sm" variant="outline" onClick={()=>void restoreStudent()} disabled={restoring}>{restoring?"Restoring…":"Restore archived student"}</Button> : <Button size="sm" variant="destructive" onClick={()=>void archiveStudent()} disabled={archiving}><Archive className="mr-2 h-4 w-4"/>{archiving?"Archiving…":"Archive incorrect entry"}</Button>}</div><DialogDescription>One permanent student identity linking admission, academic years, attendance, tests, fees and authorised support records. Archiving retains linked history and requires a reason.</DialogDescription></DialogHeader>
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/40 p-3 text-sm"><span>Class {student.class} · {student.board || "Board not set"} · {student.batch || "Batch not set"}</span><span>{student.phone} {student.parent_name ? "· Parent: "+student.parent_name : ""}</span><Button size="sm" variant="outline" onClick={()=>void refresh()} disabled={loading}><RefreshCw className={"mr-2 h-4 w-4 "+(loading?"animate-spin":"")}/>Refresh record</Button></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Attendance recorded</p><p className="text-2xl font-bold">{attendancePct===null?"—":attendancePct+"%"}</p><p className="text-xs text-muted-foreground">{presentCount} present/late of {attendance.length} records</p></CardContent></Card>
      <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Academic years</p><p className="text-2xl font-bold">{enrollments.length}</p><p className="text-xs text-muted-foreground">Enrolment records</p></CardContent></Card>
      <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Assessments</p><p className="text-2xl font-bold">{results.length}</p><p className="text-xs text-muted-foreground">Recorded results</p></CardContent></Card>
      <Card><CardContent className="p-3"><p className="text-xs text-muted-foreground">Fee accounts</p><p className="text-2xl font-bold">{fees.length}</p><p className="text-xs text-muted-foreground">{money(fees.reduce((n,f)=>n+Number(f.net_fee||0),0))} net payable</p></CardContent></Card>
    </div>
    <Tabs defaultValue="admission" className="w-full">
      <TabsList className="flex h-auto flex-wrap justify-start"><TabsTrigger value="admission">Admission</TabsTrigger><TabsTrigger value="attendance">Attendance</TabsTrigger><TabsTrigger value="academics">Academics</TabsTrigger><TabsTrigger value="fees">Fees</TabsTrigger><TabsTrigger value="support">Support & Counselling</TabsTrigger></TabsList>
      <TabsContent value="admission" className="space-y-3"><Card><CardHeader><CardTitle className="text-base">Academic-year enrolment history</CardTitle></CardHeader><CardContent className="space-y-2">{enrollments.map(e=><div key={e.id} className="rounded-lg border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><b>{e.academic_year} · Class {e.class_name}</b><div className="flex items-center gap-2"><Badge>{e.status}</Badge><Button size="sm" variant="outline" onClick={()=>printAdmissionDecision(student,e)}><Printer className="mr-2 h-4 w-4"/>Print admission decision / Save PDF</Button></div></div><p className="text-sm text-muted-foreground">{e.board||"—"} · {e.course_name} · {e.batch||"Batch not set"}</p><p className="mt-1 text-xs text-muted-foreground">Admission date: {dateLabel(e.admission_date)}</p></div>)}{!enrollments.length&&<p className="text-sm text-muted-foreground">No academic-year enrolments recorded.</p>}</CardContent></Card><Card><CardHeader><CardTitle className="text-base">Enrolled subjects</CardTitle></CardHeader><CardContent className="flex flex-wrap gap-2">{subjects.filter(s=>s.is_enrolled).map(s=><Badge key={s.subject} variant="outline">{s.subject}</Badge>)}{!subjects.some(s=>s.is_enrolled)&&<p className="text-sm text-muted-foreground">No active subject records.</p>}</CardContent></Card></TabsContent>
      <TabsContent value="attendance"><Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><CalendarCheck className="h-4 w-4"/>Attendance history</CardTitle></CardHeader><CardContent className="space-y-2">{attendance.map(a=><div key={a.id} className="flex justify-between rounded-lg border p-2 text-sm"><span>{dateLabel(a.attendance_date)}</span><Badge variant={a.status==="present"?"default":"secondary"}>{a.status}</Badge></div>)}{!attendance.length&&<p className="text-sm text-muted-foreground">No attendance records.</p>}</CardContent></Card></TabsContent>
      <TabsContent value="academics" className="space-y-3"><Card><CardHeader><CardTitle className="text-base">Test results</CardTitle></CardHeader><CardContent className="space-y-2">{resultRows.map(r=><div key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"><div><b>{r.test?.title||"Assessment"}</b><p className="text-xs text-muted-foreground">{r.test?.subject||"Subject not recorded"} · {dateLabel(r.test?.test_date)}</p></div><div className="text-right font-semibold">{r.marks_obtained}{r.test?.max_marks?"/"+r.test.max_marks:""}<p className="text-xs font-normal text-muted-foreground">{r.approval_status||"Recorded"}</p></div></div>)}{!results.length&&<p className="text-sm text-muted-foreground">No test results recorded.</p>}</CardContent></Card><Card><CardHeader><CardTitle className="text-base">Progress reviews</CardTitle></CardHeader><CardContent className="space-y-2">{reviews.map(r=><div key={r.id} className="rounded-lg border p-3"><b>{dateLabel(r.review_date)} · {r.academic_level||"Progress review"}</b><p className="text-sm">Strengths: {r.strengths||"—"}</p><p className="text-sm">Learning gaps: {r.gaps||"—"}</p><p className="text-sm">Action plan: {r.action_plan||"—"}</p></div>)}{!reviews.length&&<p className="text-sm text-muted-foreground">No progress reviews.</p>}</CardContent></Card></TabsContent>
      <TabsContent value="fees" className="space-y-3"><Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><IndianRupee className="h-4 w-4"/>Fee accounts & balances</CardTitle></CardHeader><CardContent className="space-y-2">{fees.map(f=><div key={f.id} className="rounded-lg border p-3"><b>{f.academic_year||"Academic year not set"} · {f.course_name||"Course"}</b><div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4"><span>Gross: {money(f.total_fee)}</span><span>Scholarship: {money(f.scholarship)}</span><span>Discount: {money(f.discount)}</span><b>Net: {money(f.net_fee)}</b></div><p className="mt-1 text-xs text-muted-foreground">Paid: {money(payments.filter(p=>p.fee_account_id===f.id).reduce((n,p)=>n+Number(p.amount||0),0))} · Balance: {money(Number(f.net_fee||0)-payments.filter(p=>p.fee_account_id===f.id).reduce((n,p)=>n+Number(p.amount||0),0))}</p></div>)}{!fees.length&&<p className="text-sm text-muted-foreground">No fee accounts.</p>}</CardContent></Card><Card><CardHeader><CardTitle className="text-base">Payment history & instalments</CardTitle></CardHeader><CardContent className="space-y-2">{payments.map(p=><div key={p.id} className="flex justify-between rounded-lg border p-2 text-sm"><span>{p.receipt_number||"Payment"} · {dateLabel(p.payment_date)} · {p.payment_mode||"—"}</span><b>{money(p.amount)}</b></div>)}{installments.map(i=><div key={i.id} className="flex justify-between rounded-lg border border-dashed p-2 text-sm"><span>Due {dateLabel(i.due_date)} · {i.status}</span><b>{money(i.paid_amount)} / {money(i.amount)}</b></div>)}</CardContent></Card></TabsContent>
      <TabsContent value="support" className="space-y-3"><Card><CardHeader><CardTitle className="text-base">Concerns & classroom referrals</CardTitle></CardHeader><CardContent className="space-y-2">{concerns.map(c=><div key={c.id} className="rounded-lg border p-3"><b>{c.title}</b><p className="text-sm">{c.content}</p><p className="text-xs text-muted-foreground">{dateLabel(c.created_at)} · {c.is_resolved?"Resolved":"Open"}</p></div>)}{complaints.map(c=><div key={c.id} className="rounded-lg border p-3"><b>Teacher observation / referral</b><p className="text-sm">{c.complaint}</p><p className="text-xs text-muted-foreground">{dateLabel(c.created_at)}</p></div>)}</CardContent></Card><Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><LockKeyhole className="h-4 w-4"/>Counselling & parent meetings</CardTitle><p className="text-xs text-muted-foreground">Confidential notes are returned only when your signed-in role is authorised by Supabase policies.</p></CardHeader><CardContent className="space-y-2">{meetingAccessDenied?<p className="text-sm text-muted-foreground">Restricted record. Your role does not have permission to view confidential counselling notes.</p>:meetings.map(m=><div key={m.id} className="rounded-lg border p-3"><b>{m.session_type.replaceAll("_"," ")} · {dateLabel(m.session_date)}</b><p className="mt-1 text-sm">{m.discussion_summary}</p>{m.confidential_notes&&<p className="mt-1 text-sm"><b>Confidential:</b> {m.confidential_notes}</p>}<p className="mt-1 text-sm">Agreed actions: {m.agreed_actions||"—"}</p><p className="text-xs text-muted-foreground">Follow-up: {m.follow_up_date||"—"} · {m.follow_up_status}</p></div>)}{!meetings.length&&!meetingAccessDenied&&<p className="text-sm text-muted-foreground">No counselling or parent meeting records.</p>}</CardContent></Card></TabsContent>
    </Tabs>
    {loading&&<p className="text-xs text-muted-foreground">Refreshing student history…</p>}
  </DialogContent></Dialog>;
}
