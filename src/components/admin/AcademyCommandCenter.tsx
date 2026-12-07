import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Activity, AlertCircle, ArrowRight, BookOpen, CalendarCheck, CalendarClock,
  CheckCircle2, ClipboardList, GraduationCap, IndianRupee, MessageCircle,
  Phone, Plus, RefreshCw, Search, Sparkles, Users, Wallet
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";

type Student = { id: string; access_code: string; name: string; email: string | null; phone: string; class: string; batch: string | null; board: string | null; parent_name: string | null; created_at: string; status: string };
type Lead = { id: string; name: string; phone?: string | null; class?: string | null; stage: string; priority?: string | null; next_follow_up_at?: string | null };
type Attendance = { id: string; student_id: string; attendance_date: string; status: string };
type Test = { id: string; title: string; subject: string; class: string; test_date: string; max_marks: number; batch?: string | null };
type TestResult = { id: string; test_id: string; student_id: string; marks_obtained: number };

interface Props {
  isOwner: boolean;
  students: Student[];
  leads: Lead[];
  attendance: Attendance[];
  tests: Test[];
  testResults: TestResult[];
  feeDueStudents: Student[];
  onNavigate: (tab: string) => void;
  onOpenStudent: (student: Student) => void;
  onCollectFee: (student: Student) => void;
  onRefresh: () => void;
  loading?: boolean;
}

const todayKey = () => new Date().toLocaleDateString("en-CA");

export function AcademyCommandCenter({
  isOwner, students, leads, attendance, tests, testResults, feeDueStudents,
  onNavigate, onOpenStudent, onCollectFee, onRefresh, loading = false,
}: Props) {
  const [search, setSearch] = useState("");
  const today = todayKey();
  const activeStudentCount = students.filter(student => student.status === "active").length;
  const archivedStudentCount = students.filter(student => student.status === "archived").length;
  const todaysAttendance = useMemo(() => attendance.filter(row => row.attendance_date === today), [attendance, today]);
  const presentToday = todaysAttendance.filter(row => ["present", "late"].includes(row.status.toLowerCase())).length;
  const dueFollowUps = useMemo(() => leads
    .filter(lead => lead.next_follow_up_at && new Date(lead.next_follow_up_at) <= new Date() && !["admission", "lost"].includes(lead.stage.toLowerCase()))
    .sort((a, b) => new Date(a.next_follow_up_at || 0).getTime() - new Date(b.next_follow_up_at || 0).getTime()), [leads]);
  const upcomingTests = useMemo(() => tests
    .filter(test => test.test_date >= today)
    .sort((a, b) => a.test_date.localeCompare(b.test_date))
    .slice(0, 5), [tests, today]);
  const latestTests = useMemo(() => [...tests]
    .filter(test => test.test_date <= today)
    .sort((a, b) => b.test_date.localeCompare(a.test_date))
    .slice(0, 4), [tests, today]);
  const admissionStages = ["new", "contacted", "counselling", "demo", "followup", "fee_discussion", "admission"];
  const matchingStudents = students.filter(student => {
    const query = search.trim().toLowerCase();
    return !query || [student.name, student.phone, student.access_code, student.id, student.class, student.batch, student.board].some(value => String(value || "").toLowerCase().includes(query));
  }).slice(0, 5);

  return (
    <div className="space-y-6">
      <motion.section initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="relative overflow-hidden rounded-[28px] bg-slate-950 text-white shadow-xl">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full bg-cyan-400/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-28 left-1/3 h-72 w-72 rounded-full bg-violet-500/20 blur-3xl" />
        <div className="relative grid gap-6 p-6 md:grid-cols-[1.3fr_1fr] md:p-8">
          <div className="flex flex-col justify-between gap-6">
            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-cyan-100">
                <Sparkles className="h-3.5 w-3.5" /> RAMANUJAN ACADEMY · {isOwner ? "OWNER INTELLIGENCE" : "ADMIN OPERATIONS"}
              </div>
              <h2 className="max-w-xl text-3xl font-bold tracking-tight md:text-4xl">Good day. Let's move every student forward.</h2>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-300">One command centre for admissions, classroom activity, student progress, parent follow-ups and fee operations.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => onNavigate("students")} className="bg-cyan-400 text-slate-950 hover:bg-cyan-300"><Users className="mr-2 h-4 w-4" /> Students</Button>
              <Button variant="outline" onClick={() => onNavigate("student-attendance")} className="border-white/20 bg-white/10 text-white hover:bg-white/20"><CalendarCheck className="mr-2 h-4 w-4" /> Attendance</Button>
              <Button variant="outline" onClick={() => onNavigate("tests")} className="border-white/20 bg-white/10 text-white hover:bg-white/20"><ClipboardList className="mr-2 h-4 w-4" /> Test analysis</Button>
              <Button variant="ghost" onClick={onRefresh} disabled={loading} className="text-white hover:bg-white/10"><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh</Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 self-end">
            <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur">
              <GraduationCap className="mb-3 h-5 w-5 text-cyan-300" />
              <p className="text-3xl font-bold">{activeStudentCount}</p><p className="mt-1 text-xs text-slate-300">Active students · {archivedStudentCount} archived legacy</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur">
              <CalendarCheck className="mb-3 h-5 w-5 text-emerald-300" />
              <p className="text-3xl font-bold">{todaysAttendance.length ? Math.round((presentToday / todaysAttendance.length) * 100) : "—"}{todaysAttendance.length ? "%" : ""}</p><p className="mt-1 text-xs text-slate-300">Today's recorded attendance</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur">
              <Phone className="mb-3 h-5 w-5 text-amber-300" />
              <p className="text-3xl font-bold">{dueFollowUps.length}</p><p className="mt-1 text-xs text-slate-300">Lead follow-ups due</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.08] p-4 backdrop-blur">
              <Wallet className="mb-3 h-5 w-5 text-rose-300" />
              <p className="text-3xl font-bold">{feeDueStudents.length}</p><p className="mt-1 text-xs text-slate-300">Fee follow-ups</p>
            </div>
          </div>
        </div>
      </motion.section>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Admissions pipeline", value: leads.filter(l => !["admission", "lost"].includes(l.stage.toLowerCase())).length, note: "Active leads", icon: Users, tab: "growth", tone: "text-blue-600 bg-blue-500/10" },
          { label: "Tests scheduled", value: upcomingTests.length, note: "Upcoming in the schedule", icon: BookOpen, tab: "tests", tone: "text-violet-600 bg-violet-500/10" },
          { label: "Fee follow-up queue", value: feeDueStudents.length, note: "Students to review", icon: IndianRupee, tab: "students", tone: "text-amber-600 bg-amber-500/10" },
          { label: "Today's attendance", value: todaysAttendance.length, note: todaysAttendance.length ? `${presentToday} present / late` : "No attendance recorded yet", icon: Activity, tab: "student-attendance", tone: "text-emerald-600 bg-emerald-500/10" },
        ].map((item, index) => (
          <motion.button key={item.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05 }} onClick={() => onNavigate(item.tab)} className="rounded-2xl border bg-card p-4 text-left shadow-sm transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg">
            <div className="flex items-start justify-between"><span className={`rounded-xl p-2 ${item.tone}`}><item.icon className="h-5 w-5" /></span><ArrowRight className="h-4 w-4 text-muted-foreground" /></div>
            <p className="mt-4 text-2xl font-bold tabular-nums">{item.value}</p><p className="text-sm font-semibold">{item.label}</p><p className="mt-1 text-xs text-muted-foreground">{item.note}</p>
          </motion.button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="overflow-hidden rounded-2xl border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b bg-muted/20">
            <div><CardTitle className="flex items-center gap-2 text-base"><Search className="h-4 w-4" /> Student quick finder</CardTitle><p className="mt-1 text-xs text-muted-foreground">Find a student and continue to their complete record.</p></div>
            <Badge variant="secondary">{students.length} records</Badge>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by name, phone, Student ID, class or batch…" />
            <div className="divide-y">
              {matchingStudents.map(student => (
                <button key={student.id} onClick={() => onOpenStudent(student)} className="flex w-full items-center justify-between gap-3 py-3 text-left hover:bg-muted/30">
                  <span className="min-w-0"><span className="block truncate text-sm font-semibold">{student.name}</span><span className="text-xs text-muted-foreground">ID {student.access_code || student.id.slice(0,8)} · Class {student.class}{student.batch ? ` · ${student.batch}` : ""}{student.board ? ` · ${student.board}` : ""}{student.phone ? ` · ${student.phone}` : ""} · {student.status === "archived" ? "Archived legacy record" : "Active"}</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
              ))}
              {!matchingStudents.length && <p className="py-5 text-center text-sm text-muted-foreground">No matching students found.</p>}
            </div>
            <Button variant="outline" className="w-full" onClick={() => onNavigate("students")}>Open student register <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-0 shadow-md">
          <CardHeader className="border-b bg-muted/20"><CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-4 w-4" /> Upcoming tests</CardTitle><p className="text-xs text-muted-foreground">Next scheduled assessments</p></CardHeader>
          <CardContent className="space-y-3 p-4">
            {upcomingTests.map(test => (
              <div key={test.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{test.title}</p><p className="text-xs text-muted-foreground">{test.subject} · Class {test.class}</p></div>
                <div className="shrink-0 text-right"><Badge variant="outline">{new Date(test.test_date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</Badge><p className="mt-1 text-[11px] text-muted-foreground">/{test.max_marks} marks</p></div>
              </div>
            ))}
            {!upcomingTests.length && <p className="py-6 text-center text-sm text-muted-foreground">No upcoming tests scheduled.</p>}
            <Button variant="outline" className="w-full" onClick={() => onNavigate("tests")}>Manage assessments <ArrowRight className="ml-2 h-4 w-4" /></Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="rounded-2xl border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/20"><div><CardTitle className="flex items-center gap-2 text-base"><Phone className="h-4 w-4" /> Follow-ups needing action</CardTitle><p className="text-xs text-muted-foreground">Leads with a follow-up date due or overdue</p></div><Badge variant={dueFollowUps.length ? "destructive" : "secondary"}>{dueFollowUps.length} due</Badge></CardHeader>
          <CardContent className="space-y-2 p-4">
            {dueFollowUps.slice(0, 5).map(lead => (
              <div key={lead.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{lead.name}</p><p className="text-xs text-muted-foreground">{lead.class ? `Class ${lead.class} · ` : ""}{lead.stage.replaceAll("_", " ")}</p></div>
                <Button size="sm" variant="outline" onClick={() => onNavigate("growth")}>Open lead</Button>
              </div>
            ))}
            {!dueFollowUps.length && <p className="py-5 text-center text-sm text-muted-foreground">No lead follow-ups are overdue.</p>}
          </CardContent>
        </Card>

        <Card className="rounded-2xl border-0 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/20"><div><CardTitle className="flex items-center gap-2 text-base"><AlertCircle className="h-4 w-4" /> Fee follow-up queue</CardTitle><p className="text-xs text-muted-foreground">Review each student's actual fee ledger before collection</p></div><Badge variant={feeDueStudents.length ? "destructive" : "secondary"}>{feeDueStudents.length} to review</Badge></CardHeader>
          <CardContent className="space-y-2 p-4">
            {feeDueStudents.slice(0, 5).map(student => (
              <div key={student.id} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                <div className="min-w-0"><p className="truncate text-sm font-semibold">{student.name}</p><p className="text-xs text-muted-foreground">Class {student.class}{student.batch ? ` · ${student.batch}` : ""}</p></div>
                <Button size="sm" onClick={() => onCollectFee(student)}>Review fee</Button>
              </div>
            ))}
            {!feeDueStudents.length && <p className="py-5 text-center text-sm text-muted-foreground">No fee follow-ups in this register.</p>}
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-0 shadow-md">
        <CardHeader className="flex flex-row items-center justify-between border-b bg-muted/20"><div><CardTitle className="flex items-center gap-2 text-base"><Activity className="h-4 w-4" /> Recent assessment pulse</CardTitle><p className="text-xs text-muted-foreground">Recent tests and recorded participation</p></div><Button size="sm" variant="outline" onClick={() => onNavigate("tests")}>View tests</Button></CardHeader>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {latestTests.map(test => {
            const results = testResults.filter(result => result.test_id === test.id);
            const average = results.length ? Math.round(results.reduce((sum, result) => sum + Number(result.marks_obtained || 0), 0) / results.length) : null;
            return <div key={test.id} className="rounded-xl border p-3"><p className="truncate text-sm font-semibold">{test.title}</p><p className="text-xs text-muted-foreground">{test.subject} · {new Date(test.test_date + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</p><p className="mt-3 text-2xl font-bold">{average === null ? "—" : average}<span className="ml-1 text-xs font-normal text-muted-foreground">avg marks</span></p><p className="text-[11px] text-muted-foreground">{results.length} results recorded</p></div>;
          })}
          {!latestTests.length && <p className="col-span-full py-5 text-center text-sm text-muted-foreground">Assessment summaries will appear here after test results are recorded.</p>}
        </CardContent>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button onClick={() => onNavigate("walk-in-enquiries")}><Plus className="mr-2 h-4 w-4" /> New enquiry</Button>
        <Button variant="outline" onClick={() => onNavigate("students")}><GraduationCap className="mr-2 h-4 w-4" /> Student register</Button>
        <Button variant="outline" onClick={() => onNavigate("finance")}><IndianRupee className="mr-2 h-4 w-4" /> Finance centre</Button>
        <Button variant="outline" onClick={() => onNavigate("messages")}><MessageCircle className="mr-2 h-4 w-4" /> Communication</Button>
      </div>
    </div>
  );
}
