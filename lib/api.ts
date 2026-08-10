import axios from "axios";
import type {
  AcademicSession,
  AdminProfile,
  AdminUser,
  AnalyticsOverview,
  Announcement,
  AnnouncementAudience,
  Branch,
  BranchAdminRecord,
  BranchAnalytics,
  CreatedStudent,
  CreatedTeacher,
  Enrollment,
  FeeCategory,
  FeeStructure,
  FeeStructureItem,
  FeeStructureWithItems,
  PaginatedResponse,
  Parent,
  SessionWithTerms,
  Student,
  StudentDetail,
  Subject,
  Teacher,
  TimetableEntry,
  TimetableResponse,
  AcademicReportRow,
  AttendanceReportRow,
  FinanceReportRow,
  StudentReportRow,
  TeacherReportRow,
} from "./types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("glamour_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 403 && typeof window !== "undefined") {
      localStorage.removeItem("glamour_token");
      localStorage.removeItem("glamour_user");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export function apiError(err: unknown, fallback = "Something went wrong") {
  const res = (err as { response?: { data?: { error?: string; message?: string } } })?.response;
  return res?.data?.error ?? res?.data?.message ?? fallback;
}

function passportForm(file: File, anchorField: string, anchorValue: string) {
  const form = new FormData();
  form.append(anchorField, anchorValue);
  form.append("passport", file);
  return form;
}

export const superAuthApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; role: string }>("/super/auth/login", { email, password }),
  logout: () => api.post("/super/auth/logout"),
};

export const adminAuthApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; admin: AdminProfile }>("/admin/auth/login", { email, password }),
  me: () => api.get<AdminProfile>("/admin/auth/me"),
  logout: () => api.post("/admin/auth/logout"),
};

export interface AnalyticsFilters {
  branch_id?: string;
  session_id?: string;
  class_level_id?: string;
  class_arm_id?: string;
}

export const analyticsApi = {
  overview: (params?: AnalyticsFilters) =>
    api.get<AnalyticsOverview>("/analytics/overview", { params }),
  perBranch: (params?: AnalyticsFilters) =>
    api.get<BranchAnalytics[]>("/analytics/branches", { params }),
  subscriptions: () =>
    api.get<{ plan_name: string; branch_count: string; monthly_revenue: string }[]>("/analytics/subscriptions"),
};

export const branchesApi = {
  list: (params?: { page?: number; limit?: number; is_active?: boolean }) =>
    api.get<PaginatedResponse<Branch>>("/super/branches/", { params }),
  get: (id: string) => api.get<Branch>(`/super/branches/${id}`),
  create: (data: { name: string; address?: string; city?: string; state?: string; phone?: string; email?: string }) =>
    api.post<Branch>("/super/branches/", data),
  update: (id: string, data: Partial<{ name: string; address: string; city: string; state: string; phone: string; email: string; is_active: boolean }>) =>
    api.patch<Branch>(`/super/branches/${id}`, data),
  delete: (id: string) => api.delete(`/super/branches/${id}`),
  getAdmins: (id: string) => api.get<{ data: BranchAdminRecord[] }>(`/super/branches/${id}/admins`),
  assignAdmin: (id: string, user_id: string) =>
    api.post<{ message: string }>(`/super/branches/${id}/admins`, { user_id }),
  removeAdmin: (branchId: string, userId: string) =>
    api.delete(`/super/branches/${branchId}/admins/${userId}`),
};

export const staffApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<AdminUser>>("/super/admin/", { params }),
  get: (id: string) => api.get<AdminUser>(`/super/admin/${id}`),
  create: (data: { email: string; phone: string; password: string; first_name: string; last_name: string; is_active?: boolean }) =>
    api.post<{ message: string; data: AdminUser }>("/super/admin/", data),
  update: (id: string, data: Partial<{ email: string; phone: string; first_name: string; last_name: string; is_active: boolean; password: string }>) =>
    api.patch<AdminUser>(`/super/admin/${id}`, data),
  delete: (id: string) => api.delete(`/super/admin/${id}`),
};

export const adminsApi = staffApi;

export const feeCategoriesApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<FeeCategory>>("/super/finance/categories", { params }),
  get: (id: string) => api.get<FeeCategory>(`/super/finance/categories/${id}`),
  create: (data: { name: string; description?: string }) =>
    api.post<FeeCategory>("/super/finance/categories", data),
  update: (id: string, data: Partial<{ name: string; description: string; is_active: boolean }>) =>
    api.patch<FeeCategory>(`/super/finance/categories/${id}`, data),
  delete: (id: string) => api.delete(`/super/finance/categories/${id}`),
};

export const feeStructuresApi = {
  list: (params?: { page?: number; limit?: number; branch_id?: string; category?: string }) =>
    api.get<PaginatedResponse<FeeStructure>>("/super/finance/structures", { params }),
  get: (id: string) => api.get<FeeStructureWithItems>(`/super/finance/structures/${id}`),
  create: (data: { branch_id: string; category: string; name: string }) =>
    api.post<FeeStructure>("/super/finance/structures", data),
  update: (id: string, data: Partial<{ name: string; is_active: boolean }>) =>
    api.patch<FeeStructure>(`/super/finance/structures/${id}`, data),
  delete: (id: string) => api.delete(`/super/finance/structures/${id}`),
  getItems: (structureId: string) =>
    api.get<PaginatedResponse<FeeStructureItem>>(`/super/finance/structures/${structureId}/items`),
  addItem: (structureId: string, data: { fee_category_id: string; amount: number }) =>
    api.post<FeeStructureItem>(`/super/finance/structures/${structureId}/items`, data),
  updateItem: (structureId: string, itemId: string, data: { amount: number }) =>
    api.patch<FeeStructureItem>(`/super/finance/structures/${structureId}/items/${itemId}`, data),
  deleteItem: (structureId: string, itemId: string) =>
    api.delete(`/super/finance/structures/${structureId}/items/${itemId}`),
};

export interface SubjectPayload {
  code: string;
  name: string;
  description?: string;
  is_elective?: boolean;
  class_level_id?: string;
  branch_id?: string;
}

export const subjectsApi = {
  list: (params?: { page?: number; limit?: number; class_level_id?: string; branch_id?: string }) =>
    api.get<PaginatedResponse<Subject>>("/admin/subjects/", { params }),
  get: (id: string) => api.get<Subject>(`/admin/subjects/${id}`),
  create: (data: SubjectPayload) => api.post<Subject>("/admin/subjects/", data),
  update: (id: string, data: Partial<SubjectPayload>) => api.patch<Subject>(`/admin/subjects/${id}`, data),
  delete: (id: string) => api.delete(`/admin/subjects/${id}`),
};

export const teacherAssignmentsApi = {
  getSubjects: (teacherId: string) =>
    api.get<import("./types").TeacherSubjectAssignment[]>(`/admin/teachers/${teacherId}/subjects`),
  assignSubjects: (teacherId: string, subject_offering_ids: string[]) =>
    api.post(`/admin/teachers/${teacherId}/subjects`, { subject_offering_ids }),
  removeSubject: (teacherId: string, offeringId: string) =>
    api.delete(`/admin/teachers/${teacherId}/subjects/${offeringId}`),
  getClasses: (teacherId: string) =>
    api.get<import("./types").TeacherClassAssignment[]>(`/admin/teachers/${teacherId}/classes`),
  assignClasses: (teacherId: string, class_arm_ids: string[]) =>
    api.post(`/admin/teachers/${teacherId}/classes`, { class_arm_ids }),
  removeClass: (teacherId: string, armId: string) =>
    api.delete(`/admin/teachers/${teacherId}/classes/${armId}`),
};

export interface StudentPayload {
  first_name: string;
  last_name: string;
  middle_name?: string;
  gender?: string;
  date_of_birth?: string;
  email?: string;
  phone?: string;
  address?: string;
  blood_group?: string;
  medical_information?: string;
  emergency_contacts?: { name: string; phone: string; relationship?: string; address?: string }[];
}

export const studentsApi = {
  list: (params?: { page?: number; limit?: number; status?: string; class_arm_id?: string }) =>
    api.get<PaginatedResponse<Student>>("/admin/users/students", { params }),
  get: (id: string) => api.get<StudentDetail>(`/admin/users/students/${id}`),
  create: (data: StudentPayload) =>
    api.post<{ message: string; data: CreatedStudent }>("/admin/users/students", data),
  update: (id: string, data: Partial<StudentPayload> & { status?: string }) =>
    api.patch<{ message: string }>(`/admin/users/students/${id}`, data),
  delete: (id: string) => api.delete(`/admin/users/students/${id}`),
  resetPassword: (id: string) =>
    api.patch<{ message: string }>(`/admin/users/students/${id}/reset-password`),
  uploadPassport: (id: string, firstName: string, file: File) =>
    api.patch<{ message: string }>(
      `/admin/users/students/${id}`,
      passportForm(file, "first_name", firstName)
    ),
};

export interface TeacherPayload {
  email: string;
  phone: string;
  first_name: string;
  last_name: string;
  qualification?: string;
  specialization?: string;
  gender?: string;
  date_of_birth?: string;
  address?: string;
  department?: string;
  date_employed?: string;
}

export const teachersApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Teacher>>("/admin/users/teachers", { params }),
  get: (id: string) => api.get<Teacher>(`/admin/users/teachers/${id}`),
  create: (data: TeacherPayload) =>
    api.post<{ message: string; data: CreatedTeacher }>("/admin/users/teachers", data),
  update: (id: string, data: Partial<TeacherPayload> & { is_active?: boolean; status?: string }) =>
    api.patch<{ message: string }>(`/admin/users/teachers/${id}`, data),
  delete: (id: string) => api.delete(`/admin/users/teachers/${id}`),
  resetPassword: (id: string) =>
    api.patch<{ message: string }>(`/admin/users/teachers/${id}/reset-password`),
  uploadPassport: (id: string, firstName: string, file: File) =>
    api.patch<{ message: string }>(
      `/admin/users/teachers/${id}`,
      passportForm(file, "first_name", firstName)
    ),
};

export interface ParentPayload {
  first_name: string;
  last_name: string;
  phone?: string;
  alternate_phone?: string;
  email?: string;
  occupation?: string;
  address?: string;
  is_active?: boolean;
}

export const parentsApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<Parent>>("/admin/parents/", { params }),
  get: (id: string) => api.get<Parent>(`/admin/parents/${id}`),
  create: (data: ParentPayload) => api.post<Parent>("/admin/parents/", data),
  update: (id: string, data: Partial<ParentPayload>) => api.patch<Parent>(`/admin/parents/${id}`, data),
  delete: (id: string) => api.delete(`/admin/parents/${id}`),
  uploadPassport: (id: string, firstName: string, file: File) =>
    api.patch<Parent>(`/admin/parents/${id}`, passportForm(file, "first_name", firstName)),
};

export const sessionsApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<PaginatedResponse<AcademicSession>>("/admin/sessions", { params }),
  get: (id: string) => api.get<SessionWithTerms>(`/admin/sessions/${id}`),
  create: (data: { name?: string; start_date: string; end_date: string }) =>
    api.post<{ message: string; data: AcademicSession }>("/admin/sessions", data),
  update: (id: string, data: Partial<{ name: string; start_date: string; end_date: string; is_active: boolean; is_locked: boolean }>) =>
    api.patch(`/admin/sessions/${id}`, data),
  activate: (id: string) => api.patch(`/admin/sessions/${id}`, { is_active: true }),
  lock: (id: string) => api.patch(`/admin/sessions/${id}`, { is_locked: true }),
  delete: (id: string) => api.delete(`/admin/sessions/${id}`),
};

export interface EnrollmentPayload {
  student_id: string;
  class_arm_id: string;
  session_id: string;
  term_id?: string;
  enrollment_date?: string;
}

export const enrollmentsApi = {
  list: (params?: { page?: number; limit?: number; student_id?: string; class_arm_id?: string; session_id?: string; status?: string }) =>
    api.get<PaginatedResponse<Enrollment>>("/admin/enrollments", { params }),
  get: (id: string) => api.get<Enrollment>(`/admin/enrollments/${id}`),
  create: (data: EnrollmentPayload) => api.post<Enrollment>("/admin/enrollments", data),
  update: (id: string, data: Partial<{ class_arm_id: string; term_id: string; status: string; enrollment_date: string }>) =>
    api.patch<Enrollment>(`/admin/enrollments/${id}`, data),
  withdraw: (id: string) => api.delete<{ message: string }>(`/admin/enrollments/${id}`),
};

export interface TimetableEntryPayload {
  subject_id: string;
  teacher_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string;
}

export const timetablesApi = {
  get: (params: { class_arm_id: string; session_id?: string }) =>
    api.get<TimetableResponse>("/admin/timetables", { params }),
  create: (data: { class_arm_id: string; session_id: string; entries?: TimetableEntryPayload[] }) =>
    api.post<TimetableResponse>("/admin/timetables", data),
  addEntries: (timetableId: string, entries: TimetableEntryPayload[]) =>
    api.post<TimetableEntry[]>(`/admin/timetables/${timetableId}/entries`, { entries }),
  updateEntry: (entryId: string, data: Partial<TimetableEntryPayload>) =>
    api.patch<TimetableEntry>(`/admin/timetables/entries/${entryId}`, data),
  deleteEntry: (entryId: string) => api.delete<{ message: string }>(`/admin/timetables/entries/${entryId}`),
  delete: (timetableId: string) => api.delete<{ message: string }>(`/admin/timetables/${timetableId}`),
};

export interface AnnouncementPayload {
  title: string;
  content: string;
  audience?: AnnouncementAudience;
  is_published?: boolean;
  branch_id?: string | null;
  publish_at?: string | null;
  expires_at?: string | null;
}

export const announcementsApi = {
  list: (params?: { page?: number; limit?: number; branch_id?: string; audience?: string; is_published?: boolean }) =>
    api.get<PaginatedResponse<Announcement>>("/admin/announcements/", { params }),
  get: (id: string) => api.get<Announcement>(`/admin/announcements/${id}`),
  create: (data: AnnouncementPayload) => api.post<Announcement>("/admin/announcements/", data),
  update: (id: string, data: Partial<AnnouncementPayload>) =>
    api.patch<Announcement>(`/admin/announcements/${id}`, data),
  delete: (id: string) => api.delete<{ message: string }>(`/admin/announcements/${id}`),
};

export const reportsApi = {
  students: (params?: { class_arm_id?: string; status?: string; search?: string }) =>
    api.get<{ total: number; data: StudentReportRow[] }>("/admin/reports/students", { params }),
  attendance: (params?: { class_arm_id?: string; term_id?: string; from?: string; to?: string }) =>
    api.get<{ data: AttendanceReportRow[] }>("/admin/reports/attendance", { params }),
  finance: (params?: { term_id?: string; status?: string; class_arm_id?: string }) =>
    api.get<{ summary: { total_billed: number; total_collected: number; total_outstanding: number }; data: FinanceReportRow[] }>("/admin/reports/finance", { params }),
  academic: (params?: { term_id?: string; class_arm_id?: string; subject_id?: string }) =>
    api.get<{ data: AcademicReportRow[] }>("/admin/reports/academic", { params }),
  teachers: () => api.get<{ data: TeacherReportRow[] }>("/admin/reports/teachers"),
};

export const classesApi = {
  getLevels: () => api.get<import("./types").ClassLevel[]>("/admin/classes/levels"),
  createLevel: (data: { school_section: string; name: string; category: string; sort_order?: number }) =>
    api.post<import("./types").ClassLevel>("/admin/classes/levels", data),
  updateLevel: (id: string, data: Partial<{ school_section: string; name: string; category: string; sort_order: number }>) =>
    api.patch<import("./types").ClassLevel>(`/admin/classes/levels/${id}`, data),
  deleteLevel: (id: string) => api.delete<{ message: string }>(`/admin/classes/levels/${id}`),

  getArms: (level_id?: string) =>
    api.get<import("./types").ClassArm[]>("/admin/classes/arms", { params: level_id ? { level_id } : undefined }),
  createArm: (data: { level_id: string; name: string; capacity?: number; is_active?: boolean }) =>
    api.post<import("./types").ClassArm>("/admin/classes/arms", data),
  updateArm: (id: string, data: Partial<{ name: string; capacity: number; is_active: boolean }>) =>
    api.patch<import("./types").ClassArm>(`/admin/classes/arms/${id}`, data),
  deleteArm: (id: string) => api.delete<{ message: string }>(`/admin/classes/arms/${id}`),
};

export const subjectOfferingsApi = {
  list: (params?: { class_arm_id?: string; session_id?: string }) =>
    api.get<import("./types").SubjectOffering[]>("/admin/subjects/offerings", { params }),
  get: (id: string) => api.get<import("./types").SubjectOffering>(`/admin/subjects/offerings/${id}`),
  create: (data: { subject_id: string; class_arm_id: string; session_id: string; is_compulsory?: boolean }) =>
    api.post<import("./types").SubjectOffering>("/admin/subjects/offerings", data),
  update: (id: string, data: { is_compulsory: boolean }) =>
    api.patch<import("./types").SubjectOffering>(`/admin/subjects/offerings/${id}`, data),
  remove: (id: string) => api.delete<{ message: string }>(`/admin/subjects/offerings/${id}`),
};

export const parentStudentsApi = {
  children: (parentId: string) =>
    api.get<import("./types").ParentChild[]>(`/admin/parents/${parentId}/students`),
  link: (parentId: string, data: { student_id: string; relationship?: string; is_primary?: boolean }) =>
    api.post(`/admin/parents/${parentId}/students`, data),
  unlink: (parentId: string, studentId: string) =>
    api.delete<{ message: string }>(`/admin/parents/${parentId}/students/${studentId}`),
};

export const paymentsApi = {
  list: (params?: { page?: number; limit?: number; status?: string; term_id?: string }) =>
    api.get<PaginatedResponse<import("./types").Payment>>("/admin/finance/payments", { params }),
  approve: (id: string) =>
    api.post<{ message: string; data: import("./types").Payment }>(`/admin/finance/payments/${id}/approve`),
  reject: (id: string) =>
    api.post<{ message: string; data: import("./types").Payment }>(`/admin/finance/payments/${id}/reject`),
};

export const adminBranchesApi = {
  myBranches: () => api.get<Branch[]>("/admin/branches/my"),
  update: (id: string, data: Partial<{ name: string; address: string; city: string; state: string; phone: string; email: string }>) =>
    api.patch<Branch>(`/admin/branches/${id}`, data),
};
