import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, CheckCircle2, FileText, Plus, Printer, RefreshCw, Search, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { academicYearForDate, matchesAcademicYearScope, uniqueAcademicYears } from "@/lib/finance/academicYear";
import logo from "@/assets/logo.jpg";

type Student = { id: string; access_code: string; name: string; phone: string | null; parent_name: string | null; class: string; board: string | null; batch: string | null; branch_id: string | null; parent_id: string | null; academic_year: string | null; admission_date: string | null; status: string };
type Branch = { id: string; name: string; code: string | null };
type FeeStructure = { id: string; academic_year: string; class: string; board: string; course_name: string; fee_amount: number; effective_from: string; effective_to: string | null; is_active: boolean };
type Enrollment = {
  enrollment_id: string; student_id: string; student_name: string; academic_year: string;
  branch_id: string | null; branch_name: string | null; class: string; board: string | null;
  batch: string | null; course_name: string; admission_date: string | null; enrollment_status: string;
  fee_account_id: string | null; fee_structure_id: string | null; total_fee: number; scholarship: number; discount: number;
  net_fee: number; paid: number; outstanding: number; next_installment_due_date: string | null;
  next_installment_amount: number;
};
type Receipt = {
  payment_id: string; fee_account_id: string; receipt_number: string; payment_date: string;
  amount: number; payment_mode: string | null; reference_number: string | null; fee_type: string | null;
  cash_bank: string | null; student_name: string; class: string; board: string | null;
  academic_year: string; total_fee: number; scholarship: number; discount: number; net_fee: number;
  next_installment_due_date: string | null; batch: string | null; course_name: string | null;
  branch_name: string | null; cumulative_paid: number; outstanding_after_payment: number;
};

const currentYear = academicYearForDate(new Date());
const currentStartYear = Number(currentYear.slice(0, 4));
const previousYear = academicYearForDate(new Date(currentStartYear - 1, 5, 1));
const nextYear = academicYearForDate(new Date(currentStartYear + 1, 5, 1));
const today = () => new Date().toISOString().slice(0, 10);
const money = (value: unknown) => "₹" + Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const escapeHtml = (value: unknown) => String(value ?? "—").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] || c));

function printFeeStructureRegister(rows: FeeStructure[]) {
  const w=window.open("", "_blank", "width=1100,height=800");
  if(!w) return;
  const body=rows.map(r=>"<tr><td>"+escapeHtml(r.academic_year)+"</td><td>"+escapeHtml(r.class)+"</td><td>"+escapeHtml(r.board)+"</td><td>"+escapeHtml(r.course_name)+"</td><td><b>"+escapeHtml(money(r.fee_amount))+"</b></td><td>"+escapeHtml(r.effective_from)+" – "+escapeHtml(r.effective_to||"Ongoing")+"</td><td>"+(r.is_active?"Active":"Inactive")+"</td></tr>").join("");
  w.document.write("<!doctype html><html><head><title>Ramanujan Academy Fee Catalogue</title><style>body{font:12px Arial;color:#172033;margin:24px}header{display:flex;align-items:center;gap:16px;border-bottom:3px solid #1e3a8a;padding-bottom:14px;margin-bottom:18px}header img{width:70px;height:70px;object-fit:contain}h1{margin:0;color:#1e3a8a;font-size:22px}p{margin:4px 0;color:#64748b}table{width:100%;border-collapse:collapse}th,td{padding:9px 7px;border:1px solid #dbe2ea;text-align:left}th{background:#eff4fa}.note{margin-top:18px;font-size:10px;color:#64748b}@media print{body{margin:10mm}}</style></head><body><header><img src=\""+logo+"\"><div><h1>RAMANUJAN ACADEMY</h1><b>APPROVED COURSE FEE CATALOGUE</b><p>Simplifying Your Academic Preparations</p></div></header><p>Generated on "+new Date().toLocaleDateString("en-IN")+" · "+rows.length+" fee structures</p><table><thead><tr><th>Academic year</th><th>Class</th><th>Board</th><th>Course</th><th>Fee</th><th>Effective period</th><th>Status</th></tr></thead><tbody>"+body+"</tbody></table><p class=\"note\">For admission counselling use. Confirm the current active structure and any approved student-specific scholarship or discount before making an admission offer.</p><script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>");
  w.document.close();
}
function printReceipt(receipt: Receipt) {
  const win = window.open("", "_blank", "width=900,height=760");
  if (!win) return;
  const rows = [
    ["Student", receipt.student_name],
    ["Academic year", receipt.academic_year],
    ["Class / Board", `Class ${receipt.class} / ${receipt.board || "—"}`],
    ["Branch", receipt.branch_name || "—"],
    ["Batch / Course", `${receipt.batch || "—"} / ${receipt.course_name || "—"}`],
    ["Fee head", receipt.fee_type || "Tuition Fee"],
    ["Payment date", receipt.payment_date],
    ["Payment mode", receipt.payment_mode || "—"],
    ["Reference", receipt.reference_number || "—"],
    ["Total fee", money(receipt.total_fee)],
    ["Scholarship", money(receipt.scholarship)],
    ["Discount", money(receipt.discount)],
    ["Net payable", money(receipt.net_fee)],
    ["This payment", money(receipt.amount)],
    ["Cumulative paid", money(receipt.cumulative_paid)],
    ["Outstanding after payment", money(receipt.outstanding_after_payment)],
    ["Next instalment due", receipt.next_installment_due_date || "Not scheduled"],
  ];
  win.document.write(`<!doctype html><html><head><title>Fee Receipt ${escapeHtml(receipt.receipt_number)}</title><style>
    body{font-family:Arial,sans-serif;color:#172033;margin:28px}.sheet{max-width:760px;margin:auto;border:1px solid #ccd3df;padding:28px}
    header{display:flex;align-items:center;gap:18px;border-bottom:2px solid #1e3a8a;padding-bottom:18px}header img{width:82px;height:82px;object-fit:contain}
    h1{font-size:23px;margin:0 0 5px;color:#1e3a8a}p{margin:3px 0;color:#596579}.receipt{display:flex;justify-content:space-between;margin:20px 0;font-weight:bold}
    table{width:100%;border-collapse:collapse}td{padding:9px 7px;border-bottom:1px solid #e5e9f0}td:first-child{color:#647084;width:42%}
    .amount{font-size:22px;font-weight:bold;color:#1e3a8a}.sign{display:flex;justify-content:space-between;margin-top:55px}.sign span{border-top:1px solid #7c8798;padding-top:8px;width:220px;text-align:center}
    footer{margin-top:20px;border-top:1px solid #e5e9f0;padding-top:12px;color:#647084;font-size:12px}
    @media print{body{margin:0}.sheet{border:0}}
  </style></head><body><main class="sheet">
    <header><img src="${logo}" alt="Ramanujan Academy"><div><h1>RAMANUJAN ACADEMY</h1><p>Simplifying Your Academic Preparations</p><p>Official Fee Payment Receipt</p></div></header>
    <div class="receipt"><span>Receipt No: ${escapeHtml(receipt.receipt_number)}</span><span class="amount">${money(receipt.amount)}</span></div>
    <table>${rows.map(([k,v]) => `<tr><td>${escapeHtml(k)}</td><td><b>${escapeHtml(v)}</b></td></tr>`).join("")}</table>
    <div class="sign"><span>Parent / Depositor Signature</span><span>Authorised Signatory</span></div>
    <footer>Computer-generated receipt. Please retain it for your records. Any correction must be authorised by the Academy.</footer>
  </main><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>`);
  win.document.close();
}

export function AcademicYearFeeManagement() {
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [ledger, setLedger] = useState<Enrollment[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [studentLookup, setStudentLookup] = useState("");
  const [structureSearch, setStructureSearch] = useState("");
  const [structureYear, setStructureYear] = useState("All");
  const [editingFeeStructureId, setEditingFeeStructureId] = useState<string | null>(null);
  const [editingFeeStructureActive, setEditingFeeStructureActive] = useState(true);
  const structureFormRef = useRef<HTMLDivElement>(null);
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchCode, setNewBranchCode] = useState("");
  const [savingBranch, setSavingBranch] = useState(false);
  const [year, setYear] = useState(currentYear);
  const [branch, setBranch] = useState("All");
  const [selectedId, setSelectedId] = useState("");
  const [feeStructureId, setFeeStructureId] = useState("");
  const [boardValue, setBoardValue] = useState("");
  const [batchValue, setBatchValue] = useState("");
  const [branchValue, setBranchValue] = useState("");
  const [classTiming, setClassTiming] = useState("");
  const [admissionWhatsapp, setAdmissionWhatsapp] = useState("");
  const [scheduleNote, setScheduleNote] = useState("");
  const [counsellingNotes, setCounsellingNotes] = useState("");
  const [agreedTotalFee, setAgreedTotalFee] = useState("");
  const [agreedScholarship, setAgreedScholarship] = useState("0");
  const [agreedDiscount, setAgreedDiscount] = useState("0");
  const [structureForm, setStructureForm] = useState({
    academic_year: currentYear, class_name: "", board: "CBSE", course_name: "Full Course",
    fee_amount: "", effective_from: today(), effective_to: "",
  });
  const [payment, setPayment] = useState({ amount: "", payment_date: today(), next_installment_due_date: "", payment_mode: "Cash", fee_type: "Tuition Fee", cash_bank: "Cash", reference_number: "", notes: "" });
  const [plan, setPlan] = useState({ count: "4", first_due_date: today(), interval: "1" });
  const [parentConsent, setParentConsent] = useState(false);
  const [consentSource, setConsentSource] = useState("");
  const [enrolment, setEnrolment] = useState({
    student_id: "", academic_year: currentYear, branch_id: "", class_name: "", board: "",
    batch: "", course_name: "General", admission_date: today(), status: "active",
  });

  const load = useCallback(async () => {
    setLoading(true);
    const [s, b, fs, l] = await Promise.all([
      supabase.from("students").select("id,access_code,name,phone,parent_name,class,board,batch,branch_id,parent_id,academic_year,admission_date,status").order("name"),
      supabase.from("branches").select("id,name,code").eq("active", true).order("name"),
      supabase.from("fee_structures").select("id,academic_year,class,board,course_name,fee_amount,effective_from,effective_to,is_active").order("academic_year", { ascending: false }).order("class").order("board").order("course_name"),
      (supabase as any).from("finance_enrollment_ledger").select("*").order("academic_year", { ascending: false }).order("student_name"),
    ]);
    const errors = [s.error, b.error, fs.error, l.error].filter(Boolean);
    if (errors.length) {
      console.error("Academic-year finance load errors", errors);
      toast({ title: "Could not load all finance data", description: "Check admin finance permissions and refresh.", variant: "destructive" });
    }
    setStudents((s.data as Student[]) || []);
    setBranches((b.data as Branch[]) || []);
    setStructures((fs.data as FeeStructure[]) || []);
    setLedger((l.data as Enrollment[]) || []);
    setLoading(false);
  }, [toast]);

  useEffect(() => { void load(); }, [load]);

  const years = useMemo(() => uniqueAcademicYears([
    ...ledger.map(r => r.academic_year), ...students.map(s => s.academic_year),
    ...structures.map(s => s.academic_year), previousYear, currentYear, nextYear,
  ]), [ledger, students, structures]);

  const filtered = useMemo(() => ledger.filter(row => {
    const haystack = [row.student_name, row.class, row.board, row.batch, row.course_name, row.branch_name].join(" ").toLowerCase();
    return matchesAcademicYearScope(row, year, branch) && (!search || haystack.includes(search.toLowerCase()));
  }), [ledger, year, branch, search]);

  const selected = filtered.find(row => row.enrollment_id === selectedId) || ledger.find(row => row.enrollment_id === selectedId) || null;
  const selectedStudent = selected ? students.find(s => s.id === selected.student_id) : null;

  useEffect(() => {
    let active = true;
    if (!selected?.enrollment_id) return;
    void (async () => {
      const { data, error } = await (supabase as any).from("student_enrollments")
        .select("class_timing,admission_whatsapp_number,payment_schedule_note,counselling_notes,agreed_total_fee,agreed_scholarship,agreed_discount")
        .eq("id", selected.enrollment_id).maybeSingle();
      if (!active || error || !data) return;
      setClassTiming(data.class_timing || "");
      setAdmissionWhatsapp(data.admission_whatsapp_number || selectedStudent?.phone || "");
      setScheduleNote(data.payment_schedule_note || "");
      setCounsellingNotes(data.counselling_notes || "");
      setAgreedTotalFee(data.agreed_total_fee != null ? String(data.agreed_total_fee) : (selected.total_fee ? String(selected.total_fee) : ""));
      setAgreedScholarship(String(data.agreed_scholarship ?? selected.scholarship ?? 0));
      setAgreedDiscount(String(data.agreed_discount ?? selected.discount ?? 0));
    })();
    return () => { active = false; };
  }, [selected?.enrollment_id]);

  useEffect(() => {
    setBoardValue(selected?.board || "");
    setBatchValue(selected?.batch || "");
    setBranchValue(selected?.branch_id || "");
    setFeeStructureId(selected?.fee_structure_id || "");
  }, [selected?.enrollment_id]);

  useEffect(() => {
    let active = true;
    if (!selectedStudent?.parent_id) {
      setParentConsent(false);
      setConsentSource("");
      return () => { active = false; };
    }
    void (async () => {
      const { data, error } = await (supabase as any).from("parents")
        .select("whatsapp_consent,whatsapp_consent_source").eq("id", selectedStudent.parent_id).maybeSingle();
      if (!active) return;
      if (error) {
        toast({ title: "Parent consent status unavailable", description: error.message, variant: "destructive" });
        return;
      }
      setParentConsent(Boolean(data?.whatsapp_consent));
      setConsentSource(data?.whatsapp_consent_source || "");
    })();
    return () => { active = false; };
  }, [selectedStudent?.parent_id, toast]);
  const matchingStructures = structures.filter(fs => selected && fs.academic_year.trim() === selected.academic_year.trim() && fs.class.trim().toLowerCase() === selected.class.trim().toLowerCase() && (fs.board.trim().toUpperCase() === "ANY" || fs.board.trim().toUpperCase() === (selected.board || "").trim().toUpperCase()));
  const studentMatches = students.filter(s => s.status === "active").filter(s => { const q=studentLookup.trim().toLowerCase(); return !q || [s.name,s.phone,s.access_code,s.parent_name,s.class,s.board].some(v=>String(v||"").toLowerCase().includes(q)); }).slice(0,40);
  const selectedMaster = students.find(s=>s.id===enrolment.student_id) || null;
  const existingYearCourses = selectedMaster ? ledger.filter(r=>r.student_id===selectedMaster.id && r.academic_year===enrolment.academic_year.trim()) : [];
  const structureRows = structures.filter(fs=>(!structureSearch || [fs.academic_year,fs.class,fs.board,fs.course_name].join(" ").toLowerCase().includes(structureSearch.toLowerCase())) && (structureYear==="All" || fs.academic_year===structureYear));
  const totals = filtered.reduce((acc, row) => ({
    net: acc.net + Number(row.net_fee || 0),
    paid: acc.paid + Number(row.paid || 0),
    outstanding: acc.outstanding + Number(row.outstanding || 0),
  }), { net: 0, paid: 0, outstanding: 0 });

  const loadReceipts = async (feeAccountId: string) => {
    const result = await (supabase as any).from("finance_receipt_register").select("*")
      .eq("fee_account_id", feeAccountId).order("payment_date", { ascending: false }).order("payment_id", { ascending: false });
    if (result.error) {
      toast({ title: "Receipt history unavailable", description: result.error.message, variant: "destructive" });
      setReceipts([]);
      return;
    }
    setReceipts((result.data as Receipt[]) || []);
  };

  const createBranch = async () => {
    const name = newBranchName.trim();
    const code = newBranchCode.trim().toUpperCase();
    if (!name) { toast({ title: "Enter a branch name", variant: "destructive" }); return; }
    if (branches.some(b => b.name.trim().toLowerCase() === name.toLowerCase() || (code && (b.code || "").trim().toUpperCase() === code))) {
      toast({ title: "Branch already exists", description: "Choose the existing branch instead of creating a duplicate.", variant: "destructive" });
      return;
    }
    setSavingBranch(true);
    const { data, error } = await supabase.from("branches").insert({ name, code: code || null, active: true }).select("id,name,code").single();
    if (error) toast({ title: "Branch not created", description: error.message, variant: "destructive" });
    else {
      setBranches(current => [...current, data as Branch].sort((a,b)=>a.name.localeCompare(b.name)));
      setEnrolment(current => ({ ...current, branch_id: data.id }));
      setBranchValue(data.id);
      setNewBranchName(""); setNewBranchCode("");
      toast({ title: "New branch created", description: name + " is now available for enrolments." });
    }
    setSavingBranch(false);
  };

  const createEnrolment = async () => {
    if (!enrolment.student_id || !enrolment.academic_year.trim() || !enrolment.class_name.trim() || !enrolment.course_name.trim()) {
      toast({ title: "Complete the enrolment details", description: "Student, academic year, class and course are required.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { data, error } = await (supabase as any).from("student_enrollments").insert({
      ...enrolment, branch_id: enrolment.branch_id || null, board: enrolment.board || null,
      batch: enrolment.batch || null, created_by: (await supabase.auth.getUser()).data.user?.id || null,
    }).select("id").single();
    if (error) {
      toast({ title: "Enrolment not created", description: error.message.includes("duplicate") ? "This student already has this course enrolment in the selected academic year." : error.message, variant: "destructive" });
    } else {
      toast({ title: "Academic-year enrolment created", description: "The previous year's fee account and receipts remain separate." });
      setSelectedId(data.id);
      setYear(enrolment.academic_year);
      setEnrolment(f => ({ ...f, student_id: "", course_name: "General", batch: "" }));
      await load();
    }
    setSaving(false);
  };

  const resetFeeStructureEditor = () => {
    setEditingFeeStructureId(null);
    setEditingFeeStructureActive(true);
    setStructureForm({ academic_year: currentYear, class_name: "", board: "CBSE", course_name: "Full Course", fee_amount: "", effective_from: today(), effective_to: "" });
  };

  const openFeeStructureEditor = (fs: FeeStructure) => {
    setEditingFeeStructureId(fs.id);
    setEditingFeeStructureActive(fs.is_active);
    setStructureForm({ academic_year: fs.academic_year, class_name: fs.class, board: fs.board, course_name: fs.course_name, fee_amount: String(fs.fee_amount), effective_from: fs.effective_from, effective_to: fs.effective_to || "" });
    requestAnimationFrame(() => structureFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
    toast({ title: "Fee structure loaded", description: "Edit the fields above and select Save changes." });
  };

  const createFeeStructure = async () => {
    if (!structureForm.academic_year.trim() || !structureForm.class_name.trim() || !structureForm.board.trim() || !structureForm.course_name.trim() || Number(structureForm.fee_amount) <= 0 || !structureForm.effective_from || (structureForm.effective_to && structureForm.effective_to < structureForm.effective_from)) {
      toast({ title: "Complete the fee structure details", description: "Academic year, class, board, course, fee and a valid effective period are required.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const payload = {
      academic_year: structureForm.academic_year.trim(), class: structureForm.class_name.trim(),
      board: structureForm.board.trim().toUpperCase() === "ANY" ? "Any" : structureForm.board.trim().toUpperCase(),
      course_name: structureForm.course_name.trim(), fee_amount: Number(structureForm.fee_amount),
      currency: "INR", effective_from: structureForm.effective_from, effective_to: structureForm.effective_to || null,
      is_active: editingFeeStructureId ? editingFeeStructureActive : true,
      created_by: (await supabase.auth.getUser()).data.user?.id || null,
    };
    const result = editingFeeStructureId
      ? await supabase.from("fee_structures").update(payload).eq("id", editingFeeStructureId).select("id").single()
      : await supabase.from("fee_structures").upsert(payload, { onConflict: "academic_year,class,board,course_name" }).select("id").single();
    if (result.error) {
      toast({ title: editingFeeStructureId ? "Fee structure update failed" : "Fee structure not saved", description: result.error.message, variant: "destructive" });
    } else {
      toast({ title: editingFeeStructureId ? "Fee structure updated" : "Fee structure created", description: editingFeeStructureId ? "The selected saved record was updated. Existing admission agreements and receipts are not rewritten." : "The structure is now available for admissions." });
      resetFeeStructureEditor();
      await load();
    }
    setSaving(false);
  };

  const saveEnrollmentDetails = async () => {
    if (!selected) return;
    setSaving(true);
    const { error } = await (supabase as any).from("student_enrollments").update({
      board: boardValue.trim() ? boardValue.trim().toUpperCase() : null,
      batch: batchValue.trim() || null,
      branch_id: branchValue || null,
      class_timing: classTiming.trim() || null,
      admission_whatsapp_number: admissionWhatsapp.trim() || null,
      payment_schedule_note: scheduleNote.trim() || null,
      counselling_notes: counsellingNotes.trim() || null,
      agreed_total_fee: agreedTotalFee === "" ? null : Number(agreedTotalFee),
      agreed_scholarship: Number(agreedScholarship || 0),
      agreed_discount: Number(agreedDiscount || 0),
    }).eq("id", selected.enrollment_id);
    if (error) {
      toast({ title: "Enrolment details not saved", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Enrolment details saved", description: "Select or reapply the matching course fee structure to refresh fee snapshots." });
      setFeeStructureId("");
      await load();
    }
    setSaving(false);
  };

  const applyStructure = async () => {
    if (!selected || !feeStructureId) {
      toast({ title: "Select a fee structure", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { data, error } = await (supabase as any).rpc("apply_enrollment_fee_structure_selected", {
      p_enrollment_id: selected.enrollment_id, p_fee_structure_id: feeStructureId,
      p_reason: "Applied from Academic Year Fee Management",
    });
    if (error) toast({ title: "Fee structure not applied", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Fee account ready", description: `Net payable: ${money(data?.net_fee)}` });
      setFeeStructureId("");
      await load();
      if (data?.fee_account_id) await loadReceiptsForSelected(data.fee_account_id);
    }
    setSaving(false);
  };

  const loadReceiptsForSelected = async (id?: string) => {
    const accountId = id || selected?.fee_account_id;
    if (accountId) await loadReceipts(accountId);
  };

  const recordPayment = async () => {
    if (!selected?.fee_account_id || Number(payment.amount) <= 0) {
      toast({ title: "Select a fee account and enter a valid amount", variant: "destructive" });
      return;
    }
    const receiptWindow = window.open("", "_blank", "width=900,height=760");
    setSaving(true);
    const { data, error } = await supabase.rpc("record_fee_payment", {
      p_fee_account_id: selected.fee_account_id,
      p_payment_date: payment.payment_date,
      p_amount: Number(payment.amount),
      p_payment_mode: payment.payment_mode,
      p_reference_number: payment.reference_number || null,
      p_notes: payment.notes || null,
      p_fee_type: payment.fee_type,
      p_cash_bank: payment.cash_bank,
    });
    if (error) {
      receiptWindow?.close();
      toast({ title: "Payment not recorded", description: error.message, variant: "destructive" });
    } else {
      if (payment.next_installment_due_date) {
        const dueDateUpdate = await supabase.rpc("update_fee_payment_receipt_due_date", {
          p_payment_id: data.payment_id,
          p_next_installment_due_date: payment.next_installment_due_date,
          p_reason: "Next instalment date entered while recording payment in academic-year fee management",
        });
        if (dueDateUpdate.error) toast({ title: "Payment saved; due date not saved", description: dueDateUpdate.error.message, variant: "destructive" });
      }
      const receiptResult = await (supabase as any).from("finance_receipt_register").select("*").eq("payment_id", data.payment_id).maybeSingle();
      if (receiptResult.data) {
        if (receiptWindow) {
          receiptWindow.document.write("<!doctype html><title>Preparing receipt</title><p style='font:16px Arial;padding:24px'>Preparing your receipt…</p>");
          receiptWindow.document.close();
          printReceiptIntoWindow(receiptWindow, receiptResult.data as Receipt);
        } else {
          printReceipt(receiptResult.data as Receipt);
        }
      } else {
        receiptWindow?.close();
        toast({ title: "Payment saved", description: `Receipt ${data.receipt_number} saved; use receipt history to reprint.` });
      }
      toast({ title: "Payment recorded", description: `Receipt ${data.receipt_number} created. Parent notification is queued for approval only.` });
      setPayment(f => ({ ...f, amount: "", reference_number: "", notes: "", next_installment_due_date: "" }));
      await load();
      await loadReceiptsForSelected();
    }
    setSaving(false);
  };

  const saveParentConsent = async () => {
    if (!selectedStudent?.parent_id) {
      toast({ title: "No parent is linked to this student", variant: "destructive" });
      return;
    }
    if (parentConsent && !consentSource.trim()) {
      toast({ title: "Record the consent source", description: "Enter how the parent gave explicit consent before saving.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await (supabase as any).from("parents").update({
      whatsapp_consent: parentConsent,
      whatsapp_consent_at: parentConsent ? new Date().toISOString() : null,
      whatsapp_consent_source: parentConsent ? consentSource.trim() : null,
    }).eq("id", selectedStudent.parent_id);
    if (error) toast({ title: "Consent record not saved", description: error.message, variant: "destructive" });
    else toast({ title: "Parent consent record updated", description: parentConsent ? "Fee WhatsApp alerts may be queued for staff approval." : "Fee WhatsApp alerts are disabled for this parent." });
    setSaving(false);
  };

  const printAdmissionAgreement = async () => {
    if (!selected || !selectedStudent) return;
    const [parent, subjectsResult, scheduleResult] = await Promise.all([
      selectedStudent.parent_id ? (supabase as any).from("parents").select("name,phone,whatsapp_phone").eq("id", selectedStudent.parent_id).maybeSingle() : Promise.resolve({data:null}),
      (supabase as any).from("student_subjects").select("subject").eq("student_id", selected.student_id).eq("is_enrolled", true).order("subject"),
      selected.fee_account_id ? (supabase as any).from("fee_installments").select("due_date,amount,paid_amount,status").eq("fee_account_id", selected.fee_account_id).order("due_date") : Promise.resolve({data:[]}),
    ]);
    const w = window.open("", "_blank", "width=900,height=900");
    if (!w) { toast({title:"Print window blocked",description:"Allow pop-ups to print the admission confirmation.",variant:"destructive"}); return; }
    const total = Number(agreedTotalFee || selected.total_fee || 0);
    const scholarship = Number(agreedScholarship || 0);
    const discount = Number(agreedDiscount || 0);
    const net = Math.max(0,total-scholarship-discount);
    const phone = admissionWhatsapp || parent.data?.whatsapp_phone || parent.data?.phone || selectedStudent.phone || "—";
    const details: Array<[string,string]> = [
      ["Student",selected.student_name],["Parent / guardian",parent.data?.name || selectedStudent.parent_name || "—"],
      ["Student phone",selectedStudent.phone || "—"],["WhatsApp number recorded",phone],
      ["Academic year",selected.academic_year],["Class / board","Class "+selected.class+" / "+(boardValue || selected.board || "—")],
      ["Branch",branches.find(b=>b.id===branchValue)?.name || selected.branch_name || "—"],
      ["Course",selected.course_name],["Batch",batchValue || selected.batch || "—"],["Class timing",classTiming || "Not recorded"],
      ["Subjects selected",(subjectsResult.data || []).map((r:any)=>r.subject).join(", ") || "No subjects recorded"],
      ["Total course fee",money(total)],["Scholarship",money(scholarship)],["Discount",money(discount)],["Final net fee payable",money(net)],
      ["Payment schedule agreed",scheduleNote || ((scheduleResult.data || []).map((r:any)=>r.due_date+": "+money(r.amount)).join(" | ") || "Not finalised")],
      ["Counselling / admission notes",counsellingNotes || "—"],
    ];
    const rows = details.map((r,i)=>'<tr'+(i>=11&&i<=14?' class="fee"':'')+'><td>'+escapeHtml(r[0])+'</td><td><b>'+escapeHtml(r[1])+'</b></td></tr>').join("");
    const instalments = (scheduleResult.data || []).length ? '<h2>Instalment details</h2><table><tr><td>Due date</td><td>Amount</td><td>Paid</td><td>Status</td></tr>'+(scheduleResult.data || []).map((r:any)=>'<tr><td>'+escapeHtml(r.due_date)+'</td><td>'+money(r.amount)+'</td><td>'+money(r.paid_amount)+'</td><td>'+escapeHtml(r.status)+'</td></tr>').join("")+'</table>' : "";
    w.document.write('<!doctype html><html><head><title>Admission Confirmation</title><style>@page{size:A4;margin:14mm}body{font:12px Arial;color:#172033}.sheet{max-width:780px;margin:auto;padding:22px}header{display:flex;gap:16px;border-bottom:3px solid #1e3a8a;padding-bottom:12px}header img{width:70px;height:70px;object-fit:contain}h1{color:#1e3a8a;font-size:22px;margin:0}h2{font-size:15px;margin:18px 0 8px}table{width:100%;border-collapse:collapse}td{padding:7px;border-bottom:1px solid #e2e8f0}td:first-child{width:36%;color:#64748b}.fee{background:#eff6ff}.sign{display:flex;justify-content:space-between;margin-top:45px}.sign span{width:220px;border-top:1px solid #475569;text-align:center;padding-top:7px}footer{margin-top:16px;font-size:10px;color:#64748b}@media print{.sheet{padding:0}}</style></head><body><main class="sheet"><header><img src="'+logo+'"><div><h1>RAMANUJAN ACADEMY</h1><b>ADMISSION &amp; COUNSELLING CONFIRMATION</b><p>Simplifying Your Academic Preparations</p></div></header><h2>Student and course details</h2><table>'+rows+'</table>'+instalments+'<div class="sign"><span>Parent / Guardian Signature</span><span>Authorised Academy Representative</span></div><footer>This document records the subjects, batch, timing, WhatsApp contact and fee/payment terms agreed at counselling and admission.</footer></main><script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>');
    w.document.close();
  };

  const createSchedule = async () => {
    if (!selected?.fee_account_id) {
      toast({ title: "Apply a fee structure first", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await (supabase as any).rpc("create_fee_installment_schedule", {
      p_fee_account_id: selected.fee_account_id, p_installment_count: Number(plan.count),
      p_first_due_date: plan.first_due_date, p_interval_months: Number(plan.interval),
    });
    if (error) toast({ title: "Instalment plan not created", description: error.message, variant: "destructive" });
    else { toast({ title: "Instalment plan created" }); await load(); }
    setSaving(false);
  };

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="text-xl font-bold">Academic Year Fee Management</h3><p className="text-sm text-muted-foreground">Separate enrolments, fee accounts, instalments and receipts for each academic year.</p></div>
      <Button variant="outline" onClick={() => void load()} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Net fee billed · selected year</p><p className="mt-1 text-2xl font-bold">{money(totals.net)}</p></CardContent></Card>
      <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Collected</p><p className="mt-1 text-2xl font-bold">{money(totals.paid)}</p></CardContent></Card>
      <Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Outstanding</p><p className="mt-1 text-2xl font-bold">{money(totals.outstanding)}</p></CardContent></Card>
    </div>
    <div className="grid gap-3 md:grid-cols-3">
      <div className="space-y-1"><Label>Academic year</Label><NativeSelect value={year} onValueChange={setYear} options={years.map(y => ({ value: y, label: y }))} /></div>
      <div className="space-y-1"><Label>Branch</Label><NativeSelect value={branch} onValueChange={setBranch} options={[{ value: "All", label: "All branches" }, ...branches.map(b => ({ value: b.id, label: b.name }))]} /></div>
      <div className="space-y-1"><Label>Search student / class / batch / course</Label><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search records" /></div></div>
    </div>
    <Card><CardHeader><CardTitle className="flex items-center gap-2"><Plus className="h-5 w-5" />Create academic-year enrolment</CardTitle><p className="text-sm text-muted-foreground">A student can have a new enrolment and fee account each year without changing previous-year records.</p></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1 sm:col-span-2"><Label>Find existing student (name / phone / Student ID)</Label><Input value={studentLookup} onChange={e=>setStudentLookup(e.target.value)} placeholder="Search active students by name, phone or Student ID…"/><NativeSelect value={enrolment.student_id} onValueChange={id=>{const s=students.find(x=>x.id===id);setEnrolment(f=>({...f,student_id:id,class_name:s?.class||f.class_name,board:s?.board||f.board,branch_id:s?.branch_id||f.branch_id,batch:s?.batch||f.batch,admission_date:today()}));}} options={studentMatches.map(s=>({value:s.id,label:s.name+" · "+(s.access_code||s.id.slice(0,8))+" · "+(s.phone||"No phone")+" · Class "+s.class}))} placeholder="Choose an active student record"/></div>
        <div className="space-y-1"><Label>Academic year</Label><Input value={enrolment.academic_year} onChange={e => setEnrolment(f => ({ ...f, academic_year: e.target.value }))} placeholder="2027-28" /></div>
        <div className="space-y-1"><Label>Class / Standard</Label><Input value={enrolment.class_name} onChange={e => setEnrolment(f => ({ ...f, class_name: e.target.value }))} placeholder="10" /></div>
        <div className="space-y-1"><Label>Board</Label><Input value={enrolment.board} onChange={e => setEnrolment(f => ({ ...f, board: e.target.value }))} placeholder="CBSE / ICSE / SSC" /></div>
        <div className="space-y-1"><Label>Branch</Label><NativeSelect value={enrolment.branch_id} onValueChange={v => setEnrolment(f => ({ ...f, branch_id: v }))} options={branches.map(b => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /><div className="grid grid-cols-[1fr_100px_auto] gap-1"><Input value={newBranchName} onChange={e=>setNewBranchName(e.target.value)} placeholder="New branch name"/><Input value={newBranchCode} onChange={e=>setNewBranchCode(e.target.value)} placeholder="Code"/><Button type="button" size="sm" variant="outline" disabled={savingBranch||!newBranchName.trim()} onClick={()=>void createBranch()}>{savingBranch?"Saving…":"Add"}</Button></div><p className="text-xs text-muted-foreground">Create a branch here and select it for this admission.</p></div>
        <div className="space-y-1"><Label>Batch</Label><Input value={enrolment.batch} onChange={e => setEnrolment(f => ({ ...f, batch: e.target.value }))} placeholder="Morning / Evening" /></div>
        <div className="space-y-1"><Label>Course</Label><Input value={enrolment.course_name} onChange={e => setEnrolment(f => ({ ...f, course_name: e.target.value }))} placeholder="Foundation / JEE / NEET" /></div>
        <div className="space-y-1"><Label>Admission date</Label><Input type="date" value={enrolment.admission_date} onChange={e => setEnrolment(f => ({ ...f, admission_date: e.target.value }))} /></div>
        {selectedMaster && <div className="sm:col-span-2 xl:col-span-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-950"><b>Existing master student selected:</b> {selectedMaster.name} · Student ID {selectedMaster.access_code||selectedMaster.id.slice(0,8)} · {selectedMaster.phone||"Phone not recorded"}. All academic years and linked records remain connected to this student ID.{existingYearCourses.length>0 && <p className="mt-2 text-amber-800"><b>Existing enrolment in {enrolment.academic_year}:</b> {existingYearCourses.map(r=>r.course_name).join(", ")}. Check before adding another course.</p>}</div>}
        <div className="sm:col-span-2 xl:col-span-4"><Button onClick={()=>void createEnrolment()} disabled={saving||!enrolment.student_id||existingYearCourses.some(r=>r.course_name.trim().toLowerCase()===enrolment.course_name.trim().toLowerCase())}><Plus className="mr-2 h-4 w-4"/>Create enrolment</Button><p className="mt-2 text-xs text-muted-foreground">This creates an academic-year enrolment for an existing student; it does not create a duplicate student master record. One enrolment per course per academic year.</p></div>
      </CardContent>
    </Card>
    <Card ref={structureFormRef}><CardHeader><CardTitle className="flex items-center gap-2"><Wallet className="h-5 w-5" />Fee structure setup</CardTitle><p className="text-sm text-muted-foreground">Create fee structures for each academic year, class, board and course. Use this for missing classes such as 11th and 12th; enter the academy-approved fee amount.</p></CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1"><Label>Academic year</Label><Input value={structureForm.academic_year} onChange={e => setStructureForm(f => ({ ...f, academic_year: e.target.value }))} placeholder="2026-27" /></div>
        <div className="space-y-1"><Label>Class / Standard</Label><Input value={structureForm.class_name} onChange={e => setStructureForm(f => ({ ...f, class_name: e.target.value }))} placeholder="11th / 12th" /></div>
        <div className="space-y-1"><Label>Board</Label><NativeSelect value={structureForm.board} onValueChange={v => setStructureForm(f => ({ ...f, board: v }))} options={["CBSE","ICSE","SSC","IGCSE","Any"].map(v => ({ value: v, label: v }))} /></div>
        <div className="space-y-1"><Label>Course</Label><Input value={structureForm.course_name} onChange={e => setStructureForm(f => ({ ...f, course_name: e.target.value }))} placeholder="PCMB / Full Course / Maths Only" /></div>
        <div className="space-y-1"><Label>Fee amount (₹)</Label><Input type="number" min="1" value={structureForm.fee_amount} onChange={e => setStructureForm(f => ({ ...f, fee_amount: e.target.value }))} placeholder="Enter approved fee" /></div>
        <div className="space-y-1"><Label>Effective from</Label><Input type="date" value={structureForm.effective_from} onChange={e => setStructureForm(f => ({ ...f, effective_from: e.target.value }))} /></div>
        <div className="space-y-1"><Label>Effective to (optional)</Label><Input type="date" value={structureForm.effective_to} onChange={e => setStructureForm(f => ({ ...f, effective_to: e.target.value }))} /></div>
        <div className="flex items-end gap-2"><Button onClick={() => void createFeeStructure()} disabled={saving || Number(structureForm.fee_amount) <= 0}>{saving ? "Saving…" : editingFeeStructureId ? "Save changes" : "Create fee structure"}</Button>{editingFeeStructureId && <Button type="button" variant="outline" onClick={resetFeeStructureEditor} disabled={saving}>Cancel edit</Button>}</div>{editingFeeStructureId && <p className="sm:col-span-2 xl:col-span-4 text-sm text-amber-700">Editing an existing fee structure. Saving updates this record only; existing admission agreements and issued receipts remain unchanged.</p>}
      </CardContent>
      <CardContent className="space-y-3 border-t pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h4 className="font-semibold">Complete fee structure register</h4><p className="text-xs text-muted-foreground">All saved structures, including inactive and historical rates. Edit loads a saved structure into the form above.</p></div><Button variant="outline" onClick={() => printFeeStructureRegister(structureRows)} disabled={!structureRows.length}><Printer className="mr-2 h-4 w-4"/>Print fee catalogue</Button></div>
        <div className="grid gap-2 sm:grid-cols-[1fr_auto]"><Input value={structureSearch} onChange={e=>setStructureSearch(e.target.value)} placeholder="Search year, class, board or course…"/><NativeSelect value={structureYear} onValueChange={setStructureYear} options={[{value:"All",label:"All academic years"},...years.map(y=>({value:y,label:y}))]}/></div>
        <div className="overflow-auto rounded-lg border"><table className="w-full min-w-[900px] text-sm"><thead className="bg-muted/50"><tr className="text-left"><th className="p-3">Academic year</th><th className="p-3">Class</th><th className="p-3">Board</th><th className="p-3">Course</th><th className="p-3">Approved fee</th><th className="p-3">Effective period</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody>{structureRows.map(fs=><tr key={fs.id} className="border-t"><td className="p-3">{fs.academic_year}</td><td className="p-3">{fs.class}</td><td className="p-3">{fs.board}</td><td className="p-3 font-medium">{fs.course_name}</td><td className="p-3 font-semibold">{money(fs.fee_amount)}</td><td className="p-3">{fs.effective_from} – {fs.effective_to||"Ongoing"}</td><td className="p-3"><span className={fs.is_active?"text-emerald-700":"text-muted-foreground"}>{fs.is_active?"Active":"Inactive"}</span></td><td className="p-3"><Button size="sm" variant="outline" onClick={()=>openFeeStructureEditor(fs)}>Edit</Button></td></tr>)}</tbody></table>{!structureRows.length&&<p className="p-6 text-center text-sm text-muted-foreground">No fee structures match this filter.</p>}</div>
      </CardContent>
    </Card>
    <Card><CardHeader><CardTitle>Year-wise student fee ledger</CardTitle></CardHeader><CardContent>
      {loading ? <p className="py-8 text-center text-muted-foreground">Loading fee ledger…</p> : filtered.length === 0 ? <p className="py-8 text-center text-muted-foreground">No enrolments found for {year}. Create an enrolment or change the filters.</p> :
      <div className="overflow-auto"><table className="w-full min-w-[900px] text-sm"><thead><tr className="border-b text-left"><th className="p-2">Student</th><th className="p-2">Branch / Batch</th><th className="p-2">Course</th><th className="p-2">Total fee</th><th className="p-2">Scholarship</th><th className="p-2">Discount</th><th className="p-2">Net payable</th><th className="p-2">Paid</th><th className="p-2">Outstanding</th><th className="p-2">Next due</th><th className="p-2">Action</th></tr></thead>
      <tbody>{filtered.map(row => <tr key={row.enrollment_id} className={`border-b ${selectedId === row.enrollment_id ? "bg-muted/40" : ""}`}><td className="p-2 font-medium">{row.student_name}<div className="text-xs text-muted-foreground">Class {row.class} · {row.board || "—"}</div></td><td className="p-2">{row.branch_name || "—"}<div className="text-xs text-muted-foreground">{row.batch || "—"}</div></td><td className="p-2">{row.course_name}</td><td className="p-2">{money(row.total_fee)}</td><td className="p-2">{money(row.scholarship)}</td><td className="p-2">{money(row.discount)}</td><td className="p-2 font-semibold">{row.fee_account_id ? money(row.net_fee) : "Fee not set"}</td><td className="p-2">{money(row.paid)}</td><td className="p-2 font-semibold">{money(row.outstanding)}</td><td className="p-2 whitespace-nowrap">{row.next_installment_due_date || "Not scheduled"}<div className="text-xs text-muted-foreground">{row.next_installment_due_date ? money(row.next_installment_amount) : ""}</div></td><td className="p-2"><Button size="sm" variant="outline" onClick={() => { setSelectedId(row.enrollment_id); setFeeStructureId(row.fee_structure_id || ""); setBoardValue(row.board || ""); setBatchValue(row.batch || ""); setBranchValue(row.branch_id || ""); void loadReceiptsForSelected(row.fee_account_id || undefined); }}>Manage</Button></td></tr>)}</tbody></table></div>}
    </CardContent></Card>
    {selected && <Card><CardHeader><CardTitle>Manage fees · {selected.student_name} · {selected.academic_year}</CardTitle><p className="text-sm text-muted-foreground">Class {selected.class} · {selected.board || "—"} · {selected.branch_name || "—"} · {selected.batch || "—"} · {selected.course_name}</p></CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-3 rounded-lg border p-4">
          <h4 className="font-semibold">Academic enrolment details</h4>
          <p className="text-sm text-muted-foreground">Complete the board for legacy records before applying a course fee. Board values are saved in uppercase for consistent matching.</p>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1"><Label>Board</Label><Input value={boardValue} onChange={e => { setBoardValue(e.target.value); setFeeStructureId(""); }} placeholder="CBSE / ICSE / SSC / IGCSE" /></div>
            <div className="space-y-1"><Label>Branch</Label><NativeSelect value={branchValue} onValueChange={setBranchValue} options={branches.map(b => ({ value: b.id, label: b.name }))} placeholder="Choose branch" /></div>
            <div className="space-y-1"><Label>Batch</Label><Input value={batchValue} onChange={e => setBatchValue(e.target.value)} placeholder="Morning / Evening" /></div>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <div className="space-y-1"><Label>Class timing</Label><Input value={classTiming} onChange={e => setClassTiming(e.target.value)} placeholder="7:00 AM – 9:00 AM" /></div>
            <div className="space-y-1"><Label>Parent WhatsApp number for record</Label><Input value={admissionWhatsapp} onChange={e => setAdmissionWhatsapp(e.target.value)} placeholder="+91…" /></div>
            <div className="space-y-1"><Label>Agreed total fee (₹)</Label><Input type="number" min="0" value={agreedTotalFee} onChange={e => setAgreedTotalFee(e.target.value)} /></div>
            <div className="space-y-1"><Label>Scholarship (₹)</Label><Input type="number" min="0" value={agreedScholarship} onChange={e => setAgreedScholarship(e.target.value)} /></div>
            <div className="space-y-1"><Label>Discount (₹)</Label><Input type="number" min="0" value={agreedDiscount} onChange={e => setAgreedDiscount(e.target.value)} /></div>
            <div className="space-y-1"><Label>Final payment schedule agreed</Label><Input value={scheduleNote} onChange={e => setScheduleNote(e.target.value)} placeholder="4 instalments of ₹50,000 with dates…" /></div>
            <div className="space-y-1 sm:col-span-2 xl:col-span-3"><Label>Counselling / admission commitments</Label><Textarea value={counsellingNotes} onChange={e => setCounsellingNotes(e.target.value)} /></div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => void saveEnrollmentDetails()} disabled={saving}>Save admission agreement</Button><Button size="sm" onClick={() => void printAdmissionAgreement()}><Printer className="mr-2 h-4 w-4"/>Print admission confirmation</Button></div>
        </div>
        <div className="space-y-3 rounded-lg border p-4">
          <h4 className="font-semibold">Course fee structure</h4>
          {matchingStructures.length === 0 ? <p className="text-sm text-muted-foreground">No active fee structure matches this academic year, class and board. Complete the board above or create the approved structure in Fee Structure Setup.</p> : <div className="grid gap-3 sm:grid-cols-[1fr_auto]"><div className="space-y-1"><Label>Select course and fee</Label><NativeSelect value={feeStructureId} onValueChange={setFeeStructureId} options={matchingStructures.map(fs => ({ value: fs.id, label: fs.course_name + " — " + money(fs.fee_amount) }))} placeholder="Choose matching fee structure" /></div><div className="flex items-end"><Button onClick={() => void applyStructure()} disabled={saving || !feeStructureId}>Apply fee structure</Button></div></div>}
        </div>
        {selected.fee_account_id && <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Total fee</p><b>{money(selected.total_fee)}</b></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Net payable</p><b>{money(selected.net_fee)}</b></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Paid</p><b>{money(selected.paid)}</b></div><div className="rounded-lg border p-3"><p className="text-xs text-muted-foreground">Outstanding</p><b>{money(selected.outstanding)}</b></div></div>}
        {selected.fee_account_id && <div className="grid gap-4 lg:grid-cols-2">
          <div className="space-y-3 rounded-lg border p-4"><h4 className="font-semibold flex items-center gap-2"><Wallet className="h-4 w-4" />Record fee payment</h4>
            <div className="grid gap-3 sm:grid-cols-2"><div className="space-y-1"><Label>Amount</Label><Input type="number" min="1" value={payment.amount} onChange={e => setPayment(f => ({ ...f, amount: e.target.value }))} /></div><div className="space-y-1"><Label>Payment date</Label><Input type="date" value={payment.payment_date} onChange={e => setPayment(f => ({ ...f, payment_date: e.target.value }))} /></div><div className="space-y-1"><Label>Next instalment due date (optional)</Label><Input type="date" value={payment.next_installment_due_date} onChange={e => setPayment(f => ({ ...f, next_installment_due_date: e.target.value }))} /></div><div className="space-y-1"><Label>Payment mode</Label><NativeSelect value={payment.payment_mode} onValueChange={v => setPayment(f => ({ ...f, payment_mode: v }))} options={["Cash","UPI","Bank Transfer","Cheque","Card","Online"].map(v => ({ value: v, label: v }))} /></div><div className="space-y-1"><Label>Cash / Bank</Label><NativeSelect value={payment.cash_bank} onValueChange={v => setPayment(f => ({ ...f, cash_bank: v }))} options={[{value:"Cash",label:"Cash"},{value:"Bank",label:"Bank"}]} /></div><div className="space-y-1"><Label>Fee head</Label><Input value={payment.fee_type} onChange={e => setPayment(f => ({ ...f, fee_type: e.target.value }))} /></div><div className="space-y-1"><Label>Reference number</Label><Input value={payment.reference_number} onChange={e => setPayment(f => ({ ...f, reference_number: e.target.value }))} /></div></div>
            <div className="space-y-1"><Label>Notes</Label><Textarea value={payment.notes} onChange={e => setPayment(f => ({ ...f, notes: e.target.value }))} /></div>
            <Button onClick={() => void recordPayment()} disabled={saving || Number(payment.amount) <= 0}>Record payment & print receipt</Button>
          </div>
          <div className="space-y-3 rounded-lg border p-4"><h4 className="font-semibold flex items-center gap-2"><CalendarDays className="h-4 w-4" />Create instalment plan</h4>
            <div className="grid gap-3 sm:grid-cols-3"><div className="space-y-1"><Label>Instalments</Label><NativeSelect value={plan.count} onValueChange={v => setPlan(f => ({ ...f, count: v }))} options={[2,3,4,5,6,8,10,12].map(v => ({value:String(v),label:String(v)}))} /></div><div className="space-y-1"><Label>First due date</Label><Input type="date" value={plan.first_due_date} onChange={e => setPlan(f => ({ ...f, first_due_date: e.target.value }))} /></div><div className="space-y-1"><Label>Interval</Label><NativeSelect value={plan.interval} onValueChange={v => setPlan(f => ({ ...f, interval: v }))} options={[{value:"1",label:"Monthly"},{value:"2",label:"Every 2 months"},{value:"3",label:"Quarterly"}]} /></div></div>
            <Button variant="outline" onClick={() => void createSchedule()} disabled={saving}><CalendarDays className="mr-2 h-4 w-4" />Create schedule</Button>
          </div>
        </div>}
        <div className="space-y-3 rounded-lg border p-4">
          <h4 className="font-semibold">Parent WhatsApp consent</h4>
          {selectedStudent?.parent_id ? <>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={parentConsent} onChange={e => setParentConsent(e.target.checked)} className="mt-1" /><span>Parent has explicitly opted in to fee-payment WhatsApp notifications. Only tick this after receiving consent.</span></label>
            {parentConsent && <div className="space-y-1"><Label>Consent source / evidence</Label><Input value={consentSource} onChange={e => setConsentSource(e.target.value)} placeholder="Parent form / signed form / in-person confirmation" /></div>}
            <Button variant="outline" size="sm" onClick={() => void saveParentConsent()} disabled={saving || (parentConsent && !consentSource.trim())}>Save consent record</Button>
          </> : <p className="text-sm text-muted-foreground">No parent is linked to this student; WhatsApp alerts remain disabled.</p>}
        </div>
        {selected.fee_account_id && <div className="space-y-2"><h4 className="font-semibold flex items-center gap-2"><FileText className="h-4 w-4" />Receipt history</h4>
          {receipts.length === 0 ? <p className="text-sm text-muted-foreground">No receipts recorded for this enrolment yet.</p> : <div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Receipt</th><th className="p-2">Date</th><th className="p-2">Amount</th><th className="p-2">Cumulative paid</th><th className="p-2">Balance</th><th className="p-2">Reprint</th></tr></thead><tbody>{receipts.map(r => <tr key={r.payment_id} className="border-b"><td className="p-2">{r.receipt_number}</td><td className="p-2">{r.payment_date}</td><td className="p-2">{money(r.amount)}</td><td className="p-2">{money(r.cumulative_paid)}</td><td className="p-2">{money(r.outstanding_after_payment)}</td><td className="p-2"><Button size="sm" variant="outline" onClick={() => printReceipt(r)}><Printer className="mr-1 h-3 w-3" />Print</Button></td></tr>)}</tbody></table></div>}
        </div>}
        <div className="flex items-center gap-2 text-xs text-muted-foreground"><CheckCircle2 className="h-4 w-4" />Fee WhatsApp alerts are queued only when explicit parent consent and an active approval-required template exist. Staff approval is required; this screen never sends messages automatically.</div>
      </CardContent>
    </Card>}
  </div>;
}

function printReceiptIntoWindow(win: Window, receipt: Receipt) {
  const rows: Array<[string, string]> = [
    ["Student", receipt.student_name], ["Academic year", receipt.academic_year],
    ["Class / Board", `Class ${receipt.class} / ${receipt.board || "—"}`],
    ["Branch", receipt.branch_name || "—"], ["Batch / Course", `${receipt.batch || "—"} / ${receipt.course_name || "—"}`],
    ["Fee head", receipt.fee_type || "Tuition Fee"], ["Payment date", receipt.payment_date],
    ["Payment mode", receipt.payment_mode || "—"], ["Reference", receipt.reference_number || "—"],
    ["Total fee", money(receipt.total_fee)], ["Scholarship", money(receipt.scholarship)],
    ["Discount", money(receipt.discount)], ["Net payable", money(receipt.net_fee)],
    ["This payment", money(receipt.amount)], ["Cumulative paid", money(receipt.cumulative_paid)],
    ["Outstanding after payment", money(receipt.outstanding_after_payment)],
    ["Next instalment due", receipt.next_installment_due_date || "Not scheduled"],
  ];
  win.document.open();
  win.document.write(`<!doctype html><html><head><title>Fee Receipt ${escapeHtml(receipt.receipt_number)}</title><style>body{font-family:Arial;margin:28px;color:#172033}.sheet{max-width:760px;margin:auto;border:1px solid #ccd3df;padding:28px}header{display:flex;gap:18px;border-bottom:2px solid #1e3a8a;padding-bottom:18px}header img{width:82px}h1{color:#1e3a8a;font-size:23px}table{width:100%;border-collapse:collapse}td{padding:9px;border-bottom:1px solid #e5e9f0}td:first-child{width:42%;color:#647084}.sign{display:flex;justify-content:space-between;margin-top:55px}.sign span{border-top:1px solid #7c8798;padding-top:8px;width:220px;text-align:center}@media print{body{margin:0}.sheet{border:0}}</style></head><body><main class="sheet"><header><img src="${logo}" alt="Ramanujan Academy"><div><h1>RAMANUJAN ACADEMY</h1><p>Simplifying Your Academic Preparations</p><p>Official Fee Payment Receipt</p></div></header><p><b>Receipt No: ${escapeHtml(receipt.receipt_number)}</b></p><table>${rows.map(([k,v]) => `<tr><td>${escapeHtml(k)}</td><td><b>${escapeHtml(v)}</b></td></tr>`).join("")}</table><div class="sign"><span>Parent / Depositor Signature</span><span>Authorised Signatory</span></div></main><script>window.onload=()=>setTimeout(()=>window.print(),250)</script></body></html>`);
  win.document.close();
}
