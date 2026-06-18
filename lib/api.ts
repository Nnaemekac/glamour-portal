import axios from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api";

export const api = axios.create({
  baseURL: BASE_URL,
  headers: { "Content-Type": "application/json" },
});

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

export const superAuthApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; role: string }>("/super/auth/login", { email, password }),
  logout: () => api.post("/super/auth/logout"),
};

export const adminAuthApi = {
  login: (email: string, password: string) =>
    api.post<{ token: string; admin: import("./types").AdminProfile }>("/admin/auth/login", { email, password }),
  me: () => api.get<import("./types").AdminProfile>("/admin/auth/me"),
  logout: () => api.post("/admin/auth/logout"),
};

export const analyticsApi = {
  overview: () => api.get<import("./types").AnalyticsOverview>("/super/analytics/overview"),
  perBranch: (branch_id?: string) =>
    api.get<import("./types").BranchAnalytics[]>("/super/analytics/branches", {
      params: branch_id ? { branch_id } : undefined,
    }),
  subscriptions: () => api.get("/super/analytics/subscriptions"),
};

export const branchesApi = {
  list: (params?: { page?: number; limit?: number; is_active?: boolean }) =>
    api.get<import("./types").PaginatedResponse<import("./types").Branch>>("/super/branches/", { params }),
  get: (id: string) => api.get<import("./types").Branch>(`/super/branches/${id}`),
  create: (data: { name: string; address?: string; city?: string; state?: string; phone?: string; email?: string }) =>
    api.post<import("./types").Branch>("/super/branches/", data),
  update: (id: string, data: Partial<{ name: string; address: string; city: string; state: string; phone: string; email: string; is_active: boolean }>) =>
    api.patch<import("./types").Branch>(`/super/branches/${id}`, data),
  delete: (id: string) => api.delete(`/super/branches/${id}`),
  getAdmins: (id: string) => api.get<{ data: import("./types").BranchAdminRecord[] }>(`/super/branches/${id}/admins`),
  assignAdmin: (id: string, user_id: string) =>
    api.post<{ message: string }>(`/super/branches/${id}/admins`, { user_id }),
  removeAdmin: (branchId: string, userId: string) =>
    api.delete(`/super/branches/${branchId}/admins/${userId}`),
};

export const adminsApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<import("./types").PaginatedResponse<import("./types").AdminUser>>("/super/admin/", { params }),
  get: (id: string) => api.get<import("./types").AdminUser>(`/super/admin/${id}`),
  create: (data: { email: string; phone: string; password: string; first_name: string; last_name: string }) =>
    api.post<{ message: string; data: import("./types").AdminUser }>("/super/admin/", data),
  update: (id: string, data: Partial<{ email: string; phone: string; first_name: string; last_name: string; is_active: boolean; password: string }>) =>
    api.patch<import("./types").AdminUser>(`/super/admin/${id}`, data),
  delete: (id: string) => api.delete(`/super/admin/${id}`),
};

export const feeCategoriesApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<import("./types").PaginatedResponse<import("./types").FeeCategory>>("/super/finance/categories", { params }),
  create: (data: { name: string; description?: string }) =>
    api.post<import("./types").FeeCategory>("/super/finance/categories", data),
  update: (id: string, data: Partial<{ name: string; description: string; is_active: boolean }>) =>
    api.patch<import("./types").FeeCategory>(`/super/finance/categories/${id}`, data),
  delete: (id: string) => api.delete(`/super/finance/categories/${id}`),
};

export const feeStructuresApi = {
  list: (params?: { page?: number; limit?: number; branch_id?: string; category?: string }) =>
    api.get<import("./types").PaginatedResponse<import("./types").FeeStructure>>("/super/finance/structures", { params }),
  get: (id: string) => api.get<import("./types").FeeStructureWithItems>(`/super/finance/structures/${id}`),
  create: (data: { branch_id: string; category: string; name: string }) =>
    api.post<import("./types").FeeStructure>("/super/finance/structures", data),
  update: (id: string, data: Partial<{ name: string; is_active: boolean }>) =>
    api.patch<import("./types").FeeStructure>(`/super/finance/structures/${id}`, data),
  delete: (id: string) => api.delete(`/super/finance/structures/${id}`),
  getItems: (structureId: string) =>
    api.get<import("./types").PaginatedResponse<import("./types").FeeStructureItem>>(`/super/finance/structures/${structureId}/items`),
  addItem: (structureId: string, data: { fee_category_id: string; amount: number }) =>
    api.post<import("./types").FeeStructureItem>(`/super/finance/structures/${structureId}/items`, data),
  updateItem: (structureId: string, itemId: string, data: { amount: number }) =>
    api.patch<import("./types").FeeStructureItem>(`/super/finance/structures/${structureId}/items/${itemId}`, data),
  deleteItem: (structureId: string, itemId: string) =>
    api.delete(`/super/finance/structures/${structureId}/items/${itemId}`),
};

export const subjectsApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<import("./types").PaginatedResponse<import("./types").Subject>>("/admin/subjects/", { params }),
  create: (data: { code: string; name: string; description?: string; is_elective?: boolean }) =>
    api.post<import("./types").Subject>("/admin/subjects/", data),
  update: (id: string, data: Partial<{ code: string; name: string; description: string; is_elective: boolean }>) =>
    api.patch<import("./types").Subject>(`/admin/subjects/${id}`, data),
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

export const adminBranchesApi = {
  myBranches: () => api.get<import("./types").Branch[]>("/admin/branches/my"),
  update: (id: string, data: Partial<{ name: string; address: string; city: string; state: string; phone: string; email: string }>) =>
    api.patch<import("./types").Branch>(`/admin/branches/${id}`, data),
};

export const studentsApi = {
  list: (params?: { page?: number; limit?: number; status?: string; class_arm_id?: string }) =>
    api.get<import("./types").PaginatedResponse<import("./types").Student>>("/admin/users/students", { params }),
  get: (id: string) => api.get<import("./types").Student>(`/admin/users/students/${id}`),
  create: (data: {
    first_name: string;
    last_name: string;
    middle_name?: string;
    gender?: string;
    date_of_birth?: string;
    email?: string;
    phone?: string;
    medical_information?: string;
  }) => api.post<{ message: string; data: import("./types").Student }>("/admin/users/students", data),
  update: (id: string, data: Partial<import("./types").Student>) =>
    api.patch(`/admin/users/students/${id}`, data),
  delete: (id: string) => api.delete(`/admin/users/students/${id}`),
};

export const teachersApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<import("./types").PaginatedResponse<import("./types").Teacher>>("/admin/users/teachers", { params }),
  get: (id: string) => api.get<import("./types").Teacher>(`/admin/users/teachers/${id}`),
  create: (data: {
    email: string;
    phone: string;
    first_name: string;
    last_name: string;
    qualification?: string;
    specialization?: string;
  }) => api.post<{ message: string; data: import("./types").Teacher; default_password: string }>("/admin/users/teachers", data),
  update: (id: string, data: Partial<import("./types").Teacher>) =>
    api.patch(`/admin/users/teachers/${id}`, data),
  delete: (id: string) => api.delete(`/admin/users/teachers/${id}`),
};

export const classesApi = {
  getLevels: () => api.get<import("./types").ClassLevel[]>("/admin/classes/levels"),
  createLevel: (data: { school_section: string; name: string; category: string; sort_order?: number }) =>
    api.post<import("./types").ClassLevel>("/admin/classes/levels", data),
  updateLevel: (id: string, data: Partial<import("./types").ClassLevel>) =>
    api.patch(`/admin/classes/levels/${id}`, data),
  deleteLevel: (id: string) => api.delete(`/admin/classes/levels/${id}`),

  getArms: (level_id?: string) =>
    api.get<import("./types").ClassArm[]>("/admin/classes/arms", { params: level_id ? { level_id } : undefined }),
  createArm: (data: { level_id: string; name: string; capacity?: number; is_active?: boolean }) =>
    api.post<import("./types").ClassArm>("/admin/classes/arms", data),
  updateArm: (id: string, data: Partial<{ name: string; capacity: number; is_active: boolean }>) =>
    api.patch(`/admin/classes/arms/${id}`, data),
  deleteArm: (id: string) => api.delete(`/admin/classes/arms/${id}`),

  getEnrollments: (params?: { page?: number; limit?: number; class_arm_id?: string; status?: string }) =>
    api.get<import("./types").PaginatedResponse<import("./types").Enrollment>>("/admin/classes/enrollments", { params }),
  createEnrollment: (data: { student_id: string; class_arm_id: string }) =>
    api.post<import("./types").Enrollment>("/admin/classes/enrollments", data),
  updateEnrollment: (id: string, data: { status?: string; class_arm_id?: string }) =>
    api.patch(`/admin/classes/enrollments/${id}`, data),
};

export const sessionsApi = {
  list: (params?: { page?: number; limit?: number }) =>
    api.get<import("./types").PaginatedResponse<import("./types").AcademicSession>>("/admin/sessions", { params }),
  get: (id: string) => api.get<import("./types").SessionWithTerms>(`/admin/sessions/${id}`),
  create: (data: { name?: string; start_date: string; end_date: string }) =>
    api.post<{ message: string; data: import("./types").AcademicSession }>("/admin/sessions", data),
  update: (id: string, data: Partial<{ name: string; start_date: string; end_date: string; is_active: boolean; is_locked: boolean }>) =>
    api.patch(`/admin/sessions/${id}`, data),
  activate: (id: string) => api.patch(`/admin/sessions/${id}`, { is_active: true }),
  lock: (id: string) => api.patch(`/admin/sessions/${id}`, { is_locked: true }),
  delete: (id: string) => api.delete(`/admin/sessions/${id}`),
};

export const paymentsApi = {
  list: (params?: { page?: number; limit?: number; status?: string; term_id?: string }) =>
    api.get<import("./types").PaginatedResponse<import("./types").Payment>>("/admin/finance/payments", { params }),
  approve: (id: string) => api.post<{ message: string; data: import("./types").Payment }>(`/admin/finance/payments/${id}/approve`),
  reject: (id: string) => api.post<{ message: string; data: import("./types").Payment }>(`/admin/finance/payments/${id}/reject`),
};

export const reportsApi = {
  students: (params?: { class_arm_id?: string; status?: string; search?: string }) =>
    api.get<{ total: number; data: import("./types").StudentReportRow[] }>("/admin/reports/students", { params }),
  attendance: (params?: { class_arm_id?: string; term_id?: string; from?: string; to?: string }) =>
    api.get<{ data: import("./types").AttendanceReportRow[] }>("/admin/reports/attendance", { params }),
  finance: (params?: { term_id?: string; status?: string; class_arm_id?: string }) =>
    api.get<{ summary: { total_billed: number; total_collected: number; total_outstanding: number }; data: import("./types").FinanceReportRow[] }>("/admin/reports/finance", { params }),
  academic: (params?: { term_id?: string; class_arm_id?: string; subject_id?: string }) =>
    api.get<{ data: import("./types").AcademicReportRow[] }>("/admin/reports/academic", { params }),
  teachers: () => api.get<{ data: import("./types").TeacherReportRow[] }>("/admin/reports/teachers"),
};
