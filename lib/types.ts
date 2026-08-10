export type UserRole = "SUPER_ADMIN" | "ADMIN" | "TEACHER" | "STUDENT" | "PARENT";

export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
  token: string;
}

export interface AdminProfile {
  id: string;
  email: string;
  phone: string | null;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  branches: AdminBranch[];
}

export interface AdminBranch {
  id: string;
  name: string;
  city: string | null;
  state: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  assigned_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  phone: string | null;
  first_name: string;
  last_name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

export interface Branch {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BranchWithAdmins extends Branch {
  admins?: BranchAdminRecord[];
}

export interface BranchAdminRecord {
  id: string;
  email: string;
  phone: string | null;
  first_name: string;
  last_name: string;
  is_active: boolean;
  assigned_at: string;
}

export type StudentStatus = "ACTIVE" | "INACTIVE" | "GRADUATED" | "SUSPENDED" | "WITHDRAWN";
export type InvoiceStatus = "DRAFT" | "ISSUED" | "PARTIAL" | "PAID" | "OVERDUE" | "CANCELLED";

export interface EmergencyContact {
  id: string;
  student_id: string;
  name: string;
  phone: string;
  relationship: string | null;
  address: string | null;
  created_at: string;
}

export interface Student {
  id: string;
  user_id: string | null;
  branch_id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  middle_name: string | null;
  gender: string | null;
  date_of_birth: string | null;
  passport_url: string | null;
  medical_information: string | null;
  admission_date: string | null;
  status: StudentStatus;
  address: string | null;
  blood_group: string | null;
  email: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;

  class_arm_id?: string | null;
  class_arm_name?: string | null;
  class_level_name?: string | null;

  total_amount?: string | number | null;
  amount_paid?: string | number | null;
  balance?: string | number | null;
  invoice_status?: InvoiceStatus | null;
  due_date?: string | null;
}

export interface StudentDetail extends Student {
  emergency_contacts: EmergencyContact[];
}

export interface CreatedStudent extends Student {
  password?: string;
}

export interface TeacherAssignedSubject {
  offering_id: string;
  subject_id: string;
  subject_name: string;
  subject_code: string;
  class_arm_id: string;
  class_arm_name: string;
  class_level_id: string;
  class_level_name: string;
}

export interface TeacherAssignedClass {
  class_arm_id: string;
  class_arm_name: string;
  class_level_id: string;
  class_level_name: string;
  capacity: number;
  assigned_at: string;
}

export interface Teacher {
  id: string;
  user_id: string;
  branch_id: string;
  employee_number: string;
  first_name: string;
  last_name: string;
  qualification: string | null;
  specialization: string | null;
  is_active: boolean;
  gender: string | null;
  date_of_birth: string | null;
  passport_url: string | null;
  address: string | null;
  department: string | null;
  date_employed: string | null;
  status: string;
  email: string | null;
  phone: string | null;
  user_active: boolean;
  assigned_subjects: TeacherAssignedSubject[];
  assigned_classes: TeacherAssignedClass[];
  created_at: string;
  updated_at: string;
}

export interface CreatedTeacher extends Teacher {
  password?: string;
}

export interface Parent {
  id: string;
  user_id: string | null;
  first_name: string;
  last_name: string;
  occupation: string | null;
  phone: string | null;
  alternate_phone: string | null;
  email: string | null;
  address: string | null;
  passport_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeacherSubjectAssignment {
  id: string;
  teacher_id: string;
  subject_offering_id: string;
  class_arm_id: string;
  subject_id: string;
  is_compulsory: boolean;
  class_arm_name: string;
  level_name: string;
  subject_name: string;
  subject_code: string;
  created_at: string;
}

export interface TeacherClassAssignment {
  id: string;
  teacher_id: string;
  class_arm_id: string;
  class_arm_name: string;
  capacity: number;
  class_level_id: string;
  level_name: string;
  school_section: string;
  branch_name: string;
  assigned_at: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  description: string | null;
  is_elective: boolean;
  is_active?: boolean;
  class_level_id?: string | null;
  branch_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ClassLevel {
  id: string;
  branch_id: string;
  school_section: string;
  name: string;
  category: "KINDERGARTEN" | "PRIMARY" | "JUNIOR_HIGH" | "SENIOR_HIGH";
  sort_order: number;
  created_at: string;
}

export interface ClassArm {
  id: string;
  branch_id: string;
  level_id: string;
  name: string;
  capacity: number;
  is_active: boolean;
  level_name: string;
  school_section: string;
  created_at: string;
  updated_at: string;
}

export interface SubjectOffering {
  id: string;
  class_arm_id: string;
  subject_id: string;
  session_id: string;
  is_compulsory: boolean;
  subject_name: string;
  subject_code: string;
  is_elective: boolean;
  class_arm_name: string;
  class_level_name: string;
  session_name: string;
  created_at: string;
}

export interface ParentChild {
  link_id: string;
  relationship: string | null;
  is_primary: boolean;
  linked_at: string;
  student_id: string;
  first_name: string;
  last_name: string;
  admission_number: string;
  gender: string | null;
  status: StudentStatus;
  class_arm_id: string | null;
  class_arm_name: string | null;
  class_level_name: string | null;
}

export type EnrollmentStatus = "ACTIVE" | "TRANSFERRED" | "WITHDRAWN" | "COMPLETED";

export interface Enrollment {
  id: string;
  student_id: string;
  session_id: string;
  class_arm_id: string;
  enrollment_date: string;
  status: EnrollmentStatus;
  student_first_name: string;
  student_last_name: string;
  admission_number: string;
  class_arm_name: string;
  class_level_name: string;
  session_name: string;
  created_at: string;
  updated_at: string;
}

export interface AcademicSession {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
}

export interface Term {
  id: string;
  session_id: string;
  name: string;
  term_number: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  is_locked: boolean;
  created_at: string;
  updated_at: string;
}

export interface SessionWithTerms extends AcademicSession {
  terms: Term[];
}

export interface Payment {
  id: string;
  invoice_id: string;
  student_id: string;
  amount: number;
  payment_method: "CASH" | "BANK_TRANSFER" | "CARD" | "PAYSTACK" | "FLUTTERWAVE" | "OTHER";
  transaction_reference: string | null;
  payment_date: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "REVERSED";
  notes: string | null;
  first_name: string;
  last_name: string;
  admission_number: string;
  invoice_total: number;
  invoice_balance: number;
  term_name: string;
  session_name: string;
  created_at: string;
  updated_at: string;
}

export interface FeeCategory {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeeStructure {
  id: string;
  branch_id: string;
  branch_name: string;
  category: "KINDERGARTEN" | "PRIMARY" | "JUNIOR_HIGH" | "SENIOR_HIGH";
  name: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FeeStructureItem {
  id: string;
  fee_structure_id: string;
  fee_category_id: string;
  category_name: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface FeeStructureWithItems extends FeeStructure {
  items: FeeStructureItem[];
}

export type AnnouncementAudience = "ALL" | "STUDENTS" | "TEACHERS" | "PARENTS" | "STAFF";

export interface Announcement {
  id: string;
  branch_id: string | null;
  branch_name: string | null;
  title: string;
  content: string;
  audience: AnnouncementAudience;
  is_published: boolean;
  publish_at: string | null;
  expires_at: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Timetable {
  id: string;
  class_arm_id: string;
  session_id: string;
  is_active: boolean;
  created_at: string;
}

export interface TimetableEntry {
  id: string;
  timetable_id: string;
  subject_id: string;
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room: string | null;
  subject_name: string;
  subject_code: string;
  teacher_first_name: string;
  teacher_last_name: string;
  employee_number: string;
  created_at: string;
}

export interface TimetableResponse {
  timetable: Timetable | null;
  entries: TimetableEntry[];
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: Pagination;
}

export interface AnalyticsOverview {
  branches: { total: string | number; active: string | number };
  students: { total: string | number };
  teachers: { total: string | number };
  revenue: { total: string | number };
}

export interface BranchAnalytics {
  id: string;
  name: string;
  student_count: string | number;
  teacher_count: string | number;
  total_revenue: string | number;
}

export interface StudentReportRow {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  gender: string | null;
  status: string;
  class_level: string | null;
  class_arm: string | null;
}

export interface AttendanceReportRow {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  present: number;
  absent: number;
  late: number;
  excused: number;
  total: number;
}

export interface FinanceReportRow {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  total_amount: number;
  amount_paid: number;
  balance: number;
  invoice_status: string;
  term_name: string;
}

export interface AcademicReportRow {
  id: string;
  admission_number: string;
  first_name: string;
  last_name: string;
  subject_name: string;
  average_score: number;
  highest: number;
  lowest: number;
  assessments_taken: number;
}

export interface TeacherReportRow {
  id: string;
  first_name: string;
  last_name: string;
  employee_number: string;
  is_active: boolean;
  subject_count: number;
  subjects: string[];
  class_arms: string[];
}
