import { useState, useEffect, useMemo } from "react";
import { AIOperationsDashboard } from "@/components/admin/AIOperationsDashboard";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { QRCodeSVG } from "qrcode.react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { 
  Users, MapPin,
  FileText, 
  Eye, 
  LogOut, 
  RefreshCw,
  Mail,
  Phone as PhoneIcon,
  Calendar,
  CheckCircle,
  Circle,
  GraduationCap,
  Plus,
  IndianRupee,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
  TrendingUp,
  Bell,
  MessageSquare,
  Send,
  Copy,
  Key,
  FileCheck,
  StickyNote,
  BookOpen,
  UserCheck,
  ClipboardList,
  Image as ImageIcon,
  BarChart3,
  History,
  QrCode,
  Download,
  List,
  CalendarDays,
  UserPlus,
  Video,
  Globe,
  Monitor,
  Wallet,
  Zap,
  WandSparkles
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/logo.jpg";
import { TestAnalyticsChart } from "@/components/TestAnalyticsChart";
import { PerformanceComment, PerformanceBadge, getPerformanceComment } from "@/components/PerformanceComment";
import { AccessCodeQR } from "@/components/AccessCodeQR";
import { ClassLogsCalendar } from "@/components/ClassLogsCalendar";
import { EnquiryManagement } from "@/components/admin/EnquiryManagement";
import { GrowthOS } from "@/components/admin/GrowthOS";
import { AcademicApprovalCenter } from "@/components/admin/AcademicApprovalCenter";
import { AcademicSyllabusManagement } from "@/components/admin/AcademicSyllabusManagement";
import { RAPointsManagement } from "@/components/admin/RAPointsManagement";
import { TeacherSalaryManagement } from "@/components/admin/TeacherSalaryManagement";
import OnlineTestManagement from "@/components/admin/OnlineTestManagement";
import { AdminStaffManagement } from "@/components/admin/AdminStaffManagement";
import { GeofenceSettings } from "@/components/admin/GeofenceSettings";
import { CommunicationCenter } from "@/components/admin/CommunicationCenter";
import { FinanceCommandCentre } from "@/components/admin/FinanceCommandCentre";
import { ClassAdministration } from "@/components/admin/ClassAdministration";
import { GeoAttendance } from "@/components/GeoAttendance";
import StudentAIHistory from "@/components/admin/StudentAIHistory";
import { StudentAttendanceScanner } from "@/components/StudentAttendanceScanner";

interface ContactSubmission {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string | null;
  class_interested: string | null;
  created_at: string;
  is_read: boolean;
}

interface Student {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  class: string;
  batch: string | null;
  board: string | null;
  parent_name: string | null;
  created_at: string;
  access_code: string;
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  target_classes: string[];
  created_at: string;
}

interface StudentConcern {
  id: string;
  student_id: string;
  title: string;
  content: string;
  created_at: string;
  is_resolved: boolean;
  resolved_at: string | null;
}

interface ParentMessage {
  id: string;
  student_id: string;
  message: string;
  is_from_parent: boolean;
  is_read: boolean;
  created_at: string;
}

interface StudentPayment {
  id: string;
  student_id: string;
  amount: number;
  month: string;
  year: number;
  status: string;
  paid_at: string | null;
  created_at: string;
}

interface Teacher {
  id: string;
  name: string;
  email: string | null;
  phone: string;
  access_code: string;
  assigned_classes: string[];
  created_at: string;
}

interface ClassLog {
  id: string;
  teacher_id: string;
  class: string;
  batch: string | null;
  board: string | null;
  content: string;
  log_date: string;
  created_at: string;
}

interface StudentComplaint {
  id: string;
  teacher_id: string;
  student_id: string;
  complaint: string;
  is_sent_to_parent: boolean;
  sent_at: string | null;
  created_at: string;
}

interface VisitStats {
  total: number;
  today: number;
  thisWeek: number;
}

interface Test {
  id: string;
  teacher_id: string | null;
  title: string;
  subject: string;
  class: string;
  batch: string | null;
  board: string | null;
  test_date: string;
  max_marks: number;
  description: string | null;
  is_notified: boolean;
  created_at: string;
}

interface TestResult {
  id: string;
  test_id: string;
  student_id: string;
  marks_obtained: number;
  photo_url: string | null;
  remarks: string | null;
  is_notified: boolean;
  created_at: string;
}

interface Lead {
  id: string;
  name: string;
  phone: string;
  class: string | null;
  batch: string | null;
  board: string | null;
  source: string | null;
  stage: string;
  priority: string | null;
  next_follow_up_at: string | null;
  created_at: string;
  expected_fee: number | null;
}

interface Enquiry {
  id: string;
  name: string;
  class: string;
  batch: string | null;
  board: string;
  date_of_birth: string | null;
  gender: string;
  parent_name: string;
  parent_phone: string;
  parent_email: string | null;
  parent_occupation: string | null;
  previous_school: string | null;
  previous_percentage: number | null;
  strong_subjects: string[] | null;
  weak_subjects: string[] | null;
  academic_notes: string | null;
  source: string | null;
  status: string;
  followup_date: string | null;
  notes: string | null;
  created_at: string;
  promoted_at: string | null;
  promoted_student_id: string | null;
}

const UPI_ID = "jadhavfivestar-3@okicici";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const CLASSES = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const STUDENT_SUBJECT_OPTIONS = ["Mathematics","Science","English","Social Science","Physics","Chemistry","Biology","Computer Science","Information Technology","Hindi","Marathi","Sanskrit","Economics","Accountancy","Business Studies"];

const AdminDashboard = ({ mode = "admin" }: { mode?: "owner" | "admin" }) => {
  const isOwner = mode === "owner";
  const loginPath = isOwner ? "/owner" : "/admin";
  const [myStaff, setMyStaff] = useState<{ id: string; name: string; expected_check_in: string | null; expected_check_out: string | null } | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [submissions, setSubmissions] = useState<ContactSubmission[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<StudentPayment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [studentConcerns, setStudentConcerns] = useState<StudentConcern[]>([]);
  const [isAccessCodeDialogOpen, setIsAccessCodeDialogOpen] = useState(false);
  const [isStudentAIHistoryOpen, setIsStudentAIHistoryOpen] = useState(false);
  const [parentMessages, setParentMessages] = useState<ParentMessage[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classLogs, setClassLogs] = useState<ClassLog[]>([]);
  const [studentComplaints, setStudentComplaints] = useState<StudentComplaint[]>([]);
  const [tests, setTests] = useState<Test[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [visitStats, setVisitStats] = useState<VisitStats>({ total: 0, today: 0, thisWeek: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [isAddStudentOpen, setIsAddStudentOpen] = useState(false);
  const [isEditStudentOpen, setIsEditStudentOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [isQuickFeeOpen, setIsQuickFeeOpen] = useState(false);
  const [isAddAnnouncementOpen, setIsAddAnnouncementOpen] = useState(false);
  const [isAddConcernOpen, setIsAddConcernOpen] = useState(false);
  const [isMessagesOpen, setIsMessagesOpen] = useState(false);
  const [isAddTeacherOpen, setIsAddTeacherOpen] = useState(false);
  const [isEditTeacherOpen, setIsEditTeacherOpen] = useState(false);
  const [isTeacherCodeDialogOpen, setIsTeacherCodeDialogOpen] = useState(false);
  const [isTestDetailsOpen, setIsTestDetailsOpen] = useState(false);
  const [isEditTestOpen, setIsEditTestOpen] = useState(false);
  const [selectedTestForDetails, setSelectedTestForDetails] = useState<Test | null>(null);
  const [selectedTeacher, setSelectedTeacher] = useState<Teacher | null>(null);
  const [newlyAddedTeacher, setNewlyAddedTeacher] = useState<Teacher | null>(null);
  const [newlyAddedStudent, setNewlyAddedStudent] = useState<Student | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("500");
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>("all");
  const [classLogsFilter, setClassLogsFilter] = useState<string>("all");
  const [classLogsTeacherFilter, setClassLogsTeacherFilter] = useState<string>("all");
  const [classLogsViewMode, setClassLogsViewMode] = useState<"list" | "calendar">("list");
  const [studentTypeFilter, setStudentTypeFilter] = useState<"all" | "offline" | "online">("all");
  const [activeTab, setActiveTab] = useState("walk-in-enquiries");

  // Open a dashboard module and bring it into view so the action is visibly confirmed.
  const openDashboardTab = (tab: string) => {
    setActiveTab(tab);
    window.setTimeout(() => {
      document.getElementById("dashboard-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  };
  
  // Zoom links state
  const [zoomLinks, setZoomLinks] = useState<{ id: string; class: string; batch: string | null; board: string | null; subject: string; zoom_url: string; meeting_id: string | null; passcode: string | null; schedule_day: string; schedule_time: string; teacher_name: string | null; is_active: boolean }[]>([]);
  const [isAddZoomLinkOpen, setIsAddZoomLinkOpen] = useState(false);
  const [newZoomLink, setNewZoomLink] = useState({ class: "", batch: "", board: "", subject: "", zoom_url: "", meeting_id: "", passcode: "", schedule_day: "Monday", schedule_time: "", teacher_name: "" });

  // Student attendance state
  const [studentAttendance, setStudentAttendance] = useState<{ id: string; student_id: string; attendance_date: string; status: string; remarks: string | null }[]>([]);
  const [attendanceClassFilter, setAttendanceClassFilter] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split("T")[0]);

  const [newAnnouncement, setNewAnnouncement] = useState({
    title: "",
    content: "",
    target_classes: [] as string[],
  });

  // New concern form state
  const [newConcern, setNewConcern] = useState({
    title: "",
    content: "",
  });

  // Reply message state
  const [replyMessage, setReplyMessage] = useState("");

  // New student form state
  const [newStudent, setNewStudent] = useState({
    name: "",
    email: "",
    phone: "",
    class: "",
    batch: "",
    board: "",
    parent_name: "",
    student_type: "offline",
    agreed_fee: "",
    extra_subject_fee: "0",
    discount: "0",
    installment1_amount: "",
    installment1_due: "",
    installment2_amount: "",
    installment2_due: "",
    installment3_amount: "",
    installment3_due: "",
    installment4_amount: "",
    installment4_due: "",
  });

  // Edit student form state
  const [editStudent, setEditStudent] = useState({
    name: "",
    email: "",
    phone: "",
    class: "",
    batch: "",
    board: "",
    parent_name: "",
    total_fee: "",
    discount: "0",
    course_name: "",
    subjects: [] as string[],
  });
  const [editCourseOptions, setEditCourseOptions] = useState<string[]>([]);
  const [editSubjectOptions, setEditSubjectOptions] = useState<string[]>(STUDENT_SUBJECT_OPTIONS);

  // New teacher form state
  const [newTeacher, setNewTeacher] = useState({
    name: "",
    email: "",
    phone: "",
    assigned_classes: [] as string[],
  });

  // Edit teacher form state
  const [editTeacher, setEditTeacher] = useState({
    name: "",
    email: "",
    phone: "",
    assigned_classes: [] as string[],
  });

  useEffect(() => {
    checkAuth();
    fetchData();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate(loginPath);
      return;
    }

    // Verify role through a SECURITY DEFINER RPC so RLS on user_profiles
    // cannot accidentally lock the owner out of the dashboard.
    const { data: profileRows, error } = await supabase
      .rpc("get_my_access_profile");

    const profile = profileRows?.[0];
    const ownerId = "f7c7515c-ee04-4c47-a461-7d083a0ba517";
    const isVerifiedOwner =
      isOwner &&
      session.user.id === ownerId &&
      session.user.email?.toLowerCase() === "jadhavfivestar@gmail.com";
    const hasAccess =
      isVerifiedOwner ||
      (!error &&
        profile?.active === true &&
        (profile.role === (isOwner ? "owner" : "admin") || (isOwner && profile.role === "owner")));

    if (!hasAccess) {
      await supabase.auth.signOut();
      navigate(loginPath);
      return;
    }
    if (!isOwner) {
      const { data: st } = await supabase
        .from("admin_staff")
        .select("id, name, expected_check_in, expected_check_out")
        .eq("user_id", session.user.id)
        .maybeSingle();
      setMyStaff(st ?? null);
    }
  };

  const fetchData = async () => {
    setIsLoading(true);

    // The original dashboard predates the Growth OS schema. Some of its legacy
    // tables are intentionally no longer present, so one missing table must not
    // prevent the rest of the dashboard (especially students) from loading.
    const load = async <T,>(
      query: PromiseLike<{ data: T | null; error: { message: string } | null }>
    ): Promise<T | null> => {
      const { data, error } = await query;
      if (error) console.warn("Dashboard data source unavailable:", error.message);
      return data ?? null;
    };

    try {
      const [
        submissionsData,
        studentsData,
        paymentsData,
        announcementsData,
        concernsData,
        messagesData,
        teachersData,
        logsData,
        complaintsData,
        testsData,
        testResultsData,
        enquiriesData,
        zoomData,
        leadsData,
      ] = await Promise.all([
        load(supabase.from("contact_submissions").select("*").order("created_at", { ascending: false })),
        load(supabase.from("students").select("*").order("created_at", { ascending: false })),
        load(supabase.from("student_payments").select("*").order("created_at", { ascending: false })),
        load(supabase.from("announcements").select("*").order("created_at", { ascending: false })),
        load(supabase.from("student_concerns").select("*").order("created_at", { ascending: false })),
        load(supabase.from("parent_messages").select("*").order("created_at", { ascending: false })),
        load(supabase.from("teachers").select("*").order("created_at", { ascending: false })),
        load(supabase.from("class_logs").select("*").order("log_date", { ascending: false })),
        load(supabase.from("student_complaints").select("*").order("created_at", { ascending: false })),
        load(supabase.from("tests").select("*").order("test_date", { ascending: false })),
        load(supabase.from("test_results").select("*").order("created_at", { ascending: false })),
        load(supabase.from("enquiries").select("*").order("created_at", { ascending: false })),
        load(supabase.from("zoom_links").select("*").order("created_at", { ascending: false })),
        load(supabase.from("leads").select("id,name,phone,class,batch,board,source,stage,priority,next_follow_up_at,created_at,expected_fee").order("created_at", { ascending: false })),
      ]);

      setSubmissions((submissionsData ?? []) as ContactSubmission[]);
      setStudents((studentsData ?? []) as Student[]);
      setPayments((paymentsData ?? []) as StudentPayment[]);
      setAnnouncements((announcementsData ?? []) as Announcement[]);
      setStudentConcerns((concernsData ?? []) as StudentConcern[]);
      setParentMessages((messagesData ?? []) as ParentMessage[]);
      setTeachers((teachersData ?? []) as Teacher[]);
      setClassLogs((logsData ?? []) as ClassLog[]);
      setStudentComplaints((complaintsData ?? []) as StudentComplaint[]);
      setTests((testsData ?? []) as Test[]);
      setTestResults((testResultsData ?? []) as TestResult[]);
      setEnquiries((enquiriesData ?? []) as Enquiry[]);
      setLeads((leadsData ?? []) as Lead[]);
      if (zoomData) setZoomLinks(zoomData as any);

      const now = new Date();
      const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const startOfWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

        const [totalVisits, todayVisits, weekVisits] = await Promise.all([
        supabase.from("page_visits").select("*", { count: "exact", head: true }),
        supabase.from("page_visits").select("*", { count: "exact", head: true }).gte("visited_at", startOfDay),
        supabase.from("page_visits").select("*", { count: "exact", head: true }).gte("visited_at", startOfWeek),
      ]);

      setVisitStats({
        total: totalCount ?? 0,
        today: todayCount ?? 0,
        thisWeek: weekCount ?? 0,
      });
    } catch (error) {
      console.error("Dashboard fetch error:", error);
      // Keep the dashboard usable even when an optional legacy data source is unavailable.
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStudentAttendance = async (cls: string, date: string) => {
    const studentIds = students.filter(s => s.class === cls).map(s => s.id);
    if (studentIds.length === 0) return;
    const { data } = await supabase
      .from("student_attendance")
      .select("*")
      .in("student_id", studentIds)
      .eq("attendance_date", date);
    if (data) setStudentAttendance(data as any);
  };

  const handleMarkAttendance = async (studentId: string, status: string) => {
    if (!attendanceDate) return;
    try {
      const existing = studentAttendance.find(a => a.student_id === studentId && a.attendance_date === attendanceDate);
      if (existing) {
        await supabase
          .from("student_attendance")
          .update({ status })
          .eq("id", existing.id);
        setStudentAttendance(prev => prev.map(a => a.id === existing.id ? { ...a, status } : a));
      } else {
        const { data } = await supabase
          .from("student_attendance")
          .insert({ student_id: studentId, attendance_date: attendanceDate, status })
          .select()
          .single();
        if (data) setStudentAttendance(prev => [...prev, data as any]);
      }
    } catch {
      toast({ title: "Error marking attendance", variant: "destructive" });
    }
  };

  const handleBulkAttendance = async (status: string) => {
    if (!attendanceClassFilter || !attendanceDate) return;
    const classStudents = students.filter(s => s.class === attendanceClassFilter);
    try {
      for (const s of classStudents) {
        await handleMarkAttendance(s.id, status);
      }
      toast({ title: `All students marked as ${status}` });
    } catch {
      toast({ title: "Error with bulk attendance", variant: "destructive" });
    }
  };

  const markAsRead = async (id: string) => {
    try {
      await supabase
        .from("contact_submissions")
        .update({ is_read: true })
        .eq("id", id);
      
      setSubmissions(submissions.map(s => 
        s.id === id ? { ...s, is_read: true } : s
      ));
    } catch (error) {
      toast({
        title: "Error updating",
        variant: "destructive",
      });
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newStudent.name || !newStudent.phone || !newStudent.class) {
      toast({ title: "Missing fields", description: "Please fill name, phone, and class", variant: "destructive" });
      return;
    }

    const baseFee = Number(newStudent.agreed_fee || 0);
    const extraFee = Number(newStudent.extra_subject_fee || 0);
    const discount = Number(newStudent.discount || 0);
    const grossFee = baseFee + extraFee;
    const netFee = grossFee - discount;
    const plannedInstallments = [1, 2, 3, 4].map(n => ({
      amount: Number((newStudent as any)[`installment${n}_amount`] || 0),
      due_date: (newStudent as any)[`installment${n}_due`] || "",
    })).filter(row => row.amount > 0 || row.due_date);
    if ([baseFee, extraFee, discount].some(v => !Number.isFinite(v) || v < 0) || discount > grossFee) {
      toast({ title: "Check the fee amounts", description: "Fee and discount values must be valid; discount cannot exceed the total fee.", variant: "destructive" });
      return;
    }
    if (plannedInstallments.some(row => row.amount <= 0 || !row.due_date)) {
      toast({ title: "Incomplete instalment", description: "Each entered instalment needs both a positive amount and a due date.", variant: "destructive" });
      return;
    }
    if (plannedInstallments.length && (netFee <= 0 || Math.abs(plannedInstallments.reduce((sum,row)=>sum+row.amount,0)-netFee) > 0.01)) {
      toast({ title: "Instalments do not match net fees", description: `Planned instalments must total ₹${netFee.toLocaleString("en-IN")}.`, variant: "destructive" });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("students")
        .insert({
          name: newStudent.name,
          email: newStudent.email || null,
          phone: newStudent.phone,
          class: newStudent.class,
          batch: newStudent.batch || null,
          board: newStudent.board || null,
          parent_name: newStudent.parent_name || null,
          student_type: newStudent.student_type,
        } as any)
        .select()
        .single();

      if (error) throw error;

      const addedStudent = data as Student;
      if (grossFee > 0) {
        const { data: feeAccount, error: feeError } = await (supabase as any)
          .from("fee_accounts")
          .insert({
            student_id: addedStudent.id,
            total_fee: grossFee,
            scholarship: 0,
            discount,
            net_fee: netFee,
            fee_applied_at: new Date().toISOString(),
          })
          .select("id")
          .single();
        if (feeError) throw new Error(`Student was created, but fee setup failed: ${feeError.message}`);
        if (plannedInstallments.length) {
          const { error: installmentError } = await (supabase as any)
            .from("fee_installments")
            .insert(plannedInstallments.map(row => ({ fee_account_id: feeAccount.id, due_date: row.due_date, amount: row.amount, paid_amount: 0, status: "pending" })));
          if (installmentError) throw new Error(`Student and fee account were created, but instalments failed: ${installmentError.message}`);
        }
      }

      setStudents([addedStudent, ...students]);
      setNewStudent({ name: "", email: "", phone: "", class: "", batch: "", board: "", parent_name: "", student_type: "offline", agreed_fee: "", extra_subject_fee: "0", discount: "0", installment1_amount: "", installment1_due: "", installment2_amount: "", installment2_due: "", installment3_amount: "", installment3_due: "", installment4_amount: "", installment4_due: "" });
      setIsAddStudentOpen(false);
      setNewlyAddedStudent(addedStudent);
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : (error as { message?: string } | null)?.message || "Unable to save the student.";
      console.error("Student creation failed:", error);
      toast({
        title: "Error adding student",
        description: message,
        variant: "destructive",
      });
    }
  };

  const handleAddAnnouncement = async () => {
    if (!newAnnouncement.title || !newAnnouncement.content) {
      toast({
        title: "Missing fields",
        description: "Please fill title and content",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("announcements")
        .insert({
          title: newAnnouncement.title,
          content: newAnnouncement.content,
          target_classes: newAnnouncement.target_classes,
        } as any)
        .select()
        .single();

      if (error) throw error;

      setAnnouncements([data as Announcement, ...announcements]);
      setNewAnnouncement({ title: "", content: "", target_classes: [] });
      setIsAddAnnouncementOpen(false);
      toast({ title: "Announcement created successfully" });
    } catch (error) {
      toast({
        title: "Error creating announcement",
        variant: "destructive",
      });
    }
  };

  const handleDeleteAnnouncement = async (id: string) => {
    try {
      const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setAnnouncements(announcements.filter(a => a.id !== id));
      toast({ title: "Announcement deleted successfully" });
    } catch (error) {
      toast({
        title: "Error deleting announcement",
        variant: "destructive",
      });
    }
  };

  const handleAddConcern = async () => {
    if (!selectedStudent || !newConcern.title || !newConcern.content) {
      toast({
        title: "Missing fields",
        description: "Please fill title and content",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("student_concerns")
        .insert({
          student_id: selectedStudent.id,
          title: newConcern.title,
          content: newConcern.content,
        } as any)
        .select()
        .single();

      if (error) throw error;

      setStudentConcerns([data as StudentConcern, ...studentConcerns]);
      setNewConcern({ title: "", content: "" });
      setIsAddConcernOpen(false);
      setSelectedStudent(null);
      toast({ title: "Note added successfully" });
    } catch (error) {
      toast({
        title: "Error adding note",
        variant: "destructive",
      });
    }
  };

  const handleMarkConcernResolved = async (concernId: string) => {
    try {
      const { error } = await supabase
        .from("student_concerns")
        .update({ is_resolved: true, resolved_at: new Date().toISOString() })
        .eq("id", concernId);

      if (error) throw error;

      setStudentConcerns(studentConcerns.map(c =>
        c.id === concernId ? { ...c, is_resolved: true, resolved_at: new Date().toISOString() } : c
      ));
      toast({ title: "Note marked as resolved" });
    } catch (error) {
      toast({
        title: "Error updating note",
        variant: "destructive",
      });
    }
  };

  const getStudentConcerns = (studentId: string) => {
    return studentConcerns.filter(c => c.student_id === studentId);
  };

  // Teacher management functions
  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newTeacher.name || !newTeacher.phone) {
      toast({
        title: "Missing fields",
        description: "Please fill name and phone",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("teachers")
        .insert({
          name: newTeacher.name,
          email: newTeacher.email || null,
          phone: newTeacher.phone,
          assigned_classes: newTeacher.assigned_classes,
        } as any)
        .select()
        .single();

      if (error) throw error;

      const addedTeacher = data as Teacher;
      setTeachers([addedTeacher, ...teachers]);
      setNewTeacher({ name: "", email: "", phone: "", assigned_classes: [] });
      setIsAddTeacherOpen(false);
      setNewlyAddedTeacher(addedTeacher);
    } catch (error) {
      toast({
        title: "Error adding teacher",
        variant: "destructive",
      });
    }
  };

  const handleEditTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeacher) return;

    if (!editTeacher.name || !editTeacher.phone) {
      toast({
        title: "Missing fields",
        description: "Please fill name and phone",
        variant: "destructive",
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from("teachers")
        .update({
          name: editTeacher.name,
          email: editTeacher.email || null,
          phone: editTeacher.phone,
          assigned_classes: editTeacher.assigned_classes,
        })
        .eq("id", selectedTeacher.id)
        .select()
        .single();

      if (error) throw error;

      const updatedTeacher = data as Teacher;
      setTeachers(teachers.map(t => t.id === updatedTeacher.id ? updatedTeacher : t));
      setIsEditTeacherOpen(false);
      setSelectedTeacher(null);
      toast({ title: "Teacher updated successfully" });
    } catch (error) {
      toast({
        title: "Error updating teacher",
        variant: "destructive",
      });
    }
  };

  const handleDeleteTeacher = async (teacherId: string) => {
    try {
      const { error } = await supabase
        .from("teachers")
        .delete()
        .eq("id", teacherId);

      if (error) throw error;

      setTeachers(teachers.filter(t => t.id !== teacherId));
      toast({ title: "Teacher deleted successfully" });
    } catch (error) {
      toast({
        title: "Error deleting teacher",
        variant: "destructive",
      });
    }
  };

  const handleSendComplaintToParent = async (complaintId: string) => {
    try {
      const complaint = studentComplaints.find(c => c.id === complaintId);
      if (!complaint) return;

      const student = students.find(s => s.id === complaint.student_id);
      const teacher = teachers.find(t => t.id === complaint.teacher_id);
      
      // Add as a concern visible to parent
      await supabase
        .from("student_concerns")
        .insert({
          student_id: complaint.student_id,
          title: `Complaint from ${teacher?.name || "Teacher"}`,
          content: complaint.complaint,
        } as any);

      // Mark complaint as sent
      const { error } = await supabase
        .from("student_complaints")
        .update({ is_sent_to_parent: true, sent_at: new Date().toISOString() })
        .eq("id", complaintId);

      if (error) throw error;

      setStudentComplaints(studentComplaints.map(c =>
        c.id === complaintId ? { ...c, is_sent_to_parent: true, sent_at: new Date().toISOString() } : c
      ));
      
      // Refresh concerns
      fetchData();
      toast({ title: "Complaint sent to parent successfully" });
    } catch (error) {
      toast({
        title: "Error sending complaint",
        variant: "destructive",
      });
    }
  };

  const getTeacherName = (teacherId: string) => {
    const teacher = teachers.find(t => t.id === teacherId);
    return teacher?.name || "Unknown Teacher";
  };

  const handleReplyMessage = async () => {
    if (!selectedStudent || !replyMessage.trim()) return;

    try {
      const { data, error } = await supabase
        .from("parent_messages")
        .insert({
          student_id: selectedStudent.id,
          message: replyMessage.trim(),
          is_from_parent: false,
        } as any)
        .select()
        .single();

      if (error) throw error;

      setParentMessages([data as ParentMessage, ...parentMessages]);
      setReplyMessage("");
      toast({ title: "Reply sent successfully" });
    } catch (error) {
      toast({
        title: "Error sending reply",
        variant: "destructive",
      });
    }
  };

  const getStudentMessages = (studentId: string) => {
    return parentMessages.filter(m => m.student_id === studentId).sort(
      (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
    );
  };

  const getUnreadMessagesCount = () => {
    return parentMessages.filter(m => m.is_from_parent && !m.is_read).length;
  };

  const markMessageAsRead = async (messageId: string) => {
    try {
      await supabase
        .from("parent_messages")
        .update({ is_read: true })
        .eq("id", messageId);
      
      setParentMessages(parentMessages.map(m => 
        m.id === messageId ? { ...m, is_read: true } : m
      ));
    } catch (error) {
      console.error("Error marking message as read", error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard!" });
  };

  const handleRecordPayment = async () => {
    if (!selectedStudent) return;

    const currentDate = new Date();
    const month = MONTHS[currentDate.getMonth()];
    const year = currentDate.getFullYear();

    try {
      const { data, error } = await supabase
        .from("student_payments")
        .insert({
          student_id: selectedStudent.id,
          amount: parseFloat(paymentAmount),
          month,
          year,
          status: "paid",
          paid_at: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      setPayments([data as StudentPayment, ...payments]);
      setIsPaymentOpen(false);
      setSelectedStudent(null);
      toast({ title: "Payment recorded successfully" });
    } catch (error) {
      toast({
        title: "Error recording payment",
        variant: "destructive",
      });
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate(loginPath);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStudentPayments = (studentId: string) => {
    return payments.filter(p => p.student_id === studentId);
  };

  const generateUPIUrl = (amount: string, studentName: string) => {
    return `upi://pay?pa=${UPI_ID}&pn=Ramanujan%20Academy&am=${amount}&cu=INR&tn=Fee%20for%20${encodeURIComponent(studentName)}`;
  };

  const unreadCount = submissions.filter(s => !s.is_read).length;

  // Calculate current installment period (6 months)
  const currentYear = new Date().getFullYear();
  const currentMonthIndex = new Date().getMonth();
  const isFirstHalf = currentMonthIndex < 6; // Jan-Jun = first half, Jul-Dec = second half
  const currentInstallment = isFirstHalf ? "Jan-Jun" : "Jul-Dec";
  const firstHalfMonths = ["January", "February", "March", "April", "May", "June"];
  const secondHalfMonths = ["July", "August", "September", "October", "November", "December"];

  // Calculate students with fee due for current 6-month installment
  const studentsWithFeeDue = useMemo(() => {
    const installmentMonths = isFirstHalf ? firstHalfMonths : secondHalfMonths;
    
    return students.filter(student => {
      // Check if student has paid for any month in the current installment period
      const hasInstallmentPayment = payments.some(
        p => p.student_id === student.id && 
             installmentMonths.includes(p.month) && 
             p.year === currentYear &&
             p.status === "paid"
      );
      return !hasInstallmentPayment;
    });
  }, [students, payments, currentYear, isFirstHalf]);

  // Monthly payment statistics for chart
  const monthlyPaymentStats = useMemo(() => {
    const stats: { month: string; amount: number; count: number }[] = [];
    const last12Months: { month: string; year: number }[] = [];
    
    // Generate last 12 months
    for (let i = 11; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      last12Months.push({
        month: MONTHS[date.getMonth()],
        year: date.getFullYear()
      });
    }

    last12Months.forEach(({ month, year }) => {
      const monthPayments = payments.filter(
        p => p.month === month && p.year === year && p.status === "paid"
      );
      const totalAmount = monthPayments.reduce((sum, p) => sum + p.amount, 0);
      stats.push({
        month: `${month.substring(0, 3)} ${year.toString().slice(-2)}`,
        amount: totalAmount,
        count: monthPayments.length
      });
    });

    return stats;
  }, [payments]);

  // Calculate total collection stats
  const collectionStats = useMemo(() => {
    const thisYearPayments = payments.filter(p => p.year === currentYear && p.status === "paid");
    const thisYearTotal = thisYearPayments.reduce((sum, p) => sum + p.amount, 0);
    
    const thisMonthPayments = payments.filter(
      p => p.month === MONTHS[currentMonthIndex] && p.year === currentYear && p.status === "paid"
    );
    const thisMonthTotal = thisMonthPayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      thisYear: thisYearTotal,
      thisMonth: thisMonthTotal,
      totalPayments: payments.filter(p => p.status === "paid").length
    };
  }, [payments, currentYear, currentMonthIndex]);

  // Class-wise payment statistics
  const classWiseStats = useMemo(() => {
    return CLASSES.map(cls => {
      const classStudents = students.filter(s => s.class === cls);
      const classStudentIds = classStudents.map(s => s.id);
      const classPayments = payments.filter(
        p => classStudentIds.includes(p.student_id) && p.status === "paid"
      );
      const totalCollection = classPayments.reduce((sum, p) => sum + p.amount, 0);
      const thisYearCollection = classPayments
        .filter(p => p.year === currentYear)
        .reduce((sum, p) => sum + p.amount, 0);
      
      // Students with pending fees for current installment
      const installmentMonths = isFirstHalf ? firstHalfMonths : secondHalfMonths;
      const pendingStudents = classStudents.filter(student => {
        return !payments.some(
          p => p.student_id === student.id && 
               installmentMonths.includes(p.month) && 
               p.year === currentYear &&
               p.status === "paid"
        );
      });

      return {
        class: cls,
        studentCount: classStudents.length,
        totalCollection,
        thisYearCollection,
        paymentCount: classPayments.length,
        pendingCount: pendingStudents.length
      };
    });
  }, [students, payments, currentYear, isFirstHalf]);

  const handleEditStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    if (!editStudent.name.trim() || !editStudent.phone.trim() || !editStudent.class.trim()) {
      toast({ title: "Missing fields", description: "Student name, phone and class are required.", variant: "destructive" });
      return;
    }
    const totalFee = editStudent.total_fee.trim() === "" ? null : Number(editStudent.total_fee);
    const discount = Number(editStudent.discount || 0);
    if ((totalFee !== null && (!Number.isFinite(totalFee) || totalFee < 0)) || !Number.isFinite(discount) || discount < 0 || (totalFee !== null && discount > totalFee)) {
      toast({ title: "Invalid fee details", description: "Enter a valid total fee and a discount that does not exceed it.", variant: "destructive" });
      return;
    }

    try {
      const { data, error } = await (supabase as any).rpc("update_student_profile_course_subjects", {
        p_student_id: selectedStudent.id,
        p_name: editStudent.name.trim(),
        p_email: editStudent.email.trim() || null,
        p_phone: editStudent.phone.trim(),
        p_class: editStudent.class,
        p_batch: editStudent.batch.trim() || null,
        p_board: editStudent.board.trim() || null,
        p_parent_name: editStudent.parent_name.trim() || null,
        p_total_fee: totalFee,
        p_discount: discount,
        p_course_name: editStudent.course_name.trim() || null,
        p_subjects: editStudent.subjects,
        p_reason: "Updated from Admin/Owner Edit Student dialog",
      });
      if (error) throw error;

      const updatedStudent = (data as any)?.student as Student | undefined;
      if (updatedStudent) {
        setStudents(current => current.map(s => s.id === selectedStudent.id ? updatedStudent : s));
      } else {
        await fetchData();
      }
      setIsEditStudentOpen(false);
      setSelectedStudent(null);
      toast({ title: "Student updated successfully", description: "Profile, course, selected subjects and fee details have been saved to the database." });
    } catch (error: any) {
      console.error("Student edit failed", error);
      toast({
        title: "Student update failed",
        description: error?.message || "The database rejected the update. No partial changes were saved.",
        variant: "destructive",
      });
    }
  };

  const handleDeleteStudent = async () => {
    if (!studentToDelete) return;

    try {
      // First delete related payments
      await supabase
        .from("student_payments")
        .delete()
        .eq("student_id", studentToDelete.id);

      // Then delete the student
      const { error } = await supabase
        .from("students")
        .delete()
        .eq("id", studentToDelete.id);

      if (error) throw error;

      setStudents(students.filter(s => s.id !== studentToDelete.id));
      setPayments(payments.filter(p => p.student_id !== studentToDelete.id));
      setIsDeleteDialogOpen(false);
      setStudentToDelete(null);
      toast({ title: "Student deleted successfully" });
    } catch (error) {
      toast({
        title: "Error deleting student",
        variant: "destructive",
      });
    }
  };

  const openEditDialog = async (student: Student) => {
    setSelectedStudent(student);
    setEditStudent({
      name: student.name,
      email: student.email || "",
      phone: student.phone,
      class: student.class,
      batch: student.batch || "",
      board: student.board || "",
      parent_name: student.parent_name || "",
      total_fee: "",
      discount: "0",
      course_name: "",
      subjects: [],
    });
    setEditCourseOptions([]);
    setEditSubjectOptions(STUDENT_SUBJECT_OPTIONS);
    setIsEditStudentOpen(true);

    const [feeResult, subjectResult, enrollmentResult, courseResult] = await Promise.all([
      (supabase as any).from("fee_accounts").select("total_fee,discount,course_name,academic_year").eq("student_id", student.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      (supabase as any).from("student_subjects").select("subject,is_enrolled").eq("student_id", student.id),
      (supabase as any).from("student_enrollments").select("course_name").eq("student_id", student.id).eq("status", "active").order("created_at", { ascending: false }).limit(1).maybeSingle(),
      (supabase as any).from("fee_structures").select("course_name").eq("is_active", true),
    ]);
    if (feeResult.error) console.warn("Could not load student's fee details", feeResult.error.message);
    if (subjectResult.error) console.warn("Could not load student's subjects", subjectResult.error.message);
    if (courseResult.error) console.warn("Could not load course options", courseResult.error.message);
    const courseNames = [...new Set((courseResult.data || []).map((r: any) => String(r.course_name || "").trim()).filter(Boolean))].sort();
    const currentCourse = feeResult.data?.course_name || enrollmentResult.data?.course_name || "";
    if (currentCourse && !courseNames.includes(currentCourse)) courseNames.unshift(currentCourse);
    setEditCourseOptions(courseNames);
    const allExistingSubjects = [...new Set((subjectResult.data || []).map((r: any) => String(r.subject || "").trim()).filter(Boolean))];
    const existingSubjects = [...new Set((subjectResult.data || []).filter((r: any) => r.is_enrolled !== false).map((r: any) => String(r.subject || "").trim()).filter(Boolean))];
    setEditSubjectOptions([...new Set([...STUDENT_SUBJECT_OPTIONS, ...allExistingSubjects])].sort());
    setEditStudent(prev => ({
      ...prev,
      total_fee: feeResult.data ? String(feeResult.data.total_fee ?? 0) : "",
      discount: feeResult.data ? String(feeResult.data.discount ?? 0) : "0",
      course_name: currentCourse,
      subjects: existingSubjects,
    }));
  };

  const openDeleteDialog = (student: Student) => {
    setStudentToDelete(student);
    setIsDeleteDialogOpen(true);
  };

  return (
    <div className="min-h-screen bg-muted/30 saas-admin-shell">
      {/* Header */}
      <header className="portal-header bg-background border-b sticky top-0 z-10">
        <div className="container-custom py-4 px-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="Ramanujan Academy" className="w-10 h-10" />
            <div>
              <h1 className="font-heading font-bold">{isOwner ? "Owner Panel" : "Admin Panel"}</h1>
              <p className="text-xs text-muted-foreground">Ramanujan Academy</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" onClick={fetchData} disabled={isLoading}>
              <RefreshCw className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
            <Button variant="destructive" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="portal-main saas-admin-main container-custom py-8 px-4">
        {/* Always-on automatic attendance tracking for admin staff.
            Staff are checked in from the geofence without opening My Attendance. */}
        {!isOwner && myStaff && (
          <div className="hidden" aria-hidden="true">
            <GeoAttendance
              kind="admin"
              teacherId={myStaff.id}
              teacherName={myStaff.name}
              expectedCheckIn={myStaff.expected_check_in}
              expectedCheckOut={myStaff.expected_check_out}
              trackingOnly
            />
          </div>
        )}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="premium-hero command-colourful command-colourful-admin teacher-command-glow animated-border relative mb-6 overflow-hidden rounded-3xl text-slate-900 shadow-2xl"
        >
          <div className="command-orb command-orb-one" />
          <div className="command-orb command-orb-two" />
          <div className="command-orb command-orb-three" />
          <div className="relative z-10 p-5 sm:p-7">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/55 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
                  {isOwner ? "OWNER COMMAND CENTRE" : "ADMIN COMMAND CENTRE"}
                </div>
                <h2 className="text-2xl font-bold sm:text-3xl">
                  {isOwner ? "Good morning, Owner" : "Good morning, Admin"} 👋
                </h2>
                <p className="mt-2 max-w-2xl text-sm text-slate-700">
                  Admissions, students, academics, fees and communication — your daily operations at a glance.
                </p>
              </div>
              <div className="premium-icon hidden h-16 w-16 items-center justify-center rounded-2xl border border-white/70 bg-white/55 shadow-2xl backdrop-blur sm:flex">
                <Zap className="h-7 w-7 text-amber-600" />
              </div>
              <div className="grid grid-cols-3 gap-2 sm:gap-3">
                {[
                  ["Students", students.length, GraduationCap],
                  ["Follow-ups", leads.filter(l => l.next_follow_up_at && new Date(l.next_follow_up_at) <= new Date() && !["admission","lost"].includes(l.stage)).length, PhoneIcon],
                  ["Fee Due", studentsWithFeeDue.length, IndianRupee],
                ].map(([label, value, Icon]) => (
                  <div key={String(label)} className="premium-stat min-w-[90px] rounded-2xl border border-white/70 bg-white/55 p-3 backdrop-blur">
                    <Icon className="mb-2 h-4 w-4 text-slate-700" />
                    <p className="text-lg font-bold">{String(value)}</p>
                    <p className="text-[11px] text-slate-700">{String(label)}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <div className="premium-grid grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="card-elevated saas-surface-card">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Enquiries
                </CardTitle>
                <FileText className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{submissions.length}</div>
                {unreadCount > 0 && (
                  <p className="text-xs text-secondary">{unreadCount} unread</p>
                )}
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="card-elevated">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Students
                </CardTitle>
                <GraduationCap className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{students.length}</div>
                <p className="text-xs text-muted-foreground">enrolled</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="card-elevated">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Today's Visits
                </CardTitle>
                <Eye className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{visitStats.today}</div>
                <p className="text-xs text-muted-foreground">visitors today</p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="card-elevated">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  Total Visits
                </CardTitle>
                <Users className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{visitStats.total}</div>
                <p className="text-xs text-muted-foreground">all time</p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Admin Quick Action Center */}
        <Card className="card-elevated mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Admin Quick Action Center
            </CardTitle>
            <p className="text-sm text-muted-foreground">One place for the team to handle enquiries, admissions, fees and daily operations.</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
              <Button onClick={() => navigate("/enquiry")} className="h-11">
                <UserPlus className="w-4 h-4 mr-2" /> New Enquiry
              </Button>
              <Button variant="outline" className="h-11" onClick={() => openDashboardTab("growth")}>
                <TrendingUp className="w-4 h-4 mr-2" /> Manage Leads
              </Button>
              <Button variant="outline" className="h-11" onClick={() => openDashboardTab("students")}>
                <IndianRupee className="w-4 h-4 mr-2" /> Collect Fee
              </Button>
              <Button variant="outline" className="h-11" onClick={() => openDashboardTab("students")}>
                <AlertTriangle className="w-4 h-4 mr-2" /> Outstanding
              </Button>
              <Button variant="outline" className="h-11" onClick={() => openDashboardTab("tests")}>
                <ClipboardList className="w-4 h-4 mr-2" /> Tests
              </Button>
              <Button variant="outline" className="h-11" onClick={() => openDashboardTab("student-attendance")}>
                <CheckCircle className="w-4 h-4 mr-2" /> Attendance
              </Button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                ["New Leads", leads.filter(l => l.stage === "new").length, UserPlus],
                ["Follow-ups Due", leads.filter(l => l.next_follow_up_at && new Date(l.next_follow_up_at) <= new Date() && !["admission","lost"].includes(l.stage)).length, PhoneIcon],
                ["Admissions", leads.filter(l => l.stage === "admission").length, CheckCircle],
                ["Fees Outstanding", studentsWithFeeDue.length, AlertTriangle],
              ].map(([label,value,Icon]) => (
                <div key={String(label)} className="rounded-xl border bg-muted/30 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">{String(label)}</span>
                    <Icon className="w-4 h-4 text-primary" />
                  </div>
                  <div className="text-2xl font-bold mt-1">{String(value)}</div>
                </div>
              ))}
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div className="rounded-xl border p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold">Lead Acquisition → Admission</h3>
                    <p className="text-xs text-muted-foreground">Track every enquiry until admission.</p>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => openDashboardTab("walk-in-enquiries")}>Open Leads</Button>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {[["New","new"],["Contacted","contacted"],["Counselling","counselling"],["Demo","demo"],["Follow-up","followup"],["Fee Discussion","fee_discussion"],["Admission","admission"],["Nurture","nurture"],["Lost","lost"]].map(([label,stage]) => (
                    <div key={stage} className="text-center rounded-lg bg-muted/40 p-2">
                      <div className="text-lg font-bold">{leads.filter(l => l.stage === stage).length}</div>
                      <div className="text-[10px] text-muted-foreground">{label}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border p-4">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h3 className="font-semibold">Fee Follow-up</h3>
                    <p className="text-xs text-muted-foreground">Outstanding students requiring collection action.</p>
                  </div>
                  <Badge variant="destructive">{studentsWithFeeDue.length} due</Badge>
                </div>
                <div className="space-y-2">
                  {studentsWithFeeDue.slice(0,6).map(student => (
                    <div key={student.id} className="flex items-center justify-between gap-3 rounded-lg border p-2">
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{student.name}</p>
                        <p className="text-xs text-muted-foreground">Class {student.class}{student.batch ? ` · Batch ${student.batch}` : ""}{student.board ? ` · ${student.board}` : ""}</p>
                      </div>
                      <Button size="sm" onClick={() => { setSelectedStudent(student); setIsPaymentOpen(true); }}>
                        Collect
                      </Button>
                    </div>
                  ))}
                  {studentsWithFeeDue.length === 0 && <p className="text-sm text-muted-foreground">No outstanding fees in the current installment.</p>}
                  {studentsWithFeeDue.length > 6 && <Button variant="ghost" size="sm" onClick={() => openDashboardTab("students")}>View all outstanding</Button>}
                </div>
              </div>
            </div>

            <div className="rounded-xl border p-4">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold">Lead Sources</h3>
                  <p className="text-xs text-muted-foreground">Which channels are generating enquiries and admissions.</p>
                </div>
              </div>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
                {Array.from(new Set(leads.map(l => l.source || "Other"))).slice(0,6).map(source => {
                  const sourceLeads = leads.filter(l => (l.source || "Other") === source);
                  const sourceAdmissions = sourceLeads.filter(l => l.stage === "admission").length;
                  return <div key={source} className="flex items-center justify-between rounded-lg bg-muted/40 p-3"><span className="text-sm">{source}</span><span className="text-xs font-medium">{sourceLeads.length} leads · {sourceAdmissions} admissions</span></div>;
                })}
                {leads.length === 0 && <p className="text-sm text-muted-foreground">No Growth OS leads yet.</p>}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Fee Due Reminder Alert - 6 Month Installments */}
        {studentsWithFeeDue.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6"
          >
            <Card className="border-destructive/50 bg-destructive/5">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-destructive">
                  <AlertTriangle className="w-5 h-5" />
                  Fee Due Reminders - {currentInstallment} {currentYear} Installment
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-3">
                  {studentsWithFeeDue.length} student{studentsWithFeeDue.length !== 1 ? 's' : ''} haven't paid for the {currentInstallment} installment ({isFirstHalf ? "January to June" : "July to December"})
                </p>
                <div className="flex flex-wrap gap-2">
                  {studentsWithFeeDue.slice(0, 10).map((student) => (
                    <Badge 
                      key={student.id} 
                      variant="outline" 
                      className="border-destructive/50 text-destructive cursor-pointer hover:bg-destructive/10"
                      onClick={() => {
                        setSelectedStudent(student);
                        setIsPaymentOpen(true);
                      }}
                    >
                      {student.name} ({student.class})
                    </Badge>
                  ))}
                  {studentsWithFeeDue.length > 10 && (
                    <Badge variant="outline" className="border-destructive/50 text-destructive">
                      +{studentsWithFeeDue.length - 10} more
                    </Badge>
                  )}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}

        {/* Tabs for different sections */}
        <div id="dashboard-tabs" className="scroll-mt-24"><Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Tab Categories */}
          <div className="space-y-3">
            {/* Tab Group Labels */}
            <TabsList className="flex flex-wrap gap-1 h-auto p-2 bg-muted/50 rounded-xl">
              {/* People Management */}
              <div className="flex items-center gap-1 px-2 py-1 bg-blue-500/10 rounded-lg">
                <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider mr-1 hidden md:inline">People</span>
                <TabsTrigger value="growth" className="gap-1.5 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                  <TrendingUp className="w-4 h-4" />
                  <span className="hidden sm:inline">Growth</span>
                </TabsTrigger>
                <TabsTrigger value="walk-in-enquiries" className="gap-1.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white">
                  <UserPlus className="w-4 h-4" />
                  <span className="hidden sm:inline">Walk-ins</span>
                  {enquiries.filter(e => e.status === "pending").length > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5">{enquiries.filter(e => e.status === "pending").length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="enquiries" className="gap-1.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white">
                  <FileText className="w-4 h-4" />
                  <span className="hidden sm:inline">Form</span>
                  {unreadCount > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5">{unreadCount}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="students" className="gap-1.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white">
                  <GraduationCap className="w-4 h-4" />
                  <span className="hidden sm:inline">Students</span>
                  {studentsWithFeeDue.length > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5">{studentsWithFeeDue.length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="teachers" className="gap-1.5 data-[state=active]:bg-blue-500 data-[state=active]:text-white">
                  <UserCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">Teachers</span>
                </TabsTrigger>
              </div>

              {/* Academics */}
              <div className="flex items-center gap-1 px-2 py-1 bg-green-500/10 rounded-lg">
                <span className="text-[10px] font-medium text-green-600 uppercase tracking-wider mr-1 hidden md:inline">Academics</span>
                <TabsTrigger value="academic-approvals" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <CheckCircle className="w-4 h-4" />
                  <span className="hidden sm:inline">Approvals</span>
                </TabsTrigger>
                <TabsTrigger value="ai-paper-setter" className="gap-1.5 data-[state=active]:bg-violet-600 data-[state=active]:text-white">
                  <WandSparkles className="w-4 h-4" />
                  <span className="hidden sm:inline">AI Paper Setter</span>
                </TabsTrigger>
                <TabsTrigger value="syllabus" className="gap-1.5 data-[state=active]:bg-green-600 data-[state=active]:text-white">
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Syllabus</span>
                </TabsTrigger>
                <TabsTrigger value="ra-credits" className="gap-1.5 data-[state=active]:bg-amber-500 data-[state=active]:text-white">
                  <Wallet className="w-4 h-4" />
                  <span className="hidden sm:inline">RA Credits</span>
                </TabsTrigger>
                <TabsTrigger value="tests" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <ClipboardList className="w-4 h-4" />
                  <span className="hidden sm:inline">Tests</span>
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">{tests.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="class-logs" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Class Logs</span>
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">{classLogs.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="analytics" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <BarChart3 className="w-4 h-4" />
                  <span className="hidden sm:inline">Analytics</span>
                </TabsTrigger>
                <TabsTrigger value="academic-records" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <History className="w-4 h-4" />
                  <span className="hidden sm:inline">Records</span>
                </TabsTrigger>
                <TabsTrigger value="online-tests" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <FileCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">Online Tests</span>
                </TabsTrigger>
                <TabsTrigger value="zoom-links" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <Video className="w-4 h-4" />
                  <span className="hidden sm:inline">Zoom</span>
                </TabsTrigger>
                <TabsTrigger value="student-attendance" className="gap-1.5 data-[state=active]:bg-green-500 data-[state=active]:text-white">
                  <CheckCircle className="w-4 h-4" />
                  <span className="hidden sm:inline">Attendance</span>
                </TabsTrigger>
                <Button type="button" size="sm" variant="outline" className="gap-1.5" onClick={() => navigate("/admin/attendance")}>
                  <QrCode className="w-4 h-4" />
                  <span className="hidden sm:inline">Smart Attendance Centre</span>
                </Button>
              </div>

              {/* Finance */}
              <div className="flex items-center gap-1 px-2 py-1 bg-amber-500/10 rounded-lg">
                <span className="text-[10px] font-medium text-amber-600 uppercase tracking-wider mr-1 hidden md:inline">Finance</span>
                <TabsTrigger value="classes" className="gap-1.5 data-[state=active]:bg-indigo-500 data-[state=active]:text-white">
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Classes</span>
                </TabsTrigger>
                <TabsTrigger value="finance" className="gap-1.5 data-[state=active]:bg-amber-500 data-[state=active]:text-white">
                  <Wallet className="w-4 h-4" />
                  <span className="hidden sm:inline">Finance</span>
                </TabsTrigger>
                <TabsTrigger value="payments" className="gap-1.5 data-[state=active]:bg-amber-500 data-[state=active]:text-white">
                  <IndianRupee className="w-4 h-4" />
                  <span className="hidden sm:inline">Payments</span>
                </TabsTrigger>
                <TabsTrigger value="teacher-salary" className="gap-1.5 data-[state=active]:bg-amber-500 data-[state=active]:text-white">
                  <UserCheck className="w-4 h-4" />
                  <span className="hidden sm:inline">Salary</span>
                </TabsTrigger>
              </div>

              {/* Communication */}
              <div className="flex items-center gap-1 px-2 py-1 bg-purple-500/10 rounded-lg">
                <span className="text-[10px] font-medium text-purple-600 uppercase tracking-wider mr-1 hidden md:inline">Comm</span>
                <TabsTrigger value="announcements" className="gap-1.5 data-[state=active]:bg-purple-500 data-[state=active]:text-white">
                  <Bell className="w-4 h-4" />
                  <span className="hidden sm:inline">Announce</span>
                </TabsTrigger>
                <TabsTrigger value="complaints" className="gap-1.5 data-[state=active]:bg-purple-500 data-[state=active]:text-white">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="hidden sm:inline">Complaints</span>
                  {studentComplaints.filter(c => !c.is_sent_to_parent).length > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5">{studentComplaints.filter(c => !c.is_sent_to_parent).length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="notes" className="gap-1.5 data-[state=active]:bg-purple-500 data-[state=active]:text-white">
                  <StickyNote className="w-4 h-4" />
                  <span className="hidden sm:inline">Notes</span>
                  {studentConcerns.filter(c => !c.is_resolved).length > 0 && (
                    <Badge variant="secondary" className="ml-1 h-5 px-1.5">{studentConcerns.filter(c => !c.is_resolved).length}</Badge>
                  )}
                </TabsTrigger>
                <TabsTrigger value="messages" className="gap-1.5 data-[state=active]:bg-purple-500 data-[state=active]:text-white">
                  <MessageSquare className="w-4 h-4" />
                  <span className="hidden sm:inline">Messages</span>
                  {getUnreadMessagesCount() > 0 && (
                    <Badge variant="destructive" className="ml-1 h-5 px-1.5">{getUnreadMessagesCount()}</Badge>
                  )}
                </TabsTrigger>
              </div>
                <TabsTrigger value="ai-operations" className="gap-1.5 data-[state=active]:bg-violet-600 data-[state=active]:text-white">
                  <Zap className="w-4 h-4" />
                  <span className="hidden sm:inline">AI Operations</span>
                </TabsTrigger>
              {/* Staff */}
              <div className="flex items-center gap-1 px-2 py-1 bg-rose-500/10 rounded-lg">
                <span className="text-[10px] font-medium text-rose-600 uppercase tracking-wider mr-1 hidden md:inline">Staff</span>
                {isOwner ? (
                  <>
                    <TabsTrigger value="admin-staff" className="gap-1.5 data-[state=active]:bg-rose-500 data-[state=active]:text-white">
                      <Users className="w-4 h-4" />
                      <span className="hidden sm:inline">Admins & Attendance</span>
                    </TabsTrigger>
                    <TabsTrigger value="geofence" className="gap-1.5 data-[state=active]:bg-rose-500 data-[state=active]:text-white">
                      <MapPin className="w-4 h-4" />
                      <span className="hidden sm:inline">Geofence</span>
                    </TabsTrigger>
                  </>
                ) : (
                  <TabsTrigger value="my-attendance" className="gap-1.5 data-[state=active]:bg-rose-500 data-[state=active]:text-white">
                    <MapPin className="w-4 h-4" />
                    <span className="hidden sm:inline">My Attendance</span>
                  </TabsTrigger>
                )}
              </div>
            </TabsList>
          </div>

          {/* Enquiries Tab */}
          {/* Walk-in Enquiries Tab */}
          <TabsContent value="growth">
            <GrowthOS />
          </TabsContent>

          <TabsContent value="academic-approvals">
            <AcademicApprovalCenter />
          </TabsContent>

          <TabsContent value="syllabus">
            <AcademicSyllabusManagement />
          </TabsContent>

          <TabsContent value="ai-paper-setter">
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="border-violet-200 bg-gradient-to-r from-violet-50 to-indigo-50 dark:border-violet-900 dark:from-violet-950/30 dark:to-indigo-950/30">
                <CardContent className="flex flex-col items-start justify-between gap-4 p-5 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-violet-600 p-3 text-white"><WandSparkles className="h-5 w-5" /></div>
                    <div><h3 className="font-semibold">AI Paper Setter</h3><p className="mt-1 text-sm text-muted-foreground">Create structured CBSE and ICSE practice paper drafts, manage your paper library and export printable layouts.</p></div>
                  </div>
                  <Button onClick={() => navigate("/admin/ai-paper-setter")} className="shrink-0 bg-violet-600 text-white hover:bg-violet-700"><WandSparkles className="mr-2 h-4 w-4" /> Open Paper Setter</Button>
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="ra-credits">
            <RAPointsManagement />
          </TabsContent>

          <TabsContent value="walk-in-enquiries">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="mb-4 flex justify-end">
                <Button onClick={() => navigate("/enquiry")}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add New Enquiry
                </Button>
              </div>
              <EnquiryManagement enquiries={enquiries} onRefresh={fetchData} />
            </motion.div>
          </TabsContent>

          {/* Form Submissions Tab */}
          <TabsContent value="enquiries">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="w-5 h-5" />
                    Form Submissions
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {submissions.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No submissions yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {submissions.map((submission) => (
                        <motion.div
                          key={submission.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className={`p-4 rounded-lg border ${
                            submission.is_read ? "bg-muted/30" : "bg-primary/5 border-primary/20"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex-1 min-w-[200px]">
                              <div className="flex items-center gap-2 mb-2">
                                {submission.is_read ? (
                                  <CheckCircle className="w-4 h-4 text-green-500" />
                                ) : (
                                  <Circle className="w-4 h-4 text-primary" />
                                )}
                                <h3 className="font-semibold">{submission.name}</h3>
                                {submission.class_interested && (
                                  <Badge variant="secondary">Class {submission.class_interested}</Badge>
                                )}
                              </div>
                              
                              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground mb-2">
                                <a href={`mailto:${submission.email}`} className="flex items-center gap-1 hover:text-foreground">
                                  <Mail className="w-3 h-3" />
                                  {submission.email}
                                </a>
                                <a href={`tel:${submission.phone}`} className="flex items-center gap-1 hover:text-foreground">
                                  <PhoneIcon className="w-3 h-3" />
                                  {submission.phone}
                                </a>
                                <span className="flex items-center gap-1">
                                  <Calendar className="w-3 h-3" />
                                  {formatDate(submission.created_at)}
                                </span>
                              </div>

                              {submission.message && (
                                <p className="text-sm text-muted-foreground bg-muted p-2 rounded mt-2">
                                  {submission.message}
                                </p>
                              )}
                            </div>

                            {!submission.is_read && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => markAsRead(submission.id)}
                              >
                                Mark as Read
                              </Button>
                            )}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Students Tab */}
          <TabsContent value="students">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <GraduationCap className="w-5 h-5" />
                    Students
                  </CardTitle>
                  <Dialog open={isAddStudentOpen} onOpenChange={setIsAddStudentOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Student
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Student</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleAddStudent} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="name">Student Name *</Label>
                          <Input
                            id="name"
                            value={newStudent.name}
                            onChange={(e) => setNewStudent({ ...newStudent, name: e.target.value })}
                            placeholder="Enter student name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="phone">Phone Number *</Label>
                          <Input
                            id="phone"
                            value={newStudent.phone}
                            onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
                            placeholder="Enter phone number"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="class">Class *</Label>
                          <NativeSelect
                            id="class"
                            value={newStudent.class}
                            onValueChange={(value) => setNewStudent({ ...newStudent, class: value })}
                            placeholder="Select class"
                            options={CLASSES.map((cls) => ({ value: cls, label: cls }))}
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="batch">Batch</Label>
                          <Input id="batch" value={newStudent.batch} onChange={(e) => setNewStudent({ ...newStudent, batch: e.target.value })} placeholder="e.g. Morning A / Evening B" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="board">Board</Label><Input id="board" value={newStudent.board} onChange={(e) => setNewStudent({ ...newStudent, board: e.target.value })} placeholder="ICSE / CBSE / SSC" />
                          <Label htmlFor="email">Email (Optional)</Label>
                          <Input
                            id="email"
                            type="email"
                            value={newStudent.email}
                            onChange={(e) => setNewStudent({ ...newStudent, email: e.target.value })}
                            placeholder="Enter email"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="parent">Parent Name (Optional)</Label>
                          <Input
                            id="parent"
                            value={newStudent.parent_name}
                            onChange={(e) => setNewStudent({ ...newStudent, parent_name: e.target.value })}
                            placeholder="Enter parent name"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Student Type</Label>
                          <NativeSelect
                            value={newStudent.student_type}
                            onValueChange={(v) => setNewStudent({ ...newStudent, student_type: v })}
                            options={[{ value: "offline", label: "Offline" }, { value: "online", label: "Online" }]}
                          />
                        </div>
                        <div className="rounded-lg border p-3 space-y-3">
                          <div>
                            <h4 className="font-semibold">Admission fee & instalment plan (optional)</h4>
                            <p className="text-xs text-muted-foreground">Save the agreed fee now. These amounts will appear in Finance as the student's fee account and due instalments.</p>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <div className="space-y-1"><Label htmlFor="agreed_fee">Course fee (₹)</Label><Input id="agreed_fee" type="number" min="0" value={newStudent.agreed_fee} onChange={e=>setNewStudent({...newStudent,agreed_fee:e.target.value})} placeholder="e.g. 50000" /></div>
                            <div className="space-y-1"><Label htmlFor="extra_subject_fee">Extra subject / add-on fee (₹)</Label><Input id="extra_subject_fee" type="number" min="0" value={newStudent.extra_subject_fee} onChange={e=>setNewStudent({...newStudent,extra_subject_fee:e.target.value})} placeholder="0" /></div>
                            <div className="space-y-1"><Label htmlFor="discount">Discount (₹)</Label><Input id="discount" type="number" min="0" value={newStudent.discount} onChange={e=>setNewStudent({...newStudent,discount:e.target.value})} placeholder="0" /></div>
                          </div>
                          <div className="text-sm rounded-md bg-muted p-2">Total fee: ₹{(Number(newStudent.agreed_fee||0)+Number(newStudent.extra_subject_fee||0)).toLocaleString("en-IN")} · Discount: ₹{Number(newStudent.discount||0).toLocaleString("en-IN")} · <b>Net fee: ₹{(Number(newStudent.agreed_fee||0)+Number(newStudent.extra_subject_fee||0)-Number(newStudent.discount||0)).toLocaleString("en-IN")}</b></div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {[1,2,3,4].map(n=><div key={n} className="rounded-md border p-2 space-y-2">
                              <Label>Instalment {n}{n>2?" (optional)":""}</Label>
                              <Input aria-label={`Instalment ${n} amount`} type="number" min="0" placeholder="Amount (₹)" value={(newStudent as any)[`installment${n}_amount`]} onChange={e=>setNewStudent({...newStudent,[`installment${n}_amount`]:e.target.value})} />
                              <Input aria-label={`Instalment ${n} due date`} type="date" value={(newStudent as any)[`installment${n}_due`]} onChange={e=>setNewStudent({...newStudent,[`installment${n}_due`]:e.target.value})} />
                            </div>)}
                          </div>
                        </div>
                        <div className="flex gap-3 pt-4">
                          <Button type="button" variant="outline" onClick={() => setIsAddStudentOpen(false)} className="flex-1">
                            Cancel
                          </Button>
                          <Button type="submit" className="flex-1">
                            Add Student
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {/* Student Type Filter */}
                  <div className="mb-4 flex gap-2">
                    <Button variant={studentTypeFilter === "all" ? "default" : "outline"} size="sm" onClick={() => setStudentTypeFilter("all")}>
                      All
                    </Button>
                    <Button variant={studentTypeFilter === "offline" ? "default" : "outline"} size="sm" onClick={() => setStudentTypeFilter("offline")}>
                      <Monitor className="w-3.5 h-3.5 mr-1" /> Offline
                    </Button>
                    <Button variant={studentTypeFilter === "online" ? "default" : "outline"} size="sm" onClick={() => setStudentTypeFilter("online")}>
                      <Globe className="w-3.5 h-3.5 mr-1" /> Online
                    </Button>
                  </div>
                  {/* Class Filter */}
                  <div className="mb-6">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={selectedClassFilter === "all" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedClassFilter("all")}
                      >
                        All ({students.length})
                      </Button>
                      {CLASSES.map((cls) => {
                        const count = students.filter(s => s.class === cls).length;
                        return (
                          <Button
                            key={cls}
                            variant={selectedClassFilter === cls ? "default" : "outline"}
                            size="sm"
                            onClick={() => setSelectedClassFilter(cls)}
                            className={count === 0 ? "opacity-50" : ""}
                          >
                            {cls} ({count})
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  {students.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <GraduationCap className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No students added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {students
                        .filter(student => selectedClassFilter === "all" || student.class === selectedClassFilter)
                        .filter(student => studentTypeFilter === "all" || (student as any).student_type === studentTypeFilter || (studentTypeFilter === "offline" && !(student as any).student_type))
                        .map((student) => (
                        <motion.div
                          key={student.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="p-4 rounded-lg border bg-background hover:border-primary/50 transition-colors"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex-1 min-w-[200px]">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold">{student.name}</h3>
                                <Badge variant="secondary">Class {student.class}{student.batch ? ` · Batch ${student.batch}` : ""}</Badge>
                                <Badge variant={(student as any).student_type === "online" ? "default" : "outline"} className={(student as any).student_type === "online" ? "bg-primary/80" : ""}>
                                  {(student as any).student_type === "online" ? <Globe className="w-3 h-3 mr-1" /> : <Monitor className="w-3 h-3 mr-1" />}
                                  {(student as any).student_type === "online" ? "Online" : "Offline"}
                                </Badge>
                              </div>
                              
                              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <a href={`tel:${student.phone}`} className="flex items-center gap-1 hover:text-foreground">
                                  <PhoneIcon className="w-3 h-3" />
                                  {student.phone}
                                </a>
                                {student.email && (
                                  <a href={`mailto:${student.email}`} className="flex items-center gap-1 hover:text-foreground">
                                    <Mail className="w-3 h-3" />
                                    {student.email}
                                  </a>
                                )}
                                {student.parent_name && (
                                  <span className="flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    {student.parent_name}
                                  </span>
                                )}
                              </div>

                              {getStudentPayments(student.id).length > 0 && (
                                <div className="mt-2 flex flex-wrap gap-1">
                                  {getStudentPayments(student.id).slice(0, 3).map((payment) => (
                                    <Badge key={payment.id} variant="outline" className="text-xs">
                                      {payment.month} {payment.year} - ₹{payment.amount}
                                    </Badge>
                                  ))}
                                  {getStudentPayments(student.id).length > 3 && (
                                    <Badge variant="outline" className="text-xs">
                                      +{getStudentPayments(student.id).length - 3} more
                                    </Badge>
                                  )}
                                </div>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                title="View AI Chat & Usage"
                                onClick={() => {
                                  setSelectedStudent(student);
                                  setIsStudentAIHistoryOpen(true);
                                }}
                              >
                                <History className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="View Access Code"
                                onClick={() => {
                                  setSelectedStudent(student);
                                  setIsAccessCodeDialogOpen(true);
                                }}
                              >
                                <Key className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Add Note"
                                onClick={() => {
                                  setSelectedStudent(student);
                                  setIsAddConcernOpen(true);
                                }}
                              >
                                <StickyNote className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                title="Edit Student"
                                onClick={() => openEditDialog(student)}
                              >
                                <Pencil className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                title="Delete Student"
                                onClick={() => openDeleteDialog(student)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedStudent(student);
                                  setIsPaymentOpen(true);
                                }}
                              >
                                <IndianRupee className="w-4 h-4 mr-1" />
                                Payment
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Payments Tab */}
          <TabsContent value="classes">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <ClassAdministration />
            </motion.div>
          </TabsContent>

          <TabsContent value="finance">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <FinanceCommandCentre mode={mode} />
            </motion.div>
          </TabsContent>

          <TabsContent value="payments">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <IndianRupee className="w-5 h-5" />
                    Payment History
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {payments.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <IndianRupee className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No payments recorded yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {payments.map((payment) => {
                        const student = students.find(s => s.id === payment.student_id);
                        return (
                          <motion.div
                            key={payment.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="p-4 rounded-lg border bg-background"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-4">
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <h3 className="font-semibold">{student?.name || "Unknown"}</h3>
                                  <Badge variant="outline">{student?.class}</Badge>
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {payment.month} {payment.year}
                                </p>
                              </div>
                              <div className="text-right">
                                <p className="text-xl font-bold text-primary">₹{payment.amount}</p>
                                <p className="text-xs text-muted-foreground">
                                  {payment.paid_at ? formatDate(payment.paid_at) : "Pending"}
                                </p>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Tests Tab */}
          <TabsContent value="tests">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardList className="w-5 h-5" />
                    Tests & Results
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {tests.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <ClipboardList className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No tests created yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {tests.map((test) => {
                        const teacher = teachers.find(t => t.id === test.teacher_id);
                        const results = testResults.filter(r => r.test_id === test.id);
                        const classStudentsCount = students.filter(s => s.class === test.class).length;
                        const avgMarks = results.length > 0 
                          ? (results.reduce((sum, r) => sum + r.marks_obtained, 0) / results.length).toFixed(1)
                          : "N/A";
                        
                        return (
                          <motion.div
                            key={test.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="p-4 rounded-lg border bg-background hover:border-primary/50 transition-colors"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-4">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                  <h3 className="font-semibold">{test.title}</h3>
                                  <Badge variant="secondary">{test.subject}</Badge>
                                  <Badge variant="outline">Class {test.class}{test.batch ? ` · Batch ${test.batch}` : ""}{test.board ? ` · ${test.board}` : ""}</Badge>
                                  {test.is_notified && (
                                    <Badge className="bg-green-100 text-green-700">
                                      <CheckCircle className="w-3 h-3 mr-1" />
                                      Parents Notified
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="w-3 h-3" />
                                    {formatDate(test.test_date)}
                                  </span>
                                  <span>Max: {test.max_marks}</span>
                                  <span>Results: {results.length}/{classStudentsCount}</span>
                                  <span>Avg: {avgMarks}</span>
                                  {teacher && <span>Teacher: {teacher.name}</span>}
                                </div>
                                {test.description && (
                                  <p className="text-sm text-muted-foreground mt-2">{test.description}</p>
                                )}
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTestForDetails(test);
                                    setIsTestDetailsOpen(true);
                                  }}
                                >
                                  <Eye className="w-4 h-4 mr-1" />
                                  View Results
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedTestForDetails(test);
                                    setIsEditTestOpen(true);
                                  }}
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive"
                                  onClick={async () => {
                                    if (confirm("Delete this test and all its results?")) {
                                      await supabase.from("tests").delete().eq("id", test.id);
                                      fetchData();
                                      toast({ title: "Test deleted" });
                                    }
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Analytics Tab */}
                    {/* AI Operations Dashboard */}
          <TabsContent value="ai-operations">
            <AIOperationsDashboard />
          </TabsContent>

<TabsContent value="analytics">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Analytics Summary Cards */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{tests.length}</p>
                      <p className="text-sm text-muted-foreground">Total Tests</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{testResults.length}</p>
                      <p className="text-sm text-muted-foreground">Results Recorded</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">
                        {testResults.length > 0 
                          ? `${Math.round(testResults.reduce((acc, r) => {
                              const test = tests.find(t => t.id === r.test_id);
                              return acc + (test ? (r.marks_obtained / test.max_marks) * 100 : 0);
                            }, 0) / testResults.length)}%`
                          : 'N/A'}
                      </p>
                      <p className="text-sm text-muted-foreground">Overall Average</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">{[...new Set(tests.map(t => t.subject))].length}</p>
                      <p className="text-sm text-muted-foreground">Subjects</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Class Filter for Analytics */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="w-5 h-5" />
                    Performance Analytics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-4">
                    <Label className="mb-2 block">Filter by Class</Label>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={selectedClassFilter === "all" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedClassFilter("all")}
                      >
                        All Classes
                      </Button>
                      {CLASSES.map((cls) => (
                        <Button
                          key={cls}
                          variant={selectedClassFilter === cls ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSelectedClassFilter(cls)}
                        >
                          {cls}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <TestAnalyticsChart 
                    tests={tests.map(t => ({ ...t, test_date: t.test_date }))}
                    testResults={testResults}
                    students={students}
                    selectedClass={selectedClassFilter === "all" ? undefined : selectedClassFilter}
                    showClassComparison={selectedClassFilter === "all"}
                  />
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Academic Records Tab */}
          <TabsContent value="online-tests">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="card-elevated">
                <CardContent className="p-6">
                  <OnlineTestManagement students={students} />
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Zoom Links Tab */}
          <TabsContent value="zoom-links">
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="card-elevated">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Video className="w-5 h-5" />
                    Zoom Class Links
                  </CardTitle>
                  <Dialog open={isAddZoomLinkOpen} onOpenChange={setIsAddZoomLinkOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Zoom Link
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Add Zoom Class Link</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-3">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label>Class *</Label>
                            <NativeSelect
                              value={newZoomLink.class}
                              onValueChange={(v) => setNewZoomLink({ ...newZoomLink, class: v })}
                              placeholder="Select class"
                              options={CLASSES.map(c => ({ value: c, label: c }))}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Batch</Label>
                            <Input value={newZoomLink.batch} onChange={(e) => setNewZoomLink({ ...newZoomLink, batch: e.target.value })} placeholder="e.g. Morning A" />
                          </div>
                          <div className="space-y-1">
                            <Label>Board</Label><Input value={newZoomLink.board} onChange={(e) => setNewZoomLink({ ...newZoomLink, board: e.target.value })} placeholder="ICSE / CBSE / SSC" />
                            <Label>Subject *</Label>
                            <Input value={newZoomLink.subject} onChange={(e) => setNewZoomLink({ ...newZoomLink, subject: e.target.value })} placeholder="e.g. Math" />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label>Zoom URL *</Label>
                          <Input value={newZoomLink.zoom_url} onChange={(e) => setNewZoomLink({ ...newZoomLink, zoom_url: e.target.value })} placeholder="https://zoom.us/j/..." />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label>Meeting ID</Label>
                            <Input value={newZoomLink.meeting_id} onChange={(e) => setNewZoomLink({ ...newZoomLink, meeting_id: e.target.value })} placeholder="Optional" />
                          </div>
                          <div className="space-y-1">
                            <Label>Passcode</Label>
                            <Input value={newZoomLink.passcode} onChange={(e) => setNewZoomLink({ ...newZoomLink, passcode: e.target.value })} placeholder="Optional" />
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <Label>Day *</Label>
                            <NativeSelect
                              value={newZoomLink.schedule_day}
                              onValueChange={(v) => setNewZoomLink({ ...newZoomLink, schedule_day: v })}
                              options={["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"].map(d => ({ value: d, label: d }))}
                            />
                          </div>
                          <div className="space-y-1">
                            <Label>Time *</Label>
                            <Input type="time" value={newZoomLink.schedule_time} onChange={(e) => setNewZoomLink({ ...newZoomLink, schedule_time: e.target.value })} />
                          </div>
                        </div>
                        <div className="space-y-1">
                          <Label>Teacher Name</Label>
                          <Input value={newZoomLink.teacher_name} onChange={(e) => setNewZoomLink({ ...newZoomLink, teacher_name: e.target.value })} placeholder="Optional" />
                        </div>
                        <div className="flex gap-3 pt-2">
                          <Button variant="outline" onClick={() => setIsAddZoomLinkOpen(false)} className="flex-1">Cancel</Button>
                          <Button className="flex-1" onClick={async () => {
                            if (!newZoomLink.class || !newZoomLink.subject || !newZoomLink.zoom_url || !newZoomLink.schedule_time) {
                              toast({ title: "Please fill required fields", variant: "destructive" });
                              return;
                            }
                            try {
                              const { data, error } = await supabase.from("zoom_links").insert({
                                class: newZoomLink.class,
                                batch: newZoomLink.batch || null,
                                board: newZoomLink.board || null,
                                subject: newZoomLink.subject,
                                zoom_url: newZoomLink.zoom_url,
                                meeting_id: newZoomLink.meeting_id || null,
                                passcode: newZoomLink.passcode || null,
                                schedule_day: newZoomLink.schedule_day,
                                schedule_time: newZoomLink.schedule_time,
                                teacher_name: newZoomLink.teacher_name || null,
                              }).select().single();
                              if (error) throw error;
                              setZoomLinks([data as any, ...zoomLinks]);
                              setNewZoomLink({ class: "", batch: "", board: "", subject: "", zoom_url: "", meeting_id: "", passcode: "", schedule_day: "Monday", schedule_time: "", teacher_name: "" });
                              setIsAddZoomLinkOpen(false);
                              toast({ title: "Zoom link added" });
                            } catch { toast({ title: "Error adding zoom link", variant: "destructive" }); }
                          }}>Add Link</Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {zoomLinks.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Video className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No Zoom links added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {zoomLinks.map((link) => (
                        <motion.div key={link.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-4 rounded-lg border bg-background">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap mb-1">
                                <h3 className="font-semibold">{link.subject}</h3>
                                <Badge variant="secondary">Class {link.class}{link.batch ? ` · Batch ${link.batch}` : ""}</Badge>
                                <Badge variant={link.is_active ? "default" : "outline"}>
                                  {link.is_active ? "Active" : "Inactive"}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {link.schedule_day} at {link.schedule_time}
                                {link.teacher_name && ` • ${link.teacher_name}`}
                              </p>
                              <a href={link.zoom_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline break-all">
                                {link.zoom_url}
                              </a>
                            </div>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="sm" onClick={async () => {
                                await supabase.from("zoom_links").update({ is_active: !link.is_active }).eq("id", link.id);
                                setZoomLinks(zoomLinks.map(z => z.id === link.id ? { ...z, is_active: !z.is_active } : z));
                              }}>
                                {link.is_active ? <Monitor className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
                              </Button>
                              <Button variant="ghost" size="sm" className="text-destructive" onClick={async () => {
                                await supabase.from("zoom_links").delete().eq("id", link.id);
                                setZoomLinks(zoomLinks.filter(z => z.id !== link.id));
                                toast({ title: "Zoom link deleted" });
                              }}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Student Attendance Tab */}
          <TabsContent value="student-attendance">
            <div className="mb-5">
              <StudentAttendanceScanner
                students={students.map(s => ({ id: s.id, name: s.name, class: s.class, batch: s.batch }))}
                attendanceDate={attendanceDate}
                onMarked={() => attendanceClassFilter && fetchStudentAttendance(attendanceClassFilter, attendanceDate)}
              />
            </div>
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="shadow-md">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle className="w-5 h-5 text-primary" />
                    Student Attendance
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                    <div className="space-y-1">
                      <Label>Class</Label>
                      <NativeSelect
                        value={attendanceClassFilter}
                        onValueChange={setAttendanceClassFilter}
                        options={[{ value: "", label: "Select Class" }, ...CLASSES.map(c => ({ value: c, label: `Class ${c}` }))]}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label>Date</Label>
                      <Input
                        type="date"
                        value={attendanceDate}
                        onChange={(e) => {
                          setAttendanceDate(e.target.value);
                          if (attendanceClassFilter) fetchStudentAttendance(attendanceClassFilter, e.target.value);
                        }}
                      />
                    </div>
                    <Button
                      onClick={() => handleBulkAttendance("present")}
                      disabled={!attendanceClassFilter || !attendanceDate}
                      className="h-10"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Mark All Present
                    </Button>
                  </div>

                  {attendanceClassFilter && attendanceDate && (
                    <div className="border rounded-lg overflow-hidden">
                      <div className="bg-muted/50 p-3 font-medium text-sm flex justify-between">
                        <span>Class {attendanceClassFilter} — {new Date(attendanceDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span>
                        <span className="text-muted-foreground">{students.filter(s => s.class === attendanceClassFilter).length} students</span>
                      </div>
                      <div className="divide-y max-h-[400px] overflow-y-auto">
                        {students
                          .filter(s => s.class === attendanceClassFilter)
                          .map((s) => {
                            const existing = studentAttendance.find(
                              (a) => a.student_id === s.id && a.attendance_date === attendanceDate
                            );
                            return (
                              <div key={s.id} className="p-3 flex items-center justify-between gap-3">
                                <div>
                                  <p className="font-medium text-sm">{s.name}</p>
                                  {existing && <p className="text-xs text-muted-foreground capitalize">{existing.status}</p>}
                                </div>
                                <div className="flex items-center gap-1">
                                  <Button
                                    size="sm"
                                    variant={existing?.status === "present" ? "default" : "outline"}
                                    className="h-8 w-8 p-0"
                                    onClick={() => handleMarkAttendance(s.id, "present")}
                                  >
                                    <CheckCircle className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={existing?.status === "absent" ? "destructive" : "outline"}
                                    className="h-8 w-8 p-0"
                                    onClick={() => handleMarkAttendance(s.id, "absent")}
                                  >
                                    <X className="w-4 h-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant={existing?.status === "half-day" ? "secondary" : "outline"}
                                    className="h-8 w-8 p-0"
                                    onClick={() => handleMarkAttendance(s.id, "half-day")}
                                  >
                                    <Circle className="w-4 h-4" />
                                  </Button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="academic-records">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="w-5 h-5" />
                    Student Academic Records
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Class Filter */}
                  <div className="mb-6">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant={selectedClassFilter === "all" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setSelectedClassFilter("all")}
                      >
                        All ({students.length})
                      </Button>
                      {CLASSES.map((cls) => {
                        const count = students.filter(s => s.class === cls).length;
                        return (
                          <Button
                            key={cls}
                            variant={selectedClassFilter === cls ? "default" : "outline"}
                            size="sm"
                            onClick={() => setSelectedClassFilter(cls)}
                            className={count === 0 ? "opacity-50" : ""}
                          >
                            {cls} ({count})
                          </Button>
                        );
                      })}
                    </div>
                  </div>

                  {students.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <History className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No students to show academic records</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {students
                        .filter(student => selectedClassFilter === "all" || student.class === selectedClassFilter)
                        .map((student) => {
                          const studentResults = testResults.filter(r => r.student_id === student.id);
                          const studentTestsWithResults = studentResults.map(result => {
                            const test = tests.find(t => t.id === result.test_id);
                            return test ? { ...result, test } : null;
                          }).filter(Boolean) as Array<TestResult & { test: Test }>;
                          
                          const overallPercentage = studentTestsWithResults.length > 0
                            ? Math.round(
                                studentTestsWithResults.reduce((acc, r) => 
                                  acc + (r.marks_obtained / r.test.max_marks) * 100, 0
                                ) / studentTestsWithResults.length
                              )
                            : null;
                          
                          return (
                            <motion.div
                              key={student.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              className="p-4 rounded-lg border bg-background"
                            >
                              <div className="flex items-start justify-between gap-4 mb-4">
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <h3 className="font-semibold">{student.name}</h3>
                                    <Badge variant="secondary">Class {student.class}{student.batch ? ` · Batch ${student.batch}` : ""}</Badge>
                                  </div>
                                  <p className="text-sm text-muted-foreground">
                                    {studentTestsWithResults.length} test{studentTestsWithResults.length !== 1 ? 's' : ''} taken
                                  </p>
                                </div>
                                {overallPercentage !== null && (
                                  <div className="text-right">
                                    <p className="text-xl font-bold">{overallPercentage}%</p>
                                    <PerformanceComment percentage={overallPercentage} size="sm" showIcon={false} />
                                  </div>
                                )}
                              </div>
                              
                              {studentTestsWithResults.length === 0 ? (
                                <p className="text-sm text-muted-foreground italic">No test records yet</p>
                              ) : (
                                <div className="overflow-x-auto">
                                  <table className="w-full text-sm">
                                    <thead>
                                      <tr className="border-b">
                                        <th className="text-left py-2 px-2 font-medium">Test</th>
                                        <th className="text-left py-2 px-2 font-medium">Subject</th>
                                        <th className="text-left py-2 px-2 font-medium">Date</th>
                                        <th className="text-center py-2 px-2 font-medium">Marks</th>
                                        <th className="text-center py-2 px-2 font-medium">%</th>
                                        <th className="text-left py-2 px-2 font-medium">Grade</th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {studentTestsWithResults
                                        .sort((a, b) => new Date(b.test.test_date).getTime() - new Date(a.test.test_date).getTime())
                                        .map((result) => {
                                          const percentage = Math.round((result.marks_obtained / result.test.max_marks) * 100);
                                          const { bgColor, color } = getPerformanceComment(percentage);
                                          return (
                                            <tr key={result.id} className="border-b last:border-0">
                                              <td className="py-2 px-2">{result.test.title}</td>
                                              <td className="py-2 px-2">
                                                <Badge variant="outline" className="text-xs">{result.test.subject}</Badge>
                                              </td>
                                              <td className="py-2 px-2 text-muted-foreground">
                                                {new Date(result.test.test_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: '2-digit' })}
                                              </td>
                                              <td className="py-2 px-2 text-center font-medium">
                                                {result.marks_obtained}/{result.test.max_marks}
                                              </td>
                                              <td className="py-2 px-2 text-center">
                                                <span className={`font-bold ${color}`}>{percentage}%</span>
                                              </td>
                                              <td className="py-2 px-2">
                                                <PerformanceBadge percentage={percentage} />
                                              </td>
                                            </tr>
                                          );
                                        })}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </motion.div>
                          );
                        })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          <TabsContent value="teachers">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <UserCheck className="w-5 h-5" />
                    Teachers
                  </CardTitle>
                  <Dialog open={isAddTeacherOpen} onOpenChange={setIsAddTeacherOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Teacher
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add New Teacher</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleAddTeacher} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="teacher-name">Teacher Name *</Label>
                          <Input
                            id="teacher-name"
                            value={newTeacher.name}
                            onChange={(e) => setNewTeacher({ ...newTeacher, name: e.target.value })}
                            placeholder="Enter teacher name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="teacher-phone">Phone Number *</Label>
                          <Input
                            id="teacher-phone"
                            value={newTeacher.phone}
                            onChange={(e) => setNewTeacher({ ...newTeacher, phone: e.target.value })}
                            placeholder="Enter phone number"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="teacher-email">Email (Optional)</Label>
                          <Input
                            id="teacher-email"
                            type="email"
                            value={newTeacher.email}
                            onChange={(e) => setNewTeacher({ ...newTeacher, email: e.target.value })}
                            placeholder="Enter email"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Assigned Classes</Label>
                          <div className="flex flex-wrap gap-2">
                            {CLASSES.map((cls) => (
                              <div key={cls} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`teacher-class-${cls}`}
                                  checked={newTeacher.assigned_classes.includes(cls)}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      setNewTeacher({
                                        ...newTeacher,
                                        assigned_classes: [...newTeacher.assigned_classes, cls]
                                      });
                                    } else {
                                      setNewTeacher({
                                        ...newTeacher,
                                        assigned_classes: newTeacher.assigned_classes.filter(c => c !== cls)
                                      });
                                    }
                                  }}
                                />
                                <label htmlFor={`teacher-class-${cls}`} className="text-sm">{cls}</label>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-3 pt-4">
                          <Button type="button" variant="outline" onClick={() => setIsAddTeacherOpen(false)} className="flex-1">
                            Cancel
                          </Button>
                          <Button type="submit" className="flex-1">
                            Add Teacher
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {teachers.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <UserCheck className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No teachers added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {teachers.map((teacher) => (
                        <motion.div
                          key={teacher.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="p-4 rounded-lg border bg-background hover:border-primary/50 transition-colors"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-4">
                            <div className="flex-1 min-w-[200px]">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold">{teacher.name}</h3>
                              </div>
                              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                                <a href={`tel:${teacher.phone}`} className="flex items-center gap-1 hover:text-foreground">
                                  <PhoneIcon className="w-3 h-3" />
                                  {teacher.phone}
                                </a>
                                {teacher.email && (
                                  <a href={`mailto:${teacher.email}`} className="flex items-center gap-1 hover:text-foreground">
                                    <Mail className="w-3 h-3" />
                                    {teacher.email}
                                  </a>
                                )}
                              </div>
                              {teacher.assigned_classes.length > 0 && (
                                <div className="flex gap-1 flex-wrap mt-2">
                                  {teacher.assigned_classes.map((cls) => (
                                    <Badge key={cls} variant="outline" className="text-xs">
                                      Class {cls}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                              <div className="flex items-center gap-2 mt-2">
                                <span className="text-xs text-muted-foreground">
                                  Logs: {classLogs.filter(l => l.teacher_id === teacher.id).length}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  Complaints: {studentComplaints.filter(c => c.teacher_id === teacher.id).length}
                                </span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedTeacher(teacher);
                                  setEditTeacher({
                                    name: teacher.name,
                                    email: teacher.email || "",
                                    phone: teacher.phone,
                                    assigned_classes: teacher.assigned_classes || [],
                                  });
                                  setIsEditTeacherOpen(true);
                                }}
                              >
                                <Pencil className="w-4 h-4 mr-1" />
                                Edit
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setSelectedTeacher(teacher);
                                  setIsTeacherCodeDialogOpen(true);
                                }}
                              >
                                <Key className="w-4 h-4 mr-1" />
                                Code
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10"
                                onClick={() => handleDeleteTeacher(teacher.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Class Logs Tab */}
          <TabsContent value="class-logs">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-green-600" />
                      Teacher Class Logs
                    </CardTitle>
                    <div className="flex flex-wrap gap-2">
                      <div className="flex border rounded-lg overflow-hidden">
                        <Button
                          variant={classLogsViewMode === "list" ? "default" : "ghost"}
                          size="sm"
                          className="rounded-none"
                          onClick={() => setClassLogsViewMode("list")}
                        >
                          <List className="w-4 h-4 mr-1" />
                          List
                        </Button>
                        <Button
                          variant={classLogsViewMode === "calendar" ? "default" : "ghost"}
                          size="sm"
                          className="rounded-none"
                          onClick={() => setClassLogsViewMode("calendar")}
                        >
                          <CalendarDays className="w-4 h-4 mr-1" />
                          Calendar
                        </Button>
                      </div>
                      <NativeSelect
                        value={classLogsFilter}
                        onValueChange={setClassLogsFilter}
                        className="w-[140px]"
                        options={[
                          { value: "all", label: "All Classes" },
                          ...CLASSES.map((cls) => ({ value: cls, label: `Class ${cls}` })),
                        ]}
                      />
                      <NativeSelect
                        value={classLogsTeacherFilter}
                        onValueChange={setClassLogsTeacherFilter}
                        className="w-[160px]"
                        options={[
                          { value: "all", label: "All Teachers" },
                          ...teachers.map((t) => ({ value: t.id, label: t.name })),
                        ]}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {classLogs.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No class logs recorded yet</p>
                      <p className="text-sm mt-1">Teachers can add logs from the Teacher Dashboard</p>
                    </div>
                  ) : classLogsViewMode === "calendar" ? (
                    <ClassLogsCalendar 
                      classLogs={classLogs}
                      teachers={teachers}
                      classFilter={classLogsFilter}
                      teacherFilter={classLogsTeacherFilter}
                    />
                  ) : (
                    <div className="space-y-4">
                      {/* Summary Stats */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                        <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                          <p className="text-sm text-green-600 font-medium">Total Logs</p>
                          <p className="text-2xl font-bold text-green-700">{classLogs.length}</p>
                        </div>
                        <div className="p-4 rounded-lg bg-blue-50 border border-blue-200">
                          <p className="text-sm text-blue-600 font-medium">This Week</p>
                          <p className="text-2xl font-bold text-blue-700">
                            {classLogs.filter(log => {
                              const logDate = new Date(log.log_date);
                              const weekAgo = new Date();
                              weekAgo.setDate(weekAgo.getDate() - 7);
                              return logDate >= weekAgo;
                            }).length}
                          </p>
                        </div>
                        <div className="p-4 rounded-lg bg-purple-50 border border-purple-200">
                          <p className="text-sm text-purple-600 font-medium">Active Teachers</p>
                          <p className="text-2xl font-bold text-purple-700">
                            {new Set(classLogs.map(log => log.teacher_id)).size}
                          </p>
                        </div>
                        <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                          <p className="text-sm text-amber-600 font-medium">Today</p>
                          <p className="text-2xl font-bold text-amber-700">
                            {classLogs.filter(log => {
                              const today = new Date().toISOString().split('T')[0];
                              return log.log_date === today;
                            }).length}
                          </p>
                        </div>
                      </div>

                      {/* Class Logs List */}
                      <div className="space-y-3">
                        {classLogs
                          .filter(log => classLogsFilter === "all" || log.class === classLogsFilter)
                          .filter(log => classLogsTeacherFilter === "all" || log.teacher_id === classLogsTeacherFilter)
                          .map((log) => {
                            const teacher = teachers.find(t => t.id === log.teacher_id);
                            return (
                              <motion.div
                                key={log.id}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                className="p-4 rounded-lg border bg-background hover:border-green-300 transition-colors"
                              >
                                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                  <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2 mb-2">
                                      <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                        Class {log.class}{log.batch ? ` · Batch ${log.batch}` : ""}{log.board ? ` · ${log.board}` : ""}
                                      </Badge>
                                      <span className="text-sm text-muted-foreground flex items-center gap-1">
                                        <Calendar className="w-3 h-3" />
                                        {new Date(log.log_date).toLocaleDateString('en-IN', {
                                          weekday: 'short',
                                          day: 'numeric',
                                          month: 'short',
                                          year: 'numeric'
                                        })}
                                      </span>
                                    </div>
                                    <p className="text-sm whitespace-pre-wrap">{log.content}</p>
                                    {teacher && (
                                      <div className="flex items-center gap-2 mt-3 text-xs text-muted-foreground">
                                        <UserCheck className="w-3 h-3" />
                                        <span className="font-medium">{teacher.name}</span>
                                        <span>•</span>
                                        <span>{teacher.phone}</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Teacher Salary Tab */}
          <TabsContent value="teacher-salary">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <TeacherSalaryManagement teachers={teachers} onRefresh={fetchData} />
            </motion.div>
          </TabsContent>

          {/* Announcements Tab */}
          <TabsContent value="announcements">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <Bell className="w-5 h-5" />
                    Announcements
                  </CardTitle>
                  <Dialog open={isAddAnnouncementOpen} onOpenChange={setIsAddAnnouncementOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="w-4 h-4 mr-2" />
                        New Announcement
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Create Announcement</DialogTitle>
                        <DialogDescription>
                          Create a new announcement for parents
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="announcement-title">Title *</Label>
                          <Input
                            id="announcement-title"
                            value={newAnnouncement.title}
                            onChange={(e) => setNewAnnouncement({ ...newAnnouncement, title: e.target.value })}
                            placeholder="Enter announcement title"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="announcement-content">Content *</Label>
                          <Textarea
                            id="announcement-content"
                            value={newAnnouncement.content}
                            onChange={(e) => setNewAnnouncement({ ...newAnnouncement, content: e.target.value })}
                            placeholder="Enter announcement content"
                            rows={4}
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Target Classes (leave empty for all)</Label>
                          <div className="flex flex-wrap gap-2">
                            {CLASSES.map((cls) => (
                              <div key={cls} className="flex items-center space-x-2">
                                <Checkbox
                                  id={`class-${cls}`}
                                  checked={newAnnouncement.target_classes.includes(cls)}
                                  onCheckedChange={(checked) => {
                                    if (checked) {
                                      setNewAnnouncement({
                                        ...newAnnouncement,
                                        target_classes: [...newAnnouncement.target_classes, cls]
                                      });
                                    } else {
                                      setNewAnnouncement({
                                        ...newAnnouncement,
                                        target_classes: newAnnouncement.target_classes.filter(c => c !== cls)
                                      });
                                    }
                                  }}
                                />
                                <label htmlFor={`class-${cls}`} className="text-sm">{cls}</label>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-3 pt-4">
                          <Button variant="outline" onClick={() => setIsAddAnnouncementOpen(false)} className="flex-1">
                            Cancel
                          </Button>
                          <Button onClick={handleAddAnnouncement} className="flex-1">
                            Create Announcement
                          </Button>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                </CardHeader>
                <CardContent>
                  {announcements.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <Bell className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No announcements yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {announcements.map((announcement) => (
                        <motion.div
                          key={announcement.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="p-4 rounded-lg border bg-background"
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <h3 className="font-semibold">{announcement.title}</h3>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="text-xs shrink-0">
                                <Calendar className="w-3 h-3 mr-1" />
                                {formatDate(announcement.created_at)}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:text-destructive hover:bg-destructive/10 h-7 w-7 p-0"
                                onClick={() => handleDeleteAnnouncement(announcement.id)}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground whitespace-pre-wrap mb-2">
                            {announcement.content}
                          </p>
                          {announcement.target_classes.length > 0 && (
                            <div className="flex gap-1 flex-wrap">
                              {announcement.target_classes.map((cls) => (
                                <Badge key={cls} variant="outline" className="text-xs">
                                  Class {cls}
                                </Badge>
                              ))}
                            </div>
                          )}
                          {announcement.target_classes.length === 0 && (
                            <Badge variant="outline" className="text-xs">All Classes</Badge>
                          )}
                        </motion.div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {isOwner && (
            <>
              <TabsContent value="admin-staff"><AdminStaffManagement /></TabsContent>
              <TabsContent value="geofence"><GeofenceSettings /></TabsContent>
            </>
          )}
          {!isOwner && (
            <TabsContent value="my-attendance">
              {myStaff ? (
                <GeoAttendance
                  kind="admin"
                  teacherId={myStaff.id}
                  teacherName={myStaff.name}
                  expectedCheckIn={myStaff.expected_check_in}
                  expectedCheckOut={myStaff.expected_check_out}
                  trackingOnly={false}
                />
              ) : (
                <Card><CardContent className="p-6 text-muted-foreground">Your account is not registered as admin staff. Ask the owner to add you.</CardContent></Card>
              )}
            </TabsContent>
          )}

          {/* Messages Tab */}
          <TabsContent value="messages">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MessageSquare className="w-5 h-5" />
                    Parent Messages
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {parentMessages.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No messages from parents yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Group messages by student */}
                      {Array.from(new Set(parentMessages.map(m => m.student_id))).map((studentId) => {
                        const student = students.find(s => s.id === studentId);
                        const studentMsgs = getStudentMessages(studentId);
                        const hasUnread = studentMsgs.some(m => m.is_from_parent && !m.is_read);
                        
                        return (
                          <motion.div
                            key={studentId}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={`p-4 rounded-lg border ${hasUnread ? "bg-primary/5 border-primary/20" : "bg-background"}`}
                          >
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <h3 className="font-semibold">{student?.name || "Unknown"}</h3>
                                <Badge variant="secondary">Class {student?.class}{student?.batch ? ` · Batch ${student.batch}` : ""}</Badge>
                                {hasUnread && (
                                  <Badge variant="destructive" className="text-xs">New</Badge>
                                )}
                              </div>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedStudent(student || null);
                                  setIsMessagesOpen(true);
                                  // Mark messages as read
                                  studentMsgs.filter(m => m.is_from_parent && !m.is_read).forEach(m => {
                                    markMessageAsRead(m.id);
                                  });
                                }}
                              >
                                <MessageSquare className="w-4 h-4 mr-1" />
                                Open Chat
                              </Button>
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {studentMsgs[studentMsgs.length - 1]?.message.substring(0, 100)}
                              {studentMsgs[studentMsgs.length - 1]?.message.length > 100 ? "..." : ""}
                            </p>
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Complaints Tab */}
          <TabsContent value="complaints">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Teacher Complaints
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {studentComplaints.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No complaints from teachers yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {studentComplaints.map((complaint) => {
                        const student = students.find(s => s.id === complaint.student_id);
                        return (
                          <motion.div
                            key={complaint.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={`p-4 rounded-lg border ${complaint.is_sent_to_parent ? "bg-muted/50" : "bg-orange-50 border-orange-200"}`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="secondary">{student?.name || "Unknown"}</Badge>
                                <Badge variant="outline">Class {student?.class}{student?.batch ? ` · Batch ${student.batch}` : ""}</Badge>
                                <span className="text-sm text-muted-foreground">
                                  by {getTeacherName(complaint.teacher_id)}
                                </span>
                                {complaint.is_sent_to_parent && (
                                  <Badge variant="default" className="bg-green-500">
                                    <CheckCircle className="w-3 h-3 mr-1" />
                                    Sent to Parent
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  <Calendar className="w-3 h-3 mr-1" />
                                  {formatDate(complaint.created_at)}
                                </Badge>
                                {!complaint.is_sent_to_parent && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-orange-600 hover:bg-orange-50 h-7"
                                    onClick={() => handleSendComplaintToParent(complaint.id)}
                                  >
                                    <Send className="w-4 h-4 mr-1" />
                                    Send to Parent
                                  </Button>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                              {complaint.complaint}
                            </p>
                            {complaint.sent_at && (
                              <p className="text-xs text-green-600 mt-2">
                                Sent on {formatDate(complaint.sent_at)}
                              </p>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>

          {/* Notes Tab */}
          <TabsContent value="notes">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="card-elevated">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <StickyNote className="w-5 h-5" />
                    Student Notes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {studentConcerns.length === 0 ? (
                    <div className="text-center py-12 text-muted-foreground">
                      <StickyNote className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p>No notes added yet</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {studentConcerns.map((concern) => {
                        const student = students.find(s => s.id === concern.student_id);
                        return (
                          <motion.div
                            key={concern.id}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className={`p-4 rounded-lg border ${concern.is_resolved ? "bg-muted/50" : "bg-background"}`}
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold">{concern.title}</h3>
                                <Badge variant="secondary">{student?.name || "Unknown"}</Badge>
                                <Badge variant="outline">Class {student?.class}{student?.batch ? ` · Batch ${student.batch}` : ""}</Badge>
                                {concern.is_resolved && (
                                  <Badge variant="default" className="bg-green-500">
                                    <FileCheck className="w-3 h-3 mr-1" />
                                    Resolved
                                  </Badge>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant="secondary" className="text-xs shrink-0">
                                  <Calendar className="w-3 h-3 mr-1" />
                                  {formatDate(concern.created_at)}
                                </Badge>
                                {!concern.is_resolved && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="text-green-600 hover:bg-green-50 h-7"
                                    onClick={() => handleMarkConcernResolved(concern.id)}
                                  >
                                    <FileCheck className="w-4 h-4 mr-1" />
                                    Resolve
                                  </Button>
                                )}
                              </div>
                            </div>
                            <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                              {concern.content}
                            </p>
                            {concern.resolved_at && (
                              <p className="text-xs text-green-600 mt-2">
                                Resolved on {formatDate(concern.resolved_at)}
                              </p>
                            )}
                          </motion.div>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </TabsContent>
        </Tabs>
        </div>

        {/* Payment QR Dialog */}
        <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <IndianRupee className="w-5 h-5" />
                Payment for {selectedStudent?.name}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="amount">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder="Enter amount"
                />
              </div>

              <div className="flex flex-col items-center gap-4 p-4 bg-muted rounded-lg">
                <p className="text-sm text-muted-foreground text-center">
                  Scan QR code to pay via UPI
                </p>
                <div className="p-4 bg-white rounded-lg">
                  <QRCodeSVG
                    value={generateUPIUrl(paymentAmount, selectedStudent?.name || "")}
                    size={180}
                    level="H"
                  />
                </div>
                <p className="text-xs text-muted-foreground text-center break-all">
                  UPI ID: {UPI_ID}
                </p>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setIsPaymentOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleRecordPayment}
                  className="flex-1"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Record Payment
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Quick Fee Collection Dialog */}
        <Dialog open={isQuickFeeOpen} onOpenChange={setIsQuickFeeOpen}>
          <DialogContent className="max-w-xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <IndianRupee className="w-5 h-5" />
                Quick Fee Collection
              </DialogTitle>
              <DialogDescription>Select a student with outstanding fees to record the payment.</DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              {studentsWithFeeDue.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CheckCircle className="w-10 h-10 mx-auto mb-2" />
                  <p>No outstanding students for the current installment.</p>
                </div>
              ) : studentsWithFeeDue.map((student) => (
                <div key={student.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                  <div className="min-w-0">
                    <p className="font-medium truncate">{student.name}</p>
                    <p className="text-xs text-muted-foreground">Class {student.class}{student.batch ? ` · Batch ${student.batch}` : ""} · {student.phone}</p>
                  </div>
                  <Button type="button" size="sm" onClick={() => { setSelectedStudent(student); setIsQuickFeeOpen(false); setIsPaymentOpen(true); }}>
                    Collect
                  </Button>
                </div>
              ))}
            </div>
          </DialogContent>
        </Dialog>

        {/* Edit Student Dialog */}
        <Dialog open={isEditStudentOpen} onOpenChange={setIsEditStudentOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Student</DialogTitle>
              <DialogDescription>
                Update student information
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditStudent} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Student Name *</Label>
                <Input
                  id="edit-name"
                  value={editStudent.name}
                  onChange={(e) => setEditStudent({ ...editStudent, name: e.target.value })}
                  placeholder="Enter student name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number *</Label>
                <Input
                  id="edit-phone"
                  value={editStudent.phone}
                  onChange={(e) => setEditStudent({ ...editStudent, phone: e.target.value })}
                  placeholder="Enter phone number"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-class">Class *</Label>
                <NativeSelect
                  id="edit-class"
                  value={editStudent.class}
                  onValueChange={(value) => setEditStudent({ ...editStudent, class: value })}
                  placeholder="Select class"
                  options={CLASSES.map((cls) => ({ value: cls, label: cls }))}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-batch">Batch</Label>
                <Input id="edit-batch" value={editStudent.batch} onChange={(e) => setEditStudent({ ...editStudent, batch: e.target.value })} placeholder="e.g. Morning A / Evening B" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-board">Board</Label><Input id="edit-board" value={editStudent.board} onChange={(e) => setEditStudent({ ...editStudent, board: e.target.value })} placeholder="ICSE / CBSE / SSC" />
                <Label htmlFor="edit-email">Email (Optional)</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editStudent.email}
                  onChange={(e) => setEditStudent({ ...editStudent, email: e.target.value })}
                  placeholder="Enter email"
                />
              </div>
              <div className="rounded-xl border bg-gradient-to-br from-primary/5 via-background to-violet-500/5 p-4 space-y-4">
                <div><h4 className="font-semibold">Course, subjects & fees</h4><p className="text-xs text-muted-foreground">Select the student's course and enrolled subjects. Existing subject progress is preserved when selections are changed.</p></div>
                <div className="space-y-1">
                  <Label htmlFor="edit-course">Course</Label>
                  <NativeSelect id="edit-course" value={editStudent.course_name} onValueChange={value=>setEditStudent(prev=>({...prev,course_name:value}))} options={editCourseOptions.map(course=>({value:course,label:course}))} placeholder="Select course" />
                  {editCourseOptions.length===0 && <p className="text-xs text-muted-foreground">No active course names are configured yet. Add a course in Fee Structure Setup first.</p>}
                </div>
                <div className="space-y-2">
                  <Label>Subjects enrolled</Label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {editSubjectOptions.map(subject=><label key={subject} className="flex items-center gap-2 rounded-lg border bg-background/70 p-2 text-sm">
                      <Checkbox checked={editStudent.subjects.includes(subject)} onCheckedChange={checked=>setEditStudent(prev=>({...prev,subjects:checked?[...prev.subjects,subject]:prev.subjects.filter(s=>s!==subject)}))} />
                      <span>{subject}</span>
                    </label>)}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1"><Label htmlFor="edit-total-fee">Total course + subject fees (₹)</Label><Input id="edit-total-fee" type="number" min="0" value={editStudent.total_fee} onChange={e=>setEditStudent({...editStudent,total_fee:e.target.value})} placeholder="e.g. 55000" /></div>
                  <div className="space-y-1"><Label htmlFor="edit-discount">Discount (₹)</Label><Input id="edit-discount" type="number" min="0" value={editStudent.discount} onChange={e=>setEditStudent({...editStudent,discount:e.target.value})} placeholder="0" /></div>
                </div>
                <p className="text-sm rounded-lg bg-muted p-3">Net payable: <b>₹{(Number(editStudent.total_fee||0)-Number(editStudent.discount||0)).toLocaleString("en-IN")}</b></p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-parent">Parent Name (Optional)</Label>
                <Input
                  id="edit-parent"
                  value={editStudent.parent_name}
                  onChange={(e) => setEditStudent({ ...editStudent, parent_name: e.target.value })}
                  placeholder="Enter parent name"
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditStudentOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  Save Changes
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Student</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete {studentToDelete?.name}? This will also delete all their payment records. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteStudent}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Student Access Code Dialog */}
        <Dialog open={!!newlyAddedStudent} onOpenChange={() => setNewlyAddedStudent(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-primary" />
                Student Added Successfully!
              </DialogTitle>
              <DialogDescription>
                Share this code or QR with the parent to access the Parent Portal
              </DialogDescription>
            </DialogHeader>
            {newlyAddedStudent && (
              <div className="space-y-4">
                <AccessCodeQR 
                  code={newlyAddedStudent.access_code}
                  name={`${newlyAddedStudent.name} (Class ${newlyAddedStudent.class})`}
                  type="student"
                  showCard={false}
                />
                <p className="text-xs text-center text-muted-foreground">
                  Parents can scan this QR or enter code at /parent
                </p>
                <Button onClick={() => setNewlyAddedStudent(null)} className="w-full">
                  Done
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Messages Chat Dialog */}
        <Dialog open={isMessagesOpen} onOpenChange={setIsMessagesOpen}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5" />
                Chat with {selectedStudent?.name}'s Parent
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="h-[300px] overflow-y-auto border rounded-lg p-4 space-y-3 bg-muted/30">
                {selectedStudent && getStudentMessages(selectedStudent.id).map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.is_from_parent ? "justify-start" : "justify-end"}`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-lg ${
                        msg.is_from_parent
                          ? "bg-background border"
                          : "bg-primary text-primary-foreground"
                      }`}
                    >
                      <p className="text-sm">{msg.message}</p>
                      <p className={`text-xs mt-1 ${msg.is_from_parent ? "text-muted-foreground" : "text-primary-foreground/70"}`}>
                        {formatDate(msg.created_at)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <Textarea
                  placeholder="Type your reply..."
                  value={replyMessage}
                  onChange={(e) => setReplyMessage(e.target.value)}
                  className="min-h-[60px]"
                />
                <Button onClick={handleReplyMessage} disabled={!replyMessage.trim()}>
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Add Concern Dialog */}
        <Dialog open={isAddConcernOpen} onOpenChange={setIsAddConcernOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Note for {selectedStudent?.name}</DialogTitle>
              <DialogDescription>
                This note will be visible to the parent in their portal
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="concern-title">Title *</Label>
                <Input
                  id="concern-title"
                  value={newConcern.title}
                  onChange={(e) => setNewConcern({ ...newConcern, title: e.target.value })}
                  placeholder="Enter note title"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="concern-content">Content *</Label>
                <Textarea
                  id="concern-content"
                  value={newConcern.content}
                  onChange={(e) => setNewConcern({ ...newConcern, content: e.target.value })}
                  placeholder="Enter note content"
                  rows={4}
                />
              </div>
              <div className="flex gap-3 pt-4">
                <Button variant="outline" onClick={() => setIsAddConcernOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleAddConcern} className="flex-1">
                  Add Note
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Teacher Access Code Dialog */}
        <Dialog open={isTeacherCodeDialogOpen} onOpenChange={setIsTeacherCodeDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-green-600" />
                Access Code for {selectedTeacher?.name}
              </DialogTitle>
              <DialogDescription>
                Share this code or QR with the teacher to access the Teacher Portal
              </DialogDescription>
            </DialogHeader>
            {selectedTeacher && (
              <div className="space-y-4">
                <AccessCodeQR 
                  code={selectedTeacher.access_code}
                  name={selectedTeacher.name}
                  type="teacher"
                  showCard={false}
                />
                <p className="text-xs text-center text-muted-foreground">
                  Teachers can scan this QR or enter code at /teacher
                </p>
                <Button onClick={() => setIsTeacherCodeDialogOpen(false)} className="w-full">
                  Done
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Teacher Dialog */}
        <Dialog open={isEditTeacherOpen} onOpenChange={setIsEditTeacherOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Teacher</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleEditTeacher} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-teacher-name">Teacher Name *</Label>
                <Input
                  id="edit-teacher-name"
                  value={editTeacher.name}
                  onChange={(e) => setEditTeacher({ ...editTeacher, name: e.target.value })}
                  placeholder="Enter teacher name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-teacher-phone">Phone Number *</Label>
                <Input
                  id="edit-teacher-phone"
                  value={editTeacher.phone}
                  onChange={(e) => setEditTeacher({ ...editTeacher, phone: e.target.value })}
                  placeholder="Enter phone number"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-teacher-email">Email (Optional)</Label>
                <Input
                  id="edit-teacher-email"
                  type="email"
                  value={editTeacher.email}
                  onChange={(e) => setEditTeacher({ ...editTeacher, email: e.target.value })}
                  placeholder="Enter email"
                />
              </div>
              <div className="space-y-2">
                <Label>Assigned Classes</Label>
                <div className="flex flex-wrap gap-2">
                  {CLASSES.map((cls) => (
                    <div key={cls} className="flex items-center space-x-2">
                      <Checkbox
                        id={`edit-teacher-class-${cls}`}
                        checked={editTeacher.assigned_classes.includes(cls)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setEditTeacher({
                              ...editTeacher,
                              assigned_classes: [...editTeacher.assigned_classes, cls]
                            });
                          } else {
                            setEditTeacher({
                              ...editTeacher,
                              assigned_classes: editTeacher.assigned_classes.filter(c => c !== cls)
                            });
                          }
                        }}
                      />
                      <label htmlFor={`edit-teacher-class-${cls}`} className="text-sm">{cls}</label>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex gap-3 pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditTeacherOpen(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1">
                  Save Changes
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>

        {/* Newly Added Teacher Dialog */}
        <Dialog open={!!newlyAddedTeacher} onOpenChange={() => setNewlyAddedTeacher(null)}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-green-600" />
                Teacher Added Successfully!
              </DialogTitle>
              <DialogDescription>
                Share this code or QR with the teacher to access the Teacher Portal
              </DialogDescription>
            </DialogHeader>
            {newlyAddedTeacher && (
              <div className="space-y-4">
                <AccessCodeQR 
                  code={newlyAddedTeacher.access_code}
                  name={newlyAddedTeacher.name}
                  type="teacher"
                  showCard={false}
                />
                <p className="text-xs text-center text-muted-foreground">
                  Teachers can scan this QR or enter code at /teacher
                </p>
                <Button onClick={() => setNewlyAddedTeacher(null)} className="w-full">
                  Done
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Student AI History Dialog */}
        <Dialog open={isStudentAIHistoryOpen} onOpenChange={setIsStudentAIHistoryOpen}>
          <DialogContent className="max-w-3xl max-h-[90dvh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <History className="w-5 h-5 text-primary" />
                AI History — {selectedStudent?.name}
              </DialogTitle>
              <DialogDescription>
                Saved AI chats, token usage and RA Point charges for this student.
              </DialogDescription>
            </DialogHeader>
            {selectedStudent && <StudentAIHistory studentId={selectedStudent.id} />}
          </DialogContent>
        </Dialog>

        {/* View Access Code Dialog */}
        <Dialog open={isAccessCodeDialogOpen} onOpenChange={setIsAccessCodeDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-5 h-5 text-primary" />
                Access Code for {selectedStudent?.name}
              </DialogTitle>
              <DialogDescription>
                Share this code or QR with the parent to access the Parent Portal
              </DialogDescription>
            </DialogHeader>
            {selectedStudent && (
              <div className="space-y-4">
                <AccessCodeQR 
                  code={selectedStudent.access_code}
                  name={`${selectedStudent.name} (Class ${selectedStudent.class})`}
                  type="student"
                  showCard={false}
                />
                <p className="text-xs text-center text-muted-foreground">
                  Parents can scan this QR or enter code at /parent
                </p>
                <Button onClick={() => setIsAccessCodeDialogOpen(false)} className="w-full">
                  Done
                </Button>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Test Details Dialog */}
        <Dialog open={isTestDetailsOpen} onOpenChange={setIsTestDetailsOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedTestForDetails?.title} - Results</DialogTitle>
              <DialogDescription>
                {selectedTestForDetails?.subject} | Class {selectedTestForDetails?.class}{selectedTestForDetails?.batch ? ` | Batch ${selectedTestForDetails.batch}` : ""} | Max: {selectedTestForDetails?.max_marks}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              {selectedTestForDetails && students.filter(s => s.class === selectedTestForDetails.class).map((student) => {
                const result = testResults.find(r => r.test_id === selectedTestForDetails.id && r.student_id === student.id);
                return (
                  <div key={student.id} className="p-3 border rounded-lg flex items-center justify-between">
                    <div>
                      <span className="font-medium">{student.name}</span>
                      {result?.remarks && <p className="text-xs text-muted-foreground">{result.remarks}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      {result ? (
                        <>
                          <span className="font-bold text-lg">{result.marks_obtained}/{selectedTestForDetails.max_marks}</span>
                          {result.photo_url && (
                            <a href={result.photo_url} target="_blank" rel="noopener noreferrer">
                              <ImageIcon className="w-4 h-4 text-blue-600" />
                            </a>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">Not entered</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
};

export default AdminDashboard;