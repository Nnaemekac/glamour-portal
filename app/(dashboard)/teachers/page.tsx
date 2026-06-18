"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Users, Pencil, UserX, ChevronLeft, ChevronRight, Copy, Check, Layers, X } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import { teachersApi, teacherAssignmentsApi, classesApi } from "@/lib/api";
import { Teacher, Pagination, TeacherSubjectAssignment, TeacherClassAssignment, ClassArm } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

const createSchema = z.object({
  first_name: z.string().min(1, "Required"),
  last_name: z.string().min(1, "Required"),
  email: z.string().min(1, "Required"),
  phone: z.string().min(7, "Required"),
  qualification: z.string().optional(),
  specialization: z.string().optional(),
});

const updateSchema = z.object({
  first_name: z.string().min(1).optional(),
  last_name: z.string().min(1).optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  qualification: z.string().optional(),
  specialization: z.string().optional(),
});

type CreateForm = z.infer<typeof createSchema>;
type UpdateForm = z.infer<typeof updateSchema>;

export default function TeachersPage() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editTeacher, setEditTeacher] = useState<Teacher | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [defaultPassword, setDefaultPassword] = useState<string | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [assignTeacher, setAssignTeacher] = useState<Teacher | null>(null);
  const [assignTab, setAssignTab] = useState<"subjects" | "classes">("subjects");
  const [assignSubjects, setAssignSubjects] = useState<TeacherSubjectAssignment[]>([]);
  const [assignClasses, setAssignClasses] = useState<TeacherClassAssignment[]>([]);
  const [allArms, setAllArms] = useState<ClassArm[]>([]);
  const [assignLoading, setAssignLoading] = useState(false);
  const [selectedArmId, setSelectedArmId] = useState("");
  const [addingArm, setAddingArm] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const createForm = useForm<CreateForm>({ resolver: zodResolver(createSchema) });
  const updateForm = useForm<UpdateForm>({ resolver: zodResolver(updateSchema) });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await teachersApi.list({ page, limit: 20 });
      setTeachers(res.data.data);
      setPagination(res.data.pagination);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load teachers");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? teachers.filter((t) => {
        const q = search.toLowerCase();
        return (
          t.first_name.toLowerCase().includes(q) ||
          t.last_name.toLowerCase().includes(q) ||
          t.employee_number.toLowerCase().includes(q) ||
          (t.email ?? "").toLowerCase().includes(q)
        );
      })
    : teachers;

  async function onCreate(data: CreateForm) {
    setSubmitting(true);
    try {
      const res = await teachersApi.create(data);
      setDefaultPassword(res.data.default_password);
      setCreateOpen(false);
      createForm.reset();
      setPasswordModalOpen(true);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to create teacher");
    } finally {
      setSubmitting(false);
    }
  }

  async function onUpdate(data: UpdateForm) {
    if (!editTeacher) return;
    setSubmitting(true);
    try {
      await teachersApi.update(editTeacher.id, data);
      toast.success("Teacher updated");
      setEditTeacher(null);
      updateForm.reset();
      load();
    } catch {
      toast.error("Failed to update teacher");
    } finally {
      setSubmitting(false);
    }
  }

  function onDeactivate(id: string) {
    setConfirmState({
      title: "Deactivate teacher",
      description: "This teacher will lose access to the system.",
      onConfirm: async () => {
        setConfirmState(null);
        try { await teachersApi.delete(id); toast.success("Teacher deactivated"); load(); }
        catch { toast.error("Failed to deactivate"); }
      },
    });
  }

  async function openAssign(t: Teacher) {
    setAssignTeacher(t);
    setAssignTab("subjects");
    setSelectedArmId("");
    setAssignLoading(true);
    try {
      const [subRes, clsRes, armsRes] = await Promise.all([
        teacherAssignmentsApi.getSubjects(t.id),
        teacherAssignmentsApi.getClasses(t.id),
        classesApi.getArms(),
      ]);
      setAssignSubjects(subRes.data);
      setAssignClasses(clsRes.data);
      setAllArms(armsRes.data);
    } catch {
      toast.error("Failed to load assignments");
    } finally {
      setAssignLoading(false);
    }
  }

  async function addClassArm() {
    if (!assignTeacher || !selectedArmId) return;
    setAddingArm(true);
    try {
      await teacherAssignmentsApi.assignClasses(assignTeacher.id, [selectedArmId]);
      toast.success("Class arm assigned");
      setSelectedArmId("");
      const res = await teacherAssignmentsApi.getClasses(assignTeacher.id);
      setAssignClasses(res.data);
    } catch {
      toast.error("Failed to assign class arm");
    } finally {
      setAddingArm(false); }
  }

  async function removeClassArm(armId: string) {
    if (!assignTeacher) return;
    try {
      await teacherAssignmentsApi.removeClass(assignTeacher.id, armId);
      toast.success("Class arm removed");
      const res = await teacherAssignmentsApi.getClasses(assignTeacher.id);
      setAssignClasses(res.data);
    } catch {
      toast.error("Failed to remove class arm");
    }
  }

  function openEdit(t: Teacher) {
    setEditTeacher(t);
    updateForm.reset({
      first_name: t.first_name,
      last_name: t.last_name,
      email: t.email ?? "",
      phone: t.phone ?? "",
      qualification: t.qualification ?? "",
      specialization: t.specialization ?? "",
    });
  }

  function copyPassword() {
    navigator.clipboard.writeText(defaultPassword ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Teachers" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search name, email or employee no."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-72 placeholder-[#9CA3AF]"
            />
          </div>
          <Button onClick={() => { setCreateOpen(true); createForm.reset(); }}>
            <Plus size={14} /> Add teacher
          </Button>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} teachers</span>
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No teachers found"
              description={search ? "Try a different name or employee number." : "Add your first teacher to get started."}
              action={!search ? { label: "Add teacher", onClick: () => { setCreateOpen(true); createForm.reset(); } } : undefined}
            />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Employee No.</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Qualification</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Specialization</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((t) => (
                  <tr key={t.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-medium text-[#111827]">{t.first_name} {t.last_name}</p>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5">{t.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{t.employee_number}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{t.qualification ?? <span className="text-[#D1D5DB]">—</span>}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{t.specialization ?? <span className="text-[#D1D5DB]">—</span>}</td>
                    <td className="px-5 py-3.5">
                      <Badge status={t.is_active ? "ACTIVE" : "INACTIVE"}>{t.is_active ? "Active" : "Inactive"}</Badge>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openAssign(t)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Assignments">
                          <Layers size={13} />
                        </button>
                        <button onClick={() => openEdit(t)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors">
                          <Pencil size={13} />
                        </button>
                        <button onClick={() => onDeactivate(t.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors">
                          <UserX size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {pagination.pages > 1 && (
            <div className="px-5 py-3.5 border-t border-[#F3F4F6] flex items-center justify-between">
              <span className="text-[12px] text-[#9CA3AF]">Page {page} of {pagination.pages}</span>
              <div className="flex items-center gap-1.5">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed">
                  <ChevronLeft size={14} />
                </button>
                <button onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="p-1.5 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed">
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </motion.div>
      </main>

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); createForm.reset(); }} title="Add teacher">
        <form onSubmit={createForm.handleSubmit(onCreate)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" placeholder="Ngozi" error={createForm.formState.errors.first_name?.message} {...createForm.register("first_name")} />
            <Input label="Last name" placeholder="Eze" error={createForm.formState.errors.last_name?.message} {...createForm.register("last_name")} />
          </div>
          <Input label="Email" type="email" placeholder="teacher@glamour.ng" error={createForm.formState.errors.email?.message} {...createForm.register("email")} />
          <Input label="Phone" placeholder="08012345678" error={createForm.formState.errors.phone?.message} {...createForm.register("phone")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Qualification" placeholder="B.Ed Mathematics" {...createForm.register("qualification")} />
            <Input label="Specialization" placeholder="Mathematics" {...createForm.register("specialization")} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setCreateOpen(false); createForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create teacher</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editTeacher} onClose={() => { setEditTeacher(null); updateForm.reset(); }} title="Edit teacher">
        <form onSubmit={updateForm.handleSubmit(onUpdate)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" {...updateForm.register("first_name")} />
            <Input label="Last name" {...updateForm.register("last_name")} />
          </div>
          <Input label="Email" type="email" {...updateForm.register("email")} />
          <Input label="Phone" {...updateForm.register("phone")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Qualification" {...updateForm.register("qualification")} />
            <Input label="Specialization" {...updateForm.register("specialization")} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setEditTeacher(null); updateForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save changes</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!assignTeacher}
        onClose={() => { setAssignTeacher(null); setAssignSubjects([]); setAssignClasses([]); }}
        title={assignTeacher ? `${assignTeacher.first_name} ${assignTeacher.last_name} — Assignments` : "Assignments"}
      >
        <div className="space-y-4">
          <div className="flex bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-0.5 gap-0.5 w-fit">
            {(["subjects", "classes"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setAssignTab(tab)}
                className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors capitalize ${
                  assignTab === tab ? "bg-[#111827] text-white" : "text-[#6B7280] hover:text-[#374151]"
                }`}
              >
                {tab === "subjects" ? "Subjects" : "Class Arms"}
              </button>
            ))}
          </div>

          {assignLoading ? (
            <div className="py-10 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : assignTab === "subjects" ? (
            <div className="space-y-1">
              {assignSubjects.length === 0 ? (
                <p className="text-[13px] text-[#9CA3AF] text-center py-8">No subjects assigned</p>
              ) : (
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-[#F3F4F6]">
                      <th className="text-left py-2 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subject</th>
                      <th className="text-left py-2 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                      <th className="text-left py-2 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Level</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignSubjects.map((s) => (
                      <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0">
                        <td className="py-2.5">
                          <p className="text-[13px] font-medium text-[#111827]">{s.subject_name}</p>
                          <p className="text-[11px] font-mono text-[#9CA3AF]">{s.subject_code}</p>
                        </td>
                        <td className="py-2.5 text-[13px] text-[#374151]">{s.class_arm_name}</td>
                        <td className="py-2.5 text-[13px] text-[#374151]">{s.level_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="text-[11px] text-[#9CA3AF] pt-1">Subject assignments are managed through subject offerings.</p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex gap-2">
                <select
                  value={selectedArmId}
                  onChange={(e) => setSelectedArmId(e.target.value)}
                  className="flex-1 text-[13px] border border-[#E5E7EB] rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] text-[#374151]"
                >
                  <option value="">Select class arm…</option>
                  {allArms
                    .filter((a) => !assignClasses.some((c) => c.class_arm_id === a.id))
                    .map((a) => (
                      <option key={a.id} value={a.id}>{a.level_name} — {a.name}</option>
                    ))}
                </select>
                <button
                  onClick={addClassArm}
                  disabled={!selectedArmId || addingArm}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-[#111827] text-white hover:bg-[#1f2937] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {addingArm ? <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Plus size={13} />}
                  Add
                </button>
              </div>
              {assignClasses.length === 0 ? (
                <p className="text-[13px] text-[#9CA3AF] text-center py-6">No class arms assigned as form master</p>
              ) : (
                <div className="space-y-1.5">
                  {assignClasses.map((c) => (
                    <div key={c.id} className="flex items-center justify-between px-3 py-2.5 border border-[#E5E7EB] rounded-lg">
                      <div>
                        <p className="text-[13px] font-medium text-[#111827]">{c.level_name} — {c.class_arm_name}</p>
                        <p className="text-[11px] text-[#9CA3AF] mt-0.5">{c.school_section} · {c.branch_name}</p>
                      </div>
                      <button
                        onClick={() => removeClassArm(c.class_arm_id)}
                        className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"
                      >
                        <X size={13} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </Modal>

      <Modal open={passwordModalOpen} onClose={() => setPasswordModalOpen(false)} title="Teacher created" size="sm">
        <div className="space-y-4">
          <p className="text-[13px] text-[#6B7280]">
            Share the default password with the new teacher. They should change it on first login.
          </p>
          <div className="flex items-center gap-2 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg px-4 py-3">
            <code className="flex-1 text-[13px] font-mono text-[#111827]">{defaultPassword}</code>
            <button onClick={copyPassword} className="text-[#9CA3AF] hover:text-[#374151] transition-colors">
              {copied ? <Check size={14} className="text-[#16A34A]" /> : <Copy size={14} />}
            </button>
          </div>
          <Button onClick={() => setPasswordModalOpen(false)} className="w-full">Done</Button>
        </div>
      </Modal>
      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description}
        onConfirm={confirmState?.onConfirm ?? (() => {})}
      />
    </div>
  );
}
