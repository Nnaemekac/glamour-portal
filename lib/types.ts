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
  medical_information: string | null;
  status: "ACTIVE" | "INACTIVE" | "GRADUATED" | "SUSPENDED" | "WITHDRAWN";
  email: string | null;
  phone: string | null;
  class_arm_id: string | null;
  class_arm_name: string | null;
  class_level_name: string | null;
  created_at: string;
  updated_at: string;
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
  email: string | null;
  phone: string | null;
  user_active: boolean;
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
  is_active: boolean;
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

export interface Enrollment {
  id: string;
  student_id: string;
  session_id: string;
  class_arm_id: string;
  enrollment_date: string;
  status: "ACTIVE" | "TRANSFERRED" | "WITHDRAWN" | "COMPLETED";
  first_name: string;
  last_name: string;
  admission_number: string;
  class_arm_name: string;
  level_name: string;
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
  branches: { total: number; active: number };
  students: { total: number };
  teachers: { total: number };
  revenue: { total: number };
}

export interface BranchAnalytics {
  id: string;
  name: string;
  student_count: number;
  teacher_count: number;
  total_revenue: number;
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
