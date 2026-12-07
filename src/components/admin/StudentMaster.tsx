import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, RefreshCw, Users, UserRound, Phone, GraduationCap, Archive, CircleCheck, Eye } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { NativeSelect } from "@/components/ui/native-select";

type StudentRow = {
  id: string; access_code: string; name: string; email: string | null; phone: string | null;
  class: string; board: string | null; batch: string | null; parent_id: string | null;
  parent_name: string | null; branch_id: string | null; academic_year: string | null;
  status: string; admission_date: string | null; created_at: string;
};
type ParentRow = { id: string; phone: string | null; whatsapp_phone: string | null; email: string | null };

export function StudentMaster({ onOpenStudent }: { onOpenStudent: (student: StudentRow) => void }) {
  const [rows, setRows] = useState<StudentRow[]>([]);
  const [parents, setParents] = useState<Record<string, ParentRow>>({});
  const [branches, setBranches] = useState<{id:string;name:string}[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [branch, setBranch] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
  const [boardFilter, setBoardFilter] = useState("all");

  const load = useCallback(async () => {
    setLoading(true); setError("");
    const [studentsResult, branchesResult] = await Promise.all([
      supabase.from("students").select("id,access_code,name,email,phone,class,board,batch,parent_id,parent_name,branch_id,academic_year,status,admission_date,created_at").order("name").range(0, 1999),
      supabase.from("branches").select("id,name").order("name"),
    ]);
    if (studentsResult.error) { setError(studentsResult.error.message); setRows([]); setLoading(false); return; }
    const students = (studentsResult.data || []) as StudentRow[];
    setRows(students);
    setBranches(branchesResult.data || []);
    const parentIds = [...new Set(students.map(s => s.parent_id).filter(Boolean))] as string[];
    if (parentIds.length) {
      const p = await supabase.from("parents").select("id,phone,whatsapp_phone,email").in("id", parentIds);
      if (!p.error) setParents(Object.fromEntries(((p.data || []) as ParentRow[]).map(item => [item.id,item])));
    } else setParents({});
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const classes = useMemo(() => [...new Set(rows.map(r=>r.class).filter(Boolean))].sort((a,b)=>a.localeCompare(b)),[rows]);
  const boards = useMemo(() => [...new Set(rows.map(r=>r.board).filter(Boolean) as string[])].sort(),[rows]);
  const filtered = useMemo(() => {
    const q=search.trim().toLowerCase();
    return rows.filter(r => (status==="all" || r.status===status)
      && (branch==="all" || r.branch_id===branch)
      && (classFilter==="all" || r.class===classFilter)
      && (boardFilter==="all" || r.board===boardFilter)
      && (!q || [r.name,r.access_code,r.id,r.phone,r.parent_name,r.class,r.board,r.batch,r.email,parents[r.parent_id||""]?.phone,parents[r.parent_id||""]?.whatsapp_phone].some(v=>String(v||"").toLowerCase().includes(q))));
  },[rows,parents,search,status,branch,classFilter,boardFilter]);
  const activeCount=rows.filter(r=>r.status==="active").length;
  const archivedCount=rows.filter(r=>r.status==="archived").length;
  const branchName=(id:string|null)=>branches.find(b=>b.id===id)?.name||"—";

  return <div className="space-y-5">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h2 className="text-2xl font-bold tracking-tight">Student Master</h2><p className="text-sm text-muted-foreground">One searchable identity for every student, including archived records and parent contacts.</p></div>
      <Button variant="outline" onClick={()=>void load()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading?"animate-spin":""}`}/>Refresh</Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-3">
      <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">All student records</p><p className="text-2xl font-semibold">{rows.length}</p></div><Users className="h-7 w-7 text-muted-foreground"/></CardContent></Card>
      <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Active</p><p className="text-2xl font-semibold">{activeCount}</p></div><CircleCheck className="h-7 w-7 text-emerald-600"/></CardContent></Card>
      <Card><CardContent className="flex items-center justify-between p-4"><div><p className="text-xs text-muted-foreground">Archived / historical</p><p className="text-2xl font-semibold">{archivedCount}</p></div><Archive className="h-7 w-7 text-muted-foreground"/></CardContent></Card>
    </div>
    <Card>
      <CardHeader className="pb-3"><CardTitle className="text-base">Find a student</CardTitle><CardDescription>Search by name, permanent Student ID, parent name, either parent phone number, class or batch.</CardDescription></CardHeader>
      <CardContent className="space-y-3">
        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/><Input className="pl-9" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, Student ID, parent or mobile number…"/></div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <NativeSelect value={status} onValueChange={setStatus}><option value="all">All statuses</option><option value="active">Active</option><option value="archived">Archived</option></NativeSelect>
          <NativeSelect value={branch} onValueChange={setBranch}><option value="all">All branches</option>{branches.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</NativeSelect>
          <NativeSelect value={classFilter} onValueChange={setClassFilter}><option value="all">All classes</option>{classes.map(c=><option key={c} value={c}>{c}</option>)}</NativeSelect>
          <NativeSelect value={boardFilter} onValueChange={setBoardFilter}><option value="all">All boards</option>{boards.map(b=><option key={b} value={b}>{b}</option>)}</NativeSelect>
        </div>
        <div className="flex items-center justify-between text-xs text-muted-foreground"><span>Showing {filtered.length} of {rows.length} loaded records</span><span>Student identity and history are retained when archived.</span></div>
        {error && <div role="alert" className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Could not load students: {error}</div>}
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-muted/60 text-left"><tr>{["Student","Student ID","Class / Board","Branch / Batch","Parent & contacts","Status","Profile"].map(h=><th key={h} className="px-3 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {loading ? <tr><td colSpan={7} className="p-8 text-center text-muted-foreground">Loading student records…</td></tr>
              : filtered.length===0 ? <tr><td colSpan={7} className="p-8 text-center text-muted-foreground"><UserRound className="mx-auto mb-2 h-6 w-6"/>{rows.length===0?"No student records were returned. Check permissions or database connection.":"No students match these search filters."}</td></tr>
              : filtered.map(s=>{const p=parents[s.parent_id||""];return <tr key={s.id} className="border-t hover:bg-muted/30">
                <td className="px-3 py-3"><div className="font-medium">{s.name}</div><div className="text-xs text-muted-foreground">{s.email||"No student email"}</div></td>
                <td className="px-3 py-3 font-mono text-xs">{s.access_code}</td>
                <td className="px-3 py-3">{s.class} / {s.board||"—"}</td>
                <td className="px-3 py-3"><div>{branchName(s.branch_id)}</div><div className="text-xs text-muted-foreground">{s.batch||"No batch"} · {s.academic_year||"Year not set"}</div></td>
                <td className="px-3 py-3"><div>{s.parent_name||"Parent not recorded"}</div><div className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3"/>{p?.phone||s.phone||"—"}{p?.whatsapp_phone&&p.whatsapp_phone!==p.phone?<span> · WhatsApp {p.whatsapp_phone}</span>:null}</div></td>
                <td className="px-3 py-3"><Badge variant={s.status==="active"?"default":"secondary"}>{s.status==="active"?"Active":"Archived"}</Badge></td>
                <td className="px-3 py-3"><Button size="sm" variant="outline" onClick={()=>onOpenStudent(s)}><Eye className="mr-1.5 h-4 w-4"/>Open</Button></td>
              </tr>})}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  </div>;
}
