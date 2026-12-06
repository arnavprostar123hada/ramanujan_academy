import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, Plus, CalendarClock, IndianRupee, TrendingUp, Wallet, Search, Pencil, Save, X, MessageCircle, MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { FinanceOwnerBooks } from "@/components/admin/FinanceOwnerBooks";
import { AcademicYearFeeManagement } from "@/components/admin/AcademicYearFeeManagement";

type Student = { id: string; name: string; class: string; board: string | null; batch: string | null; branch_id: string | null; academic_year: string | null; parent_id?: string | null; parent_name?: string | null; phone?: string | null; email?: string | null };
type ParentContact = { id: string; name: string | null; phone: string | null; whatsapp_phone: string | null; whatsapp_consent: boolean };
type Branch = { id: string; name: string };
type Ledger = { student_id: string; student_name: string; class: string; board: string | null; batch: string | null; branch_id: string | null; academic_year: string | null; fee_account_id: string | null; total_fee: number; scholarship: number; discount: number; net_fee: number; paid: number; pending: number; next_instalment_due_date: string | null; next_instalment_amount: number; enrollment_id?: string | null; course_name?: string | null };
type FeeStructure = { id: string; class: string; board: string; course_name: string; fee_amount: number; academic_year: string };
type Payment = { amount: number; payment_date: string; fee_account_id: string };
type Expense = { amount: number; expense_date: string; category: string; batch: string | null; total_amount: number | null; cash_paid?: boolean; expense_type?: string; vendor_payee?: string | null; description?: string | null; payment_mode?: string | null; reference_number?: string | null };
type OtherIncome = { amount: number; income_date: string; category: string; batch: string | null; source?: string | null; description?: string | null; payment_mode?: string | null; reference_number?: string | null };
type Instalment = { id: string; fee_account_id: string; due_date: string; amount: number; paid_amount: number; status: string };
type FixedAssetReport = { id:string; acquisition_date:string; purchase_cost:number; amount_paid:number; accumulated_depreciation:number; residual_value:number; payment_status:string; payment_mode?:string|null; cash_bank?:string|null };
type LiabilityReport = { id:string; start_date:string; outstanding_amount:number; status:string };
type LiabilityMovementReport = { liability_id:string; transaction_date:string; transaction_type:string; amount:number; payment_mode?:string|null; cash_bank?:string|null };
type Opening = { id: string; cash_balance: number; bank_balance: number; other_current_assets: number; fixed_assets: number; current_liabilities: number; long_term_liabilities: number; capital: number; as_of_date: string };

const today = () => new Date().toISOString().slice(0, 10);
const dateAfterMonths = (months: number) => { const now = new Date(); const day = now.getDate(); const d = new Date(now.getFullYear(), now.getMonth() + months, 1); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(Math.min(day, last)).padStart(2, "0")}`; };
const monthKey = (date: string) => (date || "").slice(0, 7);
const fmt = (value: unknown) => "₹" + Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
const monthLabel = (key: string) => key ? new Date(key + "-01T00:00:00").toLocaleDateString("en-IN", { month: "short", year: "numeric" }) : "—";

export function FinanceLedgerWorkspace({ mode = "admin" }: { mode?: "owner" | "admin" }) {
  const isOwner = mode === "owner";
  const { toast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [parentContacts, setParentContacts] = useState<ParentContact[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [feeAccountBatches, setFeeAccountBatches] = useState<{ id: string; student_id: string; batch_snapshot: string | null }[]>([]);
  const [editingStudentId, setEditingStudentId] = useState<string | null>(null);
  const [studentDraft, setStudentDraft] = useState({ class_name: "", board: "", batch: "", branch_id: "", total_fee: "", scholarship: "0", discount: "0", next_due_date: "", fee_structure_id: "", course_name: "", subjects: [] as string[] });
  const [subjectOptions, setSubjectOptions] = useState(["Mathematics","Science","English","Social Science","Physics","Chemistry","Biology","Computer Science","Information Technology","Hindi","Marathi","Sanskrit","Economics","Accountancy","Business Studies"]);
  const [ledger, setLedger] = useState<Ledger[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [income, setIncome] = useState<OtherIncome[]>([]);
  const [instalments, setInstalments] = useState<Instalment[]>([]);
  const [opening, setOpening] = useState<Opening | null>(null);
  const [fixedAssets, setFixedAssets] = useState<FixedAssetReport[]>([]);
  const [liabilityBook, setLiabilityBook] = useState<LiabilityReport[]>([]);
  const [liabilityMovements, setLiabilityMovements] = useState<LiabilityMovementReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [batchFilter, setBatchFilter] = useState("All");
  const [monthFilter, setMonthFilter] = useState(monthKey(today()));
  const [plan, setPlan] = useState({ student_id: "", fee_structure_id: "", count: "none", first_due_date: dateAfterMonths(2), interval: "1" });
  const [expenseForm, setExpenseForm] = useState({ expense_date: today(), category: "Teacher Salary", expense_type: "Operating", cash_paid: "true", fixed_variable: "Fixed", amount: "", vendor_payee: "", description: "", payment_mode: "Bank", cash_bank: "Bank", batch: "", branch_id: "", reference_number: "" });
  const [incomeForm, setIncomeForm] = useState({ income_date: today(), source: "", category: "Other Income", amount: "", description: "", payment_mode: "Bank", cash_bank: "Bank", batch: "", reference_number: "" });
  const [openingForm, setOpeningForm] = useState({ as_of_date: today(), cash_balance: "0", bank_balance: "0", other_current_assets: "0", fixed_assets: "0", current_liabilities: "0", long_term_liabilities: "0", capital: "0", notes: "Opening balances entered from verified records" });

  const load = useCallback(async () => {
    setLoading(true);
    const [s, l, fs, p, e, i, ins, ob, assetRows, liabilityRows, liabilityTxnRows, branchRows, feeAccountRows] = await Promise.all([
      supabase.from("students").select("id,name,email,class,board,batch,branch_id,academic_year,parent_id,parent_name,phone").eq("status", "active").order("name"),
      (supabase as any).from("finance_student_ledger").select("*").order("student_name"),
      supabase.from("fee_structures").select("id,class,board,course_name,fee_amount,academic_year").eq("is_active", true).order("class"),
      supabase.from("fee_payments").select("id,amount,payment_date,fee_account_id").order("payment_date").order("id"),
      isOwner ? (supabase as any).from("finance_expenses").select("id,amount,total_amount,expense_date,category,batch,vendor_payee,description,payment_mode,reference_number,cash_paid,expense_type").order("expense_date").order("id") : Promise.resolve({data:[],error:null}),
      isOwner ? (supabase as any).from("finance_other_income").select("id,amount,income_date,category,batch,source,description,payment_mode,reference_number").order("income_date").order("id") : Promise.resolve({data:[],error:null}),
      supabase.from("fee_installments").select("id,fee_account_id,due_date,amount,paid_amount,status").order("due_date").order("id"),
      isOwner ? supabase.from("finance_opening_balances").select("id,as_of_date,cash_balance,bank_balance,other_current_assets,fixed_assets,current_liabilities,long_term_liabilities,capital").order("as_of_date", { ascending: false }).limit(1).maybeSingle() : Promise.resolve({data:null,error:null}),
      isOwner ? (supabase as any).from("finance_fixed_assets").select("id,acquisition_date,purchase_cost,amount_paid,accumulated_depreciation,residual_value,payment_status,payment_mode,cash_bank").order("acquisition_date") : Promise.resolve({data:[],error:null}),
      isOwner ? (supabase as any).from("finance_liabilities").select("id,start_date,outstanding_amount,status").order("start_date") : Promise.resolve({data:[],error:null}),
      isOwner ? (supabase as any).from("finance_liability_transactions").select("liability_id,transaction_date,transaction_type,amount,payment_mode,cash_bank").order("transaction_date") : Promise.resolve({data:[],error:null}),
      supabase.from("branches").select("id,name").eq("active", true).order("name"),
      supabase.from("fee_accounts").select("id,student_id,batch_snapshot"),
    ]);
    const parentIds = [...new Set(((s.data as Student[] | null) || []).map(row => row.parent_id).filter((id): id is string => !!id))];
    const parentResult = parentIds.length ? await supabase.from("parents").select("id,name,phone,whatsapp_phone,whatsapp_consent").in("id", parentIds) : { data: [], error: null };
    const loadAllPages = async (table: string, columns: string, dateColumn: string, initial: any) => {
      const rows: any[] = [...((initial.data as any[]) || [])];
      if (!initial.error && rows.length === 1000) {
        let offset = 1000;
        while (true) {
          const page = await (supabase as any).from(table).select(columns).order(dateColumn, { ascending: true }).order("id", { ascending: true }).range(offset, offset + 999);
          if (page.error) { console.error("Finance pagination error", table, page.error); break; }
          rows.push(...(page.data || []));
          if (!page.data || page.data.length < 1000) break;
          offset += 1000;
        }
      }
      return rows;
    };
    const [allPayments, allExpenses, allIncome, allInstalments] = await Promise.all([
      loadAllPages("fee_payments", "id,amount,payment_date,fee_account_id", "payment_date", p),
      loadAllPages("finance_expenses", "id,amount,total_amount,expense_date,category,batch,vendor_payee,description,payment_mode,reference_number,cash_paid,expense_type", "expense_date", e),
      loadAllPages("finance_other_income", "id,amount,income_date,category,batch,source,description,payment_mode,reference_number", "income_date", i),
      loadAllPages("fee_installments", "id,fee_account_id,due_date,amount,paid_amount,status", "due_date", ins),
    ]);
    const errs = [s.error,l.error,fs.error,p.error,ins.error,branchRows.error,feeAccountRows.error,parentResult.error,...(isOwner ? [e.error,i.error,ob.error,assetRows.error,liabilityRows.error,liabilityTxnRows.error] : [])].filter(Boolean);
    if (errs.length) {
      console.error("Finance workspace load errors", errs);
      toast({ title: "Some finance data could not load", description: "Check the finance permissions and refresh.", variant: "destructive" });
    }
    setStudents((s.data as Student[]) || []);
    setParentContacts((parentResult.data as ParentContact[]) || []);
    setBranches((branchRows.data as Branch[]) || []);
    setFeeAccountBatches((feeAccountRows.data as { id: string; student_id: string; batch_snapshot: string | null }[]) || []);
    setLedger((l.data as Ledger[]) || []);
    setStructures((fs.data as FeeStructure[]) || []);
    setPayments((allPayments as Payment[]) || []);
    setExpenses((allExpenses as Expense[]) || []);
    setIncome((allIncome as OtherIncome[]) || []);
    setInstalments((allInstalments as Instalment[]) || []);
    setFixedAssets((assetRows.data as FixedAssetReport[]) || []);
    setLiabilityBook((liabilityRows.data as LiabilityReport[]) || []);
    setLiabilityMovements((liabilityTxnRows.data as LiabilityMovementReport[]) || []);
    if (ob.data) {
      const row = ob.data as Opening;
      setOpening(row);
      setOpeningForm(f => ({ ...f, as_of_date: row.as_of_date, cash_balance: String(row.cash_balance), bank_balance: String(row.bank_balance), other_current_assets: String(row.other_current_assets), fixed_assets: String(row.fixed_assets), current_liabilities: String(row.current_liabilities), long_term_liabilities: String(row.long_term_liabilities), capital: String(row.capital) }));
    }
    setLoading(false);
  }, [toast, isOwner]);

  useEffect(() => { void load(); }, [load]);

  const batches = useMemo(() => ["All", ...Array.from(new Set([...students.map(s => s.batch), ...feeAccountBatches.map(a => a.batch_snapshot), ...expenses.map(e => e.batch), ...income.map(i => i.batch)].filter((v): v is string => !!v))).sort()], [students, feeAccountBatches, expenses, income]);
  const ledgerFiltered = ledger.filter(r => {
    const text = [r.student_name,r.student_id,r.class,r.board,r.batch].join(" ").toLowerCase();
    return (!search || text.includes(search.toLowerCase())) && (batchFilter === "All" || r.batch === batchFilter);
  });
  const accountStudent = useMemo(() => new Map(ledger.filter(r => r.fee_account_id).map(r => [r.fee_account_id as string, r])), [ledger]);
  const accountBatch = useMemo(() => new Map(feeAccountBatches.map(a => [a.id, a.batch_snapshot || students.find(s => s.id === a.student_id)?.batch || null])), [feeAccountBatches]);
  const selectedStudent = students.find(s => s.id === plan.student_id);
  const matchingStructures = structures.filter(fs => selectedStudent && fs.class === selectedStudent.class && (fs.board === "Any" || fs.board === selectedStudent.board) && fs.academic_year === (selectedStudent.academic_year || "2026-27"));

  const months = useMemo(() => {
    const keys = new Set<string>();
    payments.forEach(p => keys.add(monthKey(p.payment_date)));
    expenses.forEach(e => keys.add(monthKey(e.expense_date)));
    income.forEach(i => keys.add(monthKey(i.income_date)));
    instalments.filter(i => i.paid_amount < i.amount).forEach(i => keys.add(monthKey(i.due_date)));
    return [...keys].filter(Boolean).sort();
  }, [payments, expenses, income, instalments]);

  const filteredPayments = payments.filter(p => monthKey(p.payment_date) === monthFilter && (batchFilter === "All" || accountBatch.get(p.fee_account_id) === batchFilter));
  const filteredExpenses = expenses.filter(e => monthKey(e.expense_date) === monthFilter && (batchFilter === "All" || e.batch === batchFilter));
  const filteredIncome = income.filter(i => monthKey(i.income_date) === monthFilter && (batchFilter === "All" || i.batch === batchFilter));
  const collections = filteredPayments.reduce((a,p) => a + Number(p.amount), 0);
  const otherIncome = filteredIncome.reduce((a,i) => a + Number(i.amount), 0);
  const expenseTotal = filteredExpenses.reduce((a,e) => a + Number(e.total_amount ?? e.amount), 0);
  const netOperating = collections + otherIncome - expenseTotal;

  const monthlyRows = months.map(m => {
    const c = payments.filter(p => monthKey(p.payment_date) === m && (batchFilter === "All" || accountBatch.get(p.fee_account_id) === batchFilter)).reduce((a,p) => a + Number(p.amount), 0);
    const ei = income.filter(i => monthKey(i.income_date) === m && (batchFilter === "All" || i.batch === batchFilter)).reduce((a,p) => a + Number(p.amount), 0);
    const monthExpenses = expenses.filter(e => monthKey(e.expense_date) === m && (batchFilter === "All" || e.batch === batchFilter));
    const ex = monthExpenses.filter(e => e.cash_paid !== false).reduce((a,e) => a + Number(e.total_amount ?? e.amount), 0);
    const nonCash = monthExpenses.filter(e => e.cash_paid === false).reduce((a,e) => a + Number(e.total_amount ?? e.amount), 0);
    const expected = instalments.filter(i => monthKey(i.due_date) === m && (batchFilter === "All" || accountBatch.get(i.fee_account_id) === batchFilter)).reduce((a,i) => a + Math.max(0, Number(i.amount) - Number(i.paid_amount)), 0);
    return { month: m, collections: c, otherIncome: ei, expenses: ex, nonCashExpenses: nonCash, net: c + ei - ex, expected };
  });
  const batchRows = batches.filter(b => b !== "All").map(batch => {
    const batchLedger = ledger.filter(r => r.batch === batch && r.fee_account_id);
    const billed = batchLedger.reduce((a,r) => a + Number(r.net_fee || 0), 0);
    const pending = batchLedger.reduce((a,r) => a + Number(r.pending || 0), 0);
    const c = payments.filter(p => accountBatch.get(p.fee_account_id) === batch).reduce((a,p) => a + Number(p.amount), 0);
    const batchExpenses = expenses.filter(e => e.batch === batch);
    const ex = batchExpenses.reduce((a,e) => a + Number(e.total_amount ?? e.amount), 0);
    const oi = income.filter(i => i.batch === batch).reduce((a,i) => a + Number(i.amount), 0);
    return { batch, billed, collections: c, pending, expenses: ex, income: oi, net: c + oi - ex };
  });
  const totalPending = ledger.reduce((a,r) => a + Number(r.pending || 0), 0);
  const totalPaid = ledger.reduce((a,r) => a + Number(r.paid || 0), 0);
  const totalBilled = ledger.reduce((a,r) => a + Number(r.net_fee || 0), 0);
  const openingDate = opening?.as_of_date || "";
  const feeCollectionsSinceOpening = payments.filter(p => !openingDate || p.payment_date > openingDate).reduce((a,p) => a + Number(p.amount), 0);
  const otherIncomeSinceOpening = income.filter(i => !openingDate || i.income_date > openingDate).reduce((a,i) => a + Number(i.amount), 0);
  const expensesSinceOpening = expenses.filter(e => !openingDate || e.expense_date > openingDate).reduce((a,e) => a + Number(e.total_amount ?? e.amount), 0);
  const allIncome = feeCollectionsSinceOpening + otherIncomeSinceOpening;
  const allExpenses = expensesSinceOpening;
  const assetsAddedSinceOpening = fixedAssets.filter(a => !openingDate || a.acquisition_date > openingDate);
  const assetPurchasesSinceOpening = assetsAddedSinceOpening.filter(a => a.payment_mode !== "Loan" && a.payment_mode !== "Non-cash").reduce((sum,a) => sum + Number(a.amount_paid || 0), 0);
  const unpaidAssetPurchases = assetsAddedSinceOpening.filter(a => a.payment_status !== "financed").reduce((sum,a) => sum + Math.max(0,Number(a.purchase_cost)-Number(a.amount_paid)),0);
  const assetBookValueAdded = assetsAddedSinceOpening.reduce((sum,a) => sum + Math.max(0,Number(a.purchase_cost)-Number(a.accumulated_depreciation)),0);
  const liabilityIdsSinceOpening = new Set(liabilityBook.filter(l => !openingDate || l.start_date > openingDate).map(l=>l.id));
  const liabilityBorrowingsSinceOpening = liabilityMovements.filter(t => (!openingDate || t.transaction_date > openingDate) && t.transaction_type === "borrowed" && t.payment_mode !== "Non-cash").reduce((sum,t)=>sum+Number(t.amount),0);
  const liabilityRepaymentsSinceOpening = liabilityMovements.filter(t => (!openingDate || t.transaction_date > openingDate) && t.transaction_type === "repayment" && t.payment_mode !== "Non-cash").reduce((sum,t)=>sum+Number(t.amount),0);
  const registeredLiabilitiesSinceOpening = liabilityBook.filter(l => l.status !== "settled" && liabilityIdsSinceOpening.has(l.id)).reduce((sum,l)=>sum+Number(l.outstanding_amount),0);
  const openingCash = Number(opening?.cash_balance || 0) + Number(opening?.bank_balance || 0);
  const cashExpensesSinceOpening = expenses.filter(e => (!openingDate || e.expense_date > openingDate) && e.cash_paid !== false).reduce((sum,e)=>sum+Number(e.total_amount ?? e.amount),0);
  const nonCashExpensesSinceOpening = Math.max(0,allExpenses-cashExpensesSinceOpening);
  const cashAtDate = openingCash + allIncome + liabilityBorrowingsSinceOpening - cashExpensesSinceOpening - assetPurchasesSinceOpening - liabilityRepaymentsSinceOpening;
  const assets = cashAtDate + totalPending + Number(opening?.other_current_assets || 0) + Number(opening?.fixed_assets || 0) + assetBookValueAdded;
  const liabilities = Number(opening?.current_liabilities || 0) + Number(opening?.long_term_liabilities || 0) + registeredLiabilitiesSinceOpening + unpaidAssetPurchases;
  const equity = Number(opening?.capital || 0) + allIncome - allExpenses;
  const moneyInput = (value: string) => Number(value || 0);

  const createSchedule = async () => {
    if (!plan.student_id || !plan.count || (plan.count !== "none" && !plan.first_due_date)) {
      toast({ title: "Complete the instalment plan", description: "Choose a student, number of instalments and first due date.", variant: "destructive" }); return;
    }
    setSaving(true);
    const selectedLedgerRow = ledger.find(r => r.student_id === plan.student_id);
    let accountId = selectedLedgerRow?.fee_account_id || null;
    if (!accountId || Number(selectedLedgerRow?.net_fee || 0) <= 0) {
      if (!plan.fee_structure_id) {
        toast({ title: "Fee structure required", description: "Select the correct course fee structure to create this student's fee account.", variant: "destructive" }); setSaving(false); return;
      }
      const applied = await supabase.rpc("apply_student_fee_structure", { p_student_id: plan.student_id, p_fee_structure_id: plan.fee_structure_id, p_reason: "Fee instalment plan created from Finance workspace" });
      if (applied.error) { toast({ title: "Fee setup failed", description: applied.error.message, variant: "destructive" }); setSaving(false); return; }
      const refreshed = await supabase.from("fee_accounts").select("id").eq("student_id", plan.student_id).maybeSingle();
      accountId = refreshed.data?.id || null;
    }
    if (!accountId) { toast({ title: "Fee account missing", description: "Refresh and try again.", variant: "destructive" }); setSaving(false); return; }
    if (plan.count === "none") {
      toast({ title: "Full-payment setup saved", description: "No instalment schedule was created. The student can pay the fee in one or more unscheduled payments." });
      setPlan(f => ({ ...f, fee_structure_id: "" }));
      await load();
    } else {
      const result = await (supabase as any).rpc("create_fee_installment_schedule", { p_fee_account_id: accountId, p_installment_count: Number(plan.count), p_first_due_date: plan.first_due_date, p_interval_months: Number(plan.interval) });
      if (result.error) toast({ title: "Schedule not created", description: result.error.message, variant: "destructive" });
      else { toast({ title: "Instalment plan created", description: `${plan.count} instalments scheduled.` }); setPlan(f => ({ ...f, fee_structure_id: "" })); await load(); }
    }
    setSaving(false);
  };

  const saveExpense = async () => {
    if (!expenseForm.category || Number(expenseForm.amount) <= 0) { toast({ title: "Enter a valid expense amount", variant: "destructive" }); return; }
    setSaving(true);
    const { error } = await supabase.from("finance_expenses").insert({ ...expenseForm, amount: Number(expenseForm.amount), total_amount: Number(expenseForm.amount), tax_amount: 0, cash_paid: expenseForm.cash_paid === "true", vendor_payee: expenseForm.vendor_payee || null, description: expenseForm.description || null, batch: expenseForm.batch || null, branch_id: expenseForm.branch_id || null, reference_number: expenseForm.reference_number || null } as any);
    if (error) toast({ title: "Expense not saved", description: error.message, variant: "destructive" });
    else { toast({ title: "Expense recorded" }); setExpenseForm(f => ({ ...f, amount: "", vendor_payee: "", description: "", reference_number: "" })); await load(); }
    setSaving(false);
  };

  const saveIncome = async () => {
    if (!incomeForm.source.trim() || Number(incomeForm.amount) <= 0) { toast({ title: "Enter income source and amount", variant: "destructive" }); return; }
    setSaving(true);
    const { error } = await supabase.from("finance_other_income").insert({ ...incomeForm, amount: Number(incomeForm.amount), description: incomeForm.description || null, batch: incomeForm.batch || null, reference_number: incomeForm.reference_number || null });
    if (error) toast({ title: "Income not saved", description: error.message, variant: "destructive" });
    else { toast({ title: "Other income recorded" }); setIncomeForm(f => ({ ...f, source: "", amount: "", description: "", reference_number: "" })); await load(); }
    setSaving(false);
  };

  const beginStudentEdit = async (row: Ledger) => {
    setEditingStudentId(row.student_id);
    setStudentDraft({
      class_name: row.class || "", board: row.board || "", batch: row.batch || "",
      branch_id: row.branch_id || "", total_fee: row.fee_account_id ? String(row.total_fee ?? 0) : "",
      scholarship: String(row.scholarship ?? 0), discount: String(row.discount ?? 0),
      next_due_date: row.next_instalment_due_date || "", fee_structure_id: "",
      course_name: row.course_name || "", subjects: [],
    });
    const result = await (supabase as any).from("student_subjects").select("subject,is_enrolled").eq("student_id",row.student_id);
    if (result.error) {
      toast({ title:"Could not load student subjects",description:result.error.message,variant:"destructive" });
      return;
    }
    const all = [...new Set((result.data||[]).map((x:any)=>String(x.subject||"").trim()).filter(Boolean))];
    setSubjectOptions(current=>[...new Set([...current,...all])].sort());
    setStudentDraft(current=>({...current,subjects:[...new Set((result.data||[]).filter((x:any)=>x.is_enrolled!==false).map((x:any)=>String(x.subject||"").trim()).filter(Boolean))]}));
  };

  const saveStudentLedger = async (row: Ledger) => {
    if (!studentDraft.class_name.trim()) {
      toast({ title: "Class is required", variant: "destructive" });
      return;
    }
    const hasAccount = Boolean(row.fee_account_id);
    const total = hasAccount ? Number(studentDraft.total_fee) : null;
    const scholarship = hasAccount ? Number(studentDraft.scholarship || 0) : null;
    const discount = hasAccount ? Number(studentDraft.discount || 0) : null;
    if (hasAccount && (!Number.isFinite(total) || total! < 0 || scholarship! < 0 || discount! < 0 || scholarship! + discount! > total!)) {
      toast({ title: "Check fee values", description: "Total fee must be valid and scholarship plus discount cannot exceed it.", variant: "destructive" });
      return;
    }
    if (!hasAccount && !studentDraft.fee_structure_id && studentDraft.next_due_date) {
      toast({ title: "Apply a fee structure first", description: "A due date cannot be scheduled until this student has a fee account.", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await (supabase as any).rpc("update_student_finance_ledger", {
      p_student_id: row.student_id,
      p_fee_account_id: row.fee_account_id,
      p_class: studentDraft.class_name,
      p_board: studentDraft.board,
      p_batch: studentDraft.batch,
      p_branch_id: studentDraft.branch_id || null,
      p_total_fee: total,
      p_scholarship: scholarship,
      p_discount: discount,
      p_reason: "Edited from Owner Finance Student Ledger",
    });
    if (error) {
      toast({ title: "Student fee details not saved", description: error.message, variant: "destructive" });
      setSaving(false);
      return;
    }
    let accountId = row.fee_account_id;
    if (!hasAccount && studentDraft.fee_structure_id) {
      const applied = await supabase.rpc("apply_student_fee_structure", {
        p_student_id: row.student_id,
        p_fee_structure_id: studentDraft.fee_structure_id,
        p_reason: "Applied from Owner Finance Student Ledger",
      });
      if (applied.error) {
        toast({ title: "Student details saved; fee structure not applied", description: applied.error.message, variant: "destructive" });
        setSaving(false);
        await load();
        return;
      }
      accountId = (applied.data as any)?.fee_account_id || null;
    }
    const profile = students.find(s=>s.id===row.student_id);
    if (!profile) {
      toast({ title:"Student profile not loaded",description:"Refresh the finance workspace and try again.",variant:"destructive" });
      setSaving(false);
      return;
    }
    const courseUpdate = await (supabase as any).rpc("update_student_profile_course_subjects", {
      p_student_id: row.student_id,
      p_name: profile.name,
      p_email: profile.email || null,
      p_phone: profile.phone || "",
      p_class: studentDraft.class_name,
      p_batch: studentDraft.batch || null,
      p_board: studentDraft.board || null,
      p_parent_name: profile.parent_name || null,
      p_total_fee: accountId && row.fee_account_id ? Number(studentDraft.total_fee) : null,
      p_discount: accountId && row.fee_account_id ? Number(studentDraft.discount || 0) : 0,
      p_course_name: studentDraft.course_name || null,
      p_subjects: studentDraft.subjects,
      p_reason: "Updated from Owner Finance Student Ledger",
    });
    if (courseUpdate.error) {
      toast({ title:"Course or subjects not saved",description:courseUpdate.error.message,variant:"destructive" });
      setSaving(false);
      await load();
      return;
    }
    if (studentDraft.next_due_date && accountId && studentDraft.next_due_date !== row.next_instalment_due_date) {
      const due = await (supabase as any).rpc("update_student_next_due_date", {
        p_fee_account_id: accountId,
        p_due_date: studentDraft.next_due_date,
        p_reason: "Updated from Owner Finance Student Ledger",
      });
      if (due.error) {
        toast({ title: "Fee details saved; due date not updated", description: due.error.message, variant: "destructive" });
        setSaving(false);
        await load();
        return;
      }
    }
    toast({ title: "Student ledger updated", description: hasAccount || accountId ? "Changes are saved to the database and the fee ledger has been refreshed." : "Academic details are saved. Fee is still unset until the correct course structure is applied." });
    setEditingStudentId(null);
    setSaving(false);
    await load();
  };

  const saveOpening = async () => {
    setSaving(true);
    const values = { as_of_date: openingForm.as_of_date, cash_balance: moneyInput(openingForm.cash_balance), bank_balance: moneyInput(openingForm.bank_balance), other_current_assets: moneyInput(openingForm.other_current_assets), fixed_assets: moneyInput(openingForm.fixed_assets), current_liabilities: moneyInput(openingForm.current_liabilities), long_term_liabilities: moneyInput(openingForm.long_term_liabilities), capital: moneyInput(openingForm.capital), notes: openingForm.notes };
    const result = opening ? await supabase.from("finance_opening_balances").update(values).eq("id", opening.id) : await supabase.from("finance_opening_balances").insert(values);
    if (result.error) toast({ title: "Opening balances not saved", description: result.error.message, variant: "destructive" });
    else { toast({ title: "Opening balances saved" }); await load(); }
    setSaving(false);
  };

  const field = (label: string, value: string, onChange: (v: string) => void, type = "text") => <div className="space-y-1"><Label>{label}</Label><Input type={type} value={value} onChange={e => onChange(e.target.value)} /></div>;
  const selectField = (label: string, value: string, onChange: (v: string) => void, options: {value:string;label:string}[], placeholder?: string) => <div className="space-y-1"><Label>{label}</Label><NativeSelect value={value} onValueChange={onChange} options={options} placeholder={placeholder} /></div>;

  return <div className="space-y-5">
    <div className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-5 text-white shadow-lg"><div className="pointer-events-none absolute -right-12 -top-20 h-56 w-56 rounded-full bg-cyan-400/10 blur-3xl" /><div className="relative flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.22em] text-cyan-200">Ramanujan Academy · Owner Finance</p><h3 className="mt-1 text-2xl font-bold tracking-tight">Finance Command Centre</h3><p className="mt-1 text-sm text-slate-300">Live fee ledger, collections, receivables and management statements.</p></div><Button variant="secondary" onClick={() => void load()} disabled={loading} className="bg-white text-slate-900 hover:bg-slate-100"><RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh data</Button></div></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[[ "Student fees billed", fmt(totalBilled), IndianRupee, "from-blue-500/10 to-cyan-500/5 border-blue-500/20", "text-blue-600 bg-blue-500/10" ],["Fees collected",fmt(totalPaid),TrendingUp,"from-emerald-500/10 to-teal-500/5 border-emerald-500/20","text-emerald-600 bg-emerald-500/10"],["Fees pending",fmt(totalPending),CalendarClock,"from-amber-500/10 to-orange-500/5 border-amber-500/20","text-amber-600 bg-amber-500/10"],["Cash net movement",fmt(allIncome-allExpenses),Wallet,"from-violet-500/10 to-fuchsia-500/5 border-violet-500/20","text-violet-600 bg-violet-500/10"]].map(([label,value,Icon,cardTone,iconTone]: any) => <Card key={label} className={`overflow-hidden rounded-xl border bg-gradient-to-br ${cardTone} shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md`}><CardContent className="p-4"><div className="flex items-center justify-between"><p className="text-xs font-semibold tracking-wide text-muted-foreground">{label}</p><span className={`rounded-xl p-2 ${iconTone}`}><Icon className="h-5 w-5" /></span></div><p className="mt-3 text-2xl font-bold tracking-tight tabular-nums">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">Updated from saved finance records</p></CardContent></Card>)}
    </div>
    {ledger.some(r => !r.fee_account_id || Number(r.net_fee || 0) <= 0) && <div className="rounded-md border border-amber-500/40 bg-amber-500/5 p-3 text-sm"><b>Fee setup required:</b> {ledger.filter(r => r.fee_account_id && Number(r.net_fee || 0) > 0).length} of {ledger.length} active students have a positive fee account. Select the correct class, board and course fee structure in Instalment Plans for students marked “Fee not set” before relying on pending-fee or forecast totals.</div>}
    <div className="grid gap-3 md:grid-cols-2"><div className="space-y-1"><Label>Batch filter</Label><NativeSelect value={batchFilter} onValueChange={setBatchFilter} options={batches.map(b => ({value:b,label:b === "All" ? "All batches" : b}))} /></div><div className="space-y-1"><Label>Month for monthly statements</Label><NativeSelect value={monthFilter} onValueChange={setMonthFilter} options={[...new Set([monthKey(today()),...months])].sort().map(m => ({value:m,label:monthLabel(m)}))} /></div></div>
    <Tabs defaultValue="students">
      <TabsList className="flex h-auto flex-wrap"><TabsTrigger value="academic-years">Academic Year Fees</TabsTrigger><TabsTrigger value="students">Student Ledger</TabsTrigger><TabsTrigger value="instalments">Instalment Plans</TabsTrigger>{isOwner && <><TabsTrigger value="expenses">Expenses</TabsTrigger><TabsTrigger value="income">Other Income</TabsTrigger><TabsTrigger value="reports">Reports</TabsTrigger><TabsTrigger value="balance">Balance Sheet</TabsTrigger><TabsTrigger value="ownerbooks">Assets, Liabilities & Import</TabsTrigger></>}</TabsList>
      <TabsContent value="academic-years"><AcademicYearFeeManagement /></TabsContent>
      <TabsContent value="students" className="space-y-3"><Card><CardHeader><CardTitle>Every student's fee position</CardTitle><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search student, class, board or batch" value={search} onChange={e=>setSearch(e.target.value)} /></div></CardHeader><CardContent><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Student</th><th className="p-2">Batch</th><th className="p-2">Net fee</th><th className="p-2">Paid</th><th className="p-2">Pending</th><th className="p-2">Next due</th><th className="p-2">Due amount</th><th className="p-2">Status / Reminder</th><th className="p-2">Action</th></tr></thead><tbody>{ledgerFiltered.map(r=>{ const parent = parentContacts.find(p => p.id === students.find(s => s.id === r.student_id)?.parent_id); const rawPhone = parent?.whatsapp_phone || parent?.phone || students.find(s => s.id === r.student_id)?.phone || ""; const digits = rawPhone.replace(/\D/g, ""); const waPhone = digits.length === 10 ? "91" + digits : digits; const waPhoneValid = digits.length === 10 || (digits.length === 12 && digits.startsWith("91")); const overdue = Boolean(r.next_instalment_due_date && r.next_instalment_due_date < today() && Number(r.next_instalment_amount) > 0 && Number(r.pending) > 0); const reminder = encodeURIComponent("Dear Parent, this is a reminder from Ramanujan Academy that the fee instalment of " + fmt(r.next_instalment_amount) + " for " + r.student_name + " was due on " + (r.next_instalment_due_date || "") + ". Kindly contact the academy if payment has already been made. Thank you."); return <tr key={r.student_id} className="border-b"><td className="p-2 font-medium">{r.student_name}<div className="text-xs text-muted-foreground">Class {r.class} {r.board || ""}</div></td><td className="p-2">{r.batch || "Unassigned"}</td><td className="p-2">{r.fee_account_id ? fmt(r.net_fee) : "Fee not set"}</td><td className="p-2">{r.fee_account_id ? fmt(r.paid) : "—"}</td><td className="p-2 font-semibold">{r.fee_account_id ? fmt(r.pending) : "—"}</td><td className="p-2 whitespace-nowrap">{r.next_instalment_due_date || "Not scheduled"}</td><td className="p-2">{r.next_instalment_due_date ? fmt(r.next_instalment_amount) : "—"}</td><td className="p-2">{overdue ? <div className="space-y-1"><span className="text-xs font-semibold text-destructive">Overdue</span><div className="flex flex-wrap gap-1">{parent?.whatsapp_consent && waPhoneValid && <a className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs" href={"https://wa.me/" + waPhone + "?text=" + reminder} target="_blank" rel="noreferrer"><MessageCircle className="h-3 w-3" />WhatsApp</a>}{digits.length >= 10 && <a className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs" href={"sms:" + digits + "?body=" + reminder}><MessageSquare className="h-3 w-3" />SMS</a>}</div>{!parent?.whatsapp_consent && <span className="text-xs text-muted-foreground">WhatsApp needs parent consent</span>}</div> : <span className="text-xs text-muted-foreground">{r.fee_account_id ? "No overdue instalment" : "Fee not set"}</span>}</td><td className="p-2"><Button size="sm" variant="outline" onClick={()=>beginStudentEdit(r)} type="button"><Pencil className="mr-1 h-3 w-3" />{r.fee_account_id ? "Edit" : "Set fee"}</Button></td></tr>;})}</tbody></table></div><p className="mt-3 text-xs text-muted-foreground">Fee totals, student class/board, batch and next due date are saved to Supabase with an audit trail. Students without a fee account remain marked “Fee not set” until the correct course structure is selected.</p></CardContent></Card><Dialog open={!!editingStudentId} onOpenChange={open=>{if(!open && !saving) setEditingStudentId(null);}}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {editingStudentId && (()=>{ const row = ledger.find(x=>x.student_id===editingStudentId); if(!row) return null; const year = row.academic_year || students.find(x=>x.id===row.student_id)?.academic_year || "2026-27"; const options = structures.filter(fs=>fs.class.trim().toLowerCase()===studentDraft.class_name.trim().toLowerCase() && (fs.board.trim().toLowerCase()==="any" || fs.board.trim().toLowerCase()===studentDraft.board.trim().toLowerCase()) && fs.academic_year.trim()===year.trim()); return <>
            <DialogHeader><DialogTitle>Edit student ledger · {row.student_name}</DialogTitle><DialogDescription>Academic year {year}. Changes are saved to the student, enrolment and fee account records.</DialogDescription></DialogHeader>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {field("Class / Standard",studentDraft.class_name,v=>setStudentDraft(f=>({...f,class_name:v})))}
              {field("Board",studentDraft.board,v=>setStudentDraft(f=>({...f,board:v})))}
              {field("Batch",studentDraft.batch,v=>setStudentDraft(f=>({...f,batch:v})))}
              {selectField("Branch",studentDraft.branch_id,v=>setStudentDraft(f=>({...f,branch_id:v})),branches.map(b=>({value:b.id,label:b.name})),"Select branch")}
              {row.fee_account_id ? <>{field("Total fee (₹)",studentDraft.total_fee,v=>setStudentDraft(f=>({...f,total_fee:v})),"number")}{field("Scholarship (₹)",studentDraft.scholarship,v=>setStudentDraft(f=>({...f,scholarship:v})),"number")}{field("Discount (₹)",studentDraft.discount,v=>setStudentDraft(f=>({...f,discount:v})),"number")}</> : <div className="space-y-1 sm:col-span-2"><Label>Fee structure (required to set fee)</Label><NativeSelect value={studentDraft.fee_structure_id} onValueChange={v=>setStudentDraft(f=>({...f,fee_structure_id:v}))} options={options.map(fs=>({value:fs.id,label:fs.course_name+" — "+fmt(fs.fee_amount)}))} placeholder="Select matching course fee structure" /><p className="text-xs text-muted-foreground">{options.length ? "Only active structures matching class, board and academic year are shown." : "No matching active fee structure. Check the student's class, board, academic year and fee setup."}</p></div>}
              <div className="space-y-1 sm:col-span-2"><Label>Course</Label><NativeSelect value={studentDraft.course_name} onValueChange={v=>setStudentDraft(f=>({...f,course_name:v}))} options={[...new Set([...structures.map(fs=>fs.course_name),studentDraft.course_name].filter(Boolean))].sort().map(v=>({value:v,label:v}))} placeholder="Select course" /></div>
              <div className="space-y-2 sm:col-span-2 xl:col-span-3"><Label>Subjects enrolled</Label><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{subjectOptions.map(subject=><label key={subject} className="flex items-center gap-2 rounded-lg border bg-background p-2 text-sm"><input type="checkbox" className="h-4 w-4 accent-primary" checked={studentDraft.subjects.includes(subject)} onChange={e=>setStudentDraft(f=>({...f,subjects:e.target.checked?[...f.subjects,subject]:f.subjects.filter(s=>s!==subject)}))}/><span>{subject}</span></label>)}</div></div>
              {field("Next instalment due date",studentDraft.next_due_date,v=>setStudentDraft(f=>({...f,next_due_date:v})),"date")}
              <div className="sm:col-span-2 xl:col-span-3 flex flex-wrap gap-2 pt-2">
                <Button type="button" onClick={()=>void saveStudentLedger(row)} disabled={saving}><Save className="mr-2 h-4 w-4" />{saving?"Saving…":"Save changes"}</Button>
                <Button type="button" variant="outline" onClick={()=>setEditingStudentId(null)} disabled={saving}><X className="mr-2 h-4 w-4" />Cancel</Button>
              </div>
            </div>
          </>;})()}
        </DialogContent>
      </Dialog></TabsContent>
      <TabsContent value="instalments" className="space-y-3"><Card><CardHeader><CardTitle>Set up a student's fee payment plan</CardTitle><p className="text-sm text-muted-foreground">Instalments are optional. Choose full payment with no schedule, or create 2, 3 or 4 instalments. The default first due date is two months from today and can be changed before saving.</p></CardHeader><CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {selectField("Student",plan.student_id,v=>setPlan(f=>({...f,student_id:v,fee_structure_id:""})),students.map(s=>({value:s.id,label:`${s.name} — Class ${s.class} — ${s.batch || "No batch"}`} )),"Select student")}
        {(!ledger.find(r=>r.student_id===plan.student_id)?.fee_account_id || Number(ledger.find(r=>r.student_id===plan.student_id)?.net_fee || 0) <= 0) && selectField("Course fee structure",plan.fee_structure_id,v=>setPlan(f=>({...f,fee_structure_id:v})),matchingStructures.map(f=>({value:f.id,label:`${f.course_name} — ${fmt(f.fee_amount)}`})),"Select fee structure")}
        {selectField("Payment plan",plan.count,v=>setPlan(f=>({...f,count:v})),[{value:"none",label:"No instalment — full payment"},{value:"2",label:"2 instalments"},{value:"3",label:"3 instalments"},{value:"4",label:"4 instalments"}])}
        {plan.count !== "none" && field("First instalment due date",plan.first_due_date,v=>setPlan(f=>({...f,first_due_date:v})),"date")}
        {plan.count !== "none" && selectField("Interval between instalments",plan.interval,v=>setPlan(f=>({...f,interval:v})),[{value:"1",label:"Every month"},{value:"2",label:"Every 2 months"},{value:"3",label:"Every 3 months"}])}
        <div className="flex items-end"><Button className="w-full" onClick={()=>void createSchedule()} disabled={saving}><CalendarClock className="mr-2 h-4 w-4"/>{saving?"Saving…":plan.count === "none" ? "Save full-payment setup" : "Create instalment schedule"}</Button></div>
      </CardContent></Card><Card><CardHeader><CardTitle>Upcoming and overdue instalments</CardTitle></CardHeader><CardContent><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Due date</th><th className="p-2">Student</th><th className="p-2">Batch</th><th className="p-2">Instalment</th><th className="p-2">Paid</th><th className="p-2">Pending</th><th className="p-2">Status</th></tr></thead><tbody>{instalments.filter(i=>i.paid_amount<i.amount).sort((a,b)=>a.due_date.localeCompare(b.due_date)).map(i=>{const s=accountStudent.get(i.fee_account_id);return <tr key={i.id} className="border-b"><td className="p-2 whitespace-nowrap">{i.due_date}</td><td className="p-2">{s?.student_name || "Student"}</td><td className="p-2">{s?.batch || "—"}</td><td className="p-2">{fmt(i.amount)}</td><td className="p-2">{fmt(i.paid_amount)}</td><td className="p-2 font-semibold">{fmt(Number(i.amount)-Number(i.paid_amount))}</td><td className="p-2">{i.due_date<today()?"Overdue":i.status==="partial"?"Part paid":"Due"}</td></tr>})}</tbody></table></div></CardContent></Card></TabsContent>
      {isOwner && <TabsContent value="expenses"><Card><CardHeader><CardTitle>Record every expense</CardTitle></CardHeader><CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {field("Expense date",expenseForm.expense_date,v=>setExpenseForm(f=>({...f,expense_date:v})),"date")}
        {selectField("Category",expenseForm.category,v=>setExpenseForm(f=>({...f,category:v})),["Teacher Salary","Admin Salary","Rent","Electricity","Internet & Phone","Stationery","Tea / Coffee","Event Expenses","Marketing","Software","Teaching Material","Travel","Repairs & Maintenance","Bank Charges","Taxes","Interest Expense","Insurance","Cleaning","Other Operating Expense"].map(v=>({value:v,label:v})))}
        {selectField("Expense type",expenseForm.expense_type,v=>setExpenseForm(f=>({...f,expense_type:v})),["Operating","Depreciation","Accrual","Other"].map(v=>({value:v,label:v})))}
        {selectField("Cash impact",expenseForm.cash_paid,v=>setExpenseForm(f=>({...f,cash_paid:v})),[{value:"true",label:"Paid from cash / bank"},{value:"false",label:"Non-cash / accrued expense"}])}
        {selectField("Fixed / variable cost",expenseForm.fixed_variable,v=>setExpenseForm(f=>({...f,fixed_variable:v})),["Fixed","Variable"].map(v=>({value:v,label:v})))}
        {field("Amount (₹)",expenseForm.amount,v=>setExpenseForm(f=>({...f,amount:v})),"number")}
        {field("Vendor / Payee",expenseForm.vendor_payee,v=>setExpenseForm(f=>({...f,vendor_payee:v})))}
        {field("Description",expenseForm.description,v=>setExpenseForm(f=>({...f,description:v})))}
        {field("Batch (optional)",expenseForm.batch,v=>setExpenseForm(f=>({...f,batch:v})))}
        {selectField("Payment mode",expenseForm.payment_mode,v=>setExpenseForm(f=>({...f,payment_mode:v})),["Cash","UPI","Bank Transfer","Card","Cheque"].map(v=>({value:v,label:v})))}
        {selectField("Cash / Bank",expenseForm.cash_bank,v=>setExpenseForm(f=>({...f,cash_bank:v})),["Cash","Bank"].map(v=>({value:v,label:v})))}
        {field("Reference number",expenseForm.reference_number,v=>setExpenseForm(f=>({...f,reference_number:v})))}
        <div className="flex items-end"><Button className="w-full" onClick={()=>void saveExpense()} disabled={saving}><Plus className="mr-2 h-4 w-4"/>Record expense</Button></div>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Expense history</CardTitle></CardHeader><CardContent><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Date</th><th className="p-2">Category</th><th className="p-2">Payee / description</th><th className="p-2">Batch</th><th className="p-2">Mode</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>{[...expenses].sort((a,b)=>b.expense_date.localeCompare(a.expense_date)).map((e,idx)=><tr key={e.expense_date+"-"+idx} className="border-b"><td className="p-2 whitespace-nowrap">{e.expense_date}</td><td className="p-2">{e.category}</td><td className="p-2">{e.vendor_payee || e.description || "—"}{e.vendor_payee && e.description ? <div className="text-xs text-muted-foreground">{e.description}</div> : null}</td><td className="p-2">{e.batch || "Academy-wide"}</td><td className="p-2">{e.payment_mode || "—"}</td><td className="p-2 text-right">{fmt(e.total_amount ?? e.amount)}</td></tr>)}</tbody></table></div></CardContent></Card></TabsContent>
      }{isOwner && <TabsContent value="income"><Card><CardHeader><CardTitle>Record other income</CardTitle><p className="text-sm text-muted-foreground">For admission fees outside the fee ledger, interest, event income, material sales, sponsorships and other receipts.</p></CardHeader><CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {field("Income date",incomeForm.income_date,v=>setIncomeForm(f=>({...f,income_date:v})),"date")}
        {field("Received from / source",incomeForm.source,v=>setIncomeForm(f=>({...f,source:v})))}
        {selectField("Category",incomeForm.category,v=>setIncomeForm(f=>({...f,category:v})),["Other Income","Event Income","Study Material Sales","Interest Income","Sponsorship","Admission / Registration","Miscellaneous"].map(v=>({value:v,label:v})))}
        {field("Amount (₹)",incomeForm.amount,v=>setIncomeForm(f=>({...f,amount:v})),"number")}
        {field("Description",incomeForm.description,v=>setIncomeForm(f=>({...f,description:v})))}
        {field("Batch (optional)",incomeForm.batch,v=>setIncomeForm(f=>({...f,batch:v})))}
        {selectField("Payment mode",incomeForm.payment_mode,v=>setIncomeForm(f=>({...f,payment_mode:v})),["Cash","UPI","Bank Transfer","Card","Cheque"].map(v=>({value:v,label:v})))}
        {selectField("Cash / Bank",incomeForm.cash_bank,v=>setIncomeForm(f=>({...f,cash_bank:v})),["Cash","Bank"].map(v=>({value:v,label:v})))}
        {field("Reference number",incomeForm.reference_number,v=>setIncomeForm(f=>({...f,reference_number:v})))}
        <div className="flex items-end"><Button className="w-full" onClick={()=>void saveIncome()} disabled={saving}><Plus className="mr-2 h-4 w-4"/>Record other income</Button></div>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Other income history</CardTitle></CardHeader><CardContent><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Date</th><th className="p-2">Source</th><th className="p-2">Category</th><th className="p-2">Batch</th><th className="p-2">Mode</th><th className="p-2 text-right">Amount</th></tr></thead><tbody>{[...income].sort((a,b)=>b.income_date.localeCompare(a.income_date)).map((i,idx)=><tr key={i.income_date+"-"+idx} className="border-b"><td className="p-2 whitespace-nowrap">{i.income_date}</td><td className="p-2">{i.source || i.description || "—"}</td><td className="p-2">{i.category}</td><td className="p-2">{i.batch || "Academy-wide"}</td><td className="p-2">{i.payment_mode || "—"}</td><td className="p-2 text-right">{fmt(i.amount)}</td></tr>)}</tbody></table></div></CardContent></Card></TabsContent>
      }{isOwner && <TabsContent value="reports" className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Collections in {monthLabel(monthFilter)}</p><p className="text-xl font-bold">{fmt(collections)}</p></CardContent></Card><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Other income</p><p className="text-xl font-bold">{fmt(otherIncome)}</p></CardContent></Card><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Total expenses in {monthLabel(monthFilter)}</p><p className="text-xl font-bold">{fmt(expenseTotal)}</p></CardContent></Card><Card><CardContent className="p-4"><p className="text-xs text-muted-foreground">Net cash result</p><p className="text-xl font-bold">{fmt(netOperating)}</p></CardContent></Card></div>
        <Card><CardHeader><CardTitle>Month-wise collections, expected fees and expenses</CardTitle></CardHeader><CardContent><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Month</th><th className="p-2">Collected</th><th className="p-2">Other income</th><th className="p-2">Cash expenses</th><th className="p-2">Non-cash expenses</th><th className="p-2">Net cash</th><th className="p-2">Fees expected</th></tr></thead><tbody>{monthlyRows.map(r=><tr key={r.month} className="border-b"><td className="p-2">{monthLabel(r.month)}</td><td className="p-2">{fmt(r.collections)}</td><td className="p-2">{fmt(r.otherIncome)}</td><td className="p-2">{fmt(r.expenses)}</td><td className="p-2">{fmt(r.nonCashExpenses)}</td><td className="p-2 font-semibold">{fmt(r.net)}</td><td className="p-2">{fmt(r.expected)}</td></tr>)}</tbody></table></div></CardContent></Card>
        <Card><CardHeader><CardTitle>Batch-wise financial performance</CardTitle></CardHeader><CardContent><div className="overflow-auto"><table className="w-full text-sm"><thead><tr className="border-b text-left"><th className="p-2">Batch</th><th className="p-2">Net fee billed</th><th className="p-2">Collections</th><th className="p-2">Fees pending</th><th className="p-2">Other income</th><th className="p-2">Expenses tagged to batch</th><th className="p-2">Operating result</th></tr></thead><tbody>{batchRows.map(r=><tr key={r.batch} className="border-b"><td className="p-2">{r.batch}</td><td className="p-2">{fmt(r.billed)}</td><td className="p-2">{fmt(r.collections)}</td><td className="p-2 font-semibold">{fmt(r.pending)}</td><td className="p-2">{fmt(r.income)}</td><td className="p-2">{fmt(r.expenses)}</td><td className="p-2 font-semibold">{fmt(r.net)}</td></tr>)}</tbody></table></div><p className="mt-2 text-xs text-muted-foreground">Net fee and outstanding are from the active student ledger. Collections are recorded payments; operating result is collections plus other income minus all recorded expenses tagged to that batch. Unassigned overheads remain academy-wide and are not silently allocated.</p></CardContent></Card>
        <Card><CardHeader><CardTitle>Profit & loss (recorded management view)</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><div className="flex justify-between"><span>Fee collections received</span><b>{fmt(feeCollectionsSinceOpening)}</b></div><div className="flex justify-between"><span>Other income received</span><b>{fmt(otherIncomeSinceOpening)}</b></div><div className="flex justify-between"><span>Recorded expenses</span><b>{fmt(allExpenses)}</b></div><div className="flex justify-between border-t pt-2 text-base"><span>Net recorded operating result</span><b>{fmt(allIncome-allExpenses)}</b></div><p className="text-xs text-muted-foreground">This management view includes all recorded expenses, including non-cash depreciation/accrual entries. Reconcile accruals, unpaid bills, depreciation and taxes before using it as a statutory statement.</p></CardContent></Card>
        <Card><CardHeader><CardTitle>Cash flow statement (recorded cash basis)</CardTitle></CardHeader><CardContent className="space-y-2 text-sm"><div className="flex justify-between"><span>Opening cash + bank balance</span><b>{fmt(openingCash)}</b></div><div className="flex justify-between"><span>Operating inflows (fees + other income)</span><b>{fmt(allIncome)}</b></div><div className="flex justify-between"><span>Loan / liability borrowings received</span><b>{fmt(liabilityBorrowingsSinceOpening)}</b></div><div className="flex justify-between"><span>Operating expenses paid</span><b>{fmt(cashExpensesSinceOpening)}</b></div><div className="flex justify-between"><span>Non-cash expenses (e.g. depreciation)</span><b>{fmt(nonCashExpensesSinceOpening)}</b></div><div className="flex justify-between"><span>Fixed asset purchases paid</span><b>{fmt(assetPurchasesSinceOpening)}</b></div><div className="flex justify-between"><span>Loan repayments</span><b>{fmt(liabilityRepaymentsSinceOpening)}</b></div><div className="flex justify-between border-t pt-2 text-base"><span>Estimated closing cash + bank</span><b>{fmt(cashAtDate)}</b></div><p className="text-xs text-muted-foreground">Includes recorded fee receipts, other income, cash-paid expenses, asset payments, borrowings and repayments. Reconcile against bank statements and the physical cash balance before relying on closing figures.</p></CardContent></Card>
      </TabsContent>
      }{isOwner && <TabsContent value="balance" className="space-y-3"><Card><CardHeader><CardTitle>Opening balances</CardTitle><p className="text-sm text-muted-foreground">Enter verified balances as of a date. Existing values update the current opening record; do not enter estimated figures as verified amounts.</p></CardHeader><CardContent className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {field("As-of date",openingForm.as_of_date,v=>setOpeningForm(f=>({...f,as_of_date:v})),"date")}
        {field("Opening cash (₹)",openingForm.cash_balance,v=>setOpeningForm(f=>({...f,cash_balance:v})),"number")}
        {field("Opening bank (₹)",openingForm.bank_balance,v=>setOpeningForm(f=>({...f,bank_balance:v})),"number")}
        {field("Other current assets (₹)",openingForm.other_current_assets,v=>setOpeningForm(f=>({...f,other_current_assets:v})),"number")}
        {field("Fixed assets (₹)",openingForm.fixed_assets,v=>setOpeningForm(f=>({...f,fixed_assets:v})),"number")}
        {field("Current liabilities (₹)",openingForm.current_liabilities,v=>setOpeningForm(f=>({...f,current_liabilities:v})),"number")}
        {field("Long-term liabilities / loans (₹)",openingForm.long_term_liabilities,v=>setOpeningForm(f=>({...f,long_term_liabilities:v})),"number")}
        {field("Owner capital (₹)",openingForm.capital,v=>setOpeningForm(f=>({...f,capital:v})),"number")}
        <div className="flex items-end"><Button className="w-full" onClick={()=>void saveOpening()} disabled={saving}><Plus className="mr-2 h-4 w-4"/>Save opening balances</Button></div>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Balance sheet (provisional management view)</CardTitle></CardHeader><CardContent className="grid gap-6 md:grid-cols-2"><div className="space-y-2"><h4 className="font-semibold">Assets</h4><div className="flex justify-between text-sm"><span>Cash + bank (estimated)</span><b>{fmt(cashAtDate)}</b></div><div className="flex justify-between text-sm"><span>Student fees receivable</span><b>{fmt(totalPending)}</b></div><div className="flex justify-between text-sm"><span>Other current assets (opening)</span><b>{fmt(opening?.other_current_assets)}</b></div><div className="flex justify-between text-sm"><span>Fixed assets (opening)</span><b>{fmt(opening?.fixed_assets)}</b></div><div className="flex justify-between text-sm"><span>Fixed assets added since opening</span><b>{fmt(assetBookValueAdded)}</b></div><div className="flex justify-between border-t pt-2"><span>Total assets</span><b>{fmt(assets)}</b></div></div><div className="space-y-2"><h4 className="font-semibold">Liabilities & equity</h4><div className="flex justify-between text-sm"><span>Current liabilities (opening)</span><b>{fmt(opening?.current_liabilities)}</b></div><div className="flex justify-between text-sm"><span>Long-term liabilities (opening)</span><b>{fmt(opening?.long_term_liabilities)}</b></div><div className="flex justify-between text-sm"><span>Registered loans / liabilities</span><b>{fmt(registeredLiabilitiesSinceOpening)}</b></div><div className="flex justify-between text-sm"><span>Asset purchase payable</span><b>{fmt(unpaidAssetPurchases)}</b></div><div className="flex justify-between text-sm"><span>Capital + recorded net result</span><b>{fmt(equity)}</b></div><div className="flex justify-between border-t pt-2"><span>Total liabilities & equity</span><b>{fmt(liabilities+equity)}</b></div><div className="rounded-md border p-3 text-sm"><b>Difference to reconcile: {fmt(assets-liabilities-equity)}</b><p className="mt-1 text-xs text-muted-foreground">A non-zero difference means opening balances, unpaid expenses, loans, assets, owner withdrawals or other transactions are missing. This is not an audited balance sheet.</p></div></div></CardContent></Card></TabsContent>
    }
      {isOwner && <TabsContent value="ownerbooks"><FinanceOwnerBooks /></TabsContent>}
    </Tabs>
  </div>;
}
