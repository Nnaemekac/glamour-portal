"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, GraduationCap, Pencil, Trash2, ChevronLeft, ChevronRight, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import { studentsApi } from "@/lib/api";
import { Student, Pagination } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

const schema = z.object({
  first_name: z.string().min(1, "Required"),
  last_name: z.string().min(1, "Required"),
  middle_name: z.string().optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  medical_information: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Graduated", value: "GRADUATED" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
];

const GENDER_OPTIONS = [
  { label: "Male", value: "Male" },
  { label: "Female", value: "Female" },
];

export default function StudentsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentsApi.list({ page, limit: 20, status: statusFilter || undefined });
      setStudents(res.data.data);
      setPagination(res.data.pagination);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load students");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? students.filter((s) => {
        const q = search.toLowerCase();
        return (
          s.first_name.toLowerCase().includes(q) ||
          s.last_name.toLowerCase().includes(q) ||
          s.admission_number.toLowerCase().includes(q)
        );
      })
    : students;

  function openCreate() {
    setEditStudent(null);
    reset({});
    setModalOpen(true);
  }

  function openEdit(s: Student) {
    setEditStudent(s);
    reset({
      first_name: s.first_name,
      last_name: s.last_name,
      middle_name: s.middle_name ?? "",
      gender: s.gender ?? "",
      date_of_birth: s.date_of_birth ? s.date_of_birth.slice(0, 10) : "",
      email: s.email ?? "",
      phone: s.phone ?? "",
      medical_information: s.medical_information ?? "",
    });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      const payload = {
        ...data,
        email: data.email || undefined,
        date_of_birth: data.date_of_birth || undefined,
      };
      if (editStudent) {
        await studentsApi.update(editStudent.id, payload);
        toast.success("Student updated");
      } else {
        await studentsApi.create(payload);
        toast.success("Student created");
      }
      setModalOpen(false);
      reset();
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  function copyAdmission(id: string, admissionNumber: string) {
    navigator.clipboard.writeText(admissionNumber);
    setCopiedId(id);
    setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 2000);
  }

  function onDelete(id: string) {
    setConfirmState({
      title: "Withdraw student",
      description: "This student will be marked as withdrawn.",
      onConfirm: async () => {
        setConfirmState(null);
        try { await studentsApi.delete(id); toast.success("Student withdrawn"); load(); }
        catch { toast.error("Failed to withdraw student"); }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Students" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                placeholder="Search name or admission no."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-60 placeholder-[#9CA3AF]"
              />
            </div>
            <div className="flex items-center gap-1">
              {STATUS_OPTIONS.map((o) => (
                <button
                  key={o.value}
                  onClick={() => { setStatusFilter(o.value); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${
                    statusFilter === o.value
                      ? "bg-[#111827] text-white"
                      : "bg-white border border-[#E5E7EB] text-[#6B7280] hover:border-[#D1D5DB]"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
          <Button onClick={openCreate} size="md">
            <Plus size={14} /> Add student
          </Button>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6] flex items-center justify-between">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} students</span>
          </div>

          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No students found"
              description={search ? "Try a different name or admission number." : "Add your first student to get started."}
              action={!search ? { label: "Add student", onClick: openCreate } : undefined}
            />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission No.</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Gender</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-medium text-[#111827]">
                        {s.first_name} {s.middle_name ? s.middle_name + " " : ""}{s.last_name}
                      </p>
                      {s.email && <p className="text-[11px] text-[#9CA3AF] mt-0.5">{s.email}</p>}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 group/adm">
                        <span className="font-mono text-[12px] text-[#6B7280]">{s.admission_number}</span>
                        <button
                          onClick={() => copyAdmission(s.id, s.admission_number)}
                          className="p-1 rounded-md text-[#D1D5DB] hover:text-[#374151] hover:bg-[#F3F4F6] opacity-0 group-hover/adm:opacity-100 transition-all"
                          title="Copy admission number"
                        >
                          {copiedId === s.id ? <Check size={12} className="text-[#16A34A]" /> : <Copy size={12} />}
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                      {s.class_level_name && s.class_arm_name
                        ? `${s.class_level_name} ${s.class_arm_name}`
                        : <span className="text-[#D1D5DB]">—</span>}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{s.gender ?? <span className="text-[#D1D5DB]">—</span>}</td>
                    <td className="px-5 py-3.5"><Badge status={s.status}>{s.status}</Badge></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors">
                          <Pencil size={13} />
                        </button>
                        <button onClick={() => onDelete(s.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors">
                          <Trash2 size={13} />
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

      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditStudent(null); reset(); }}
        title={editStudent ? "Edit student" : "Add student"}
        size="lg"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" placeholder="Chukwuemeka" error={errors.first_name?.message} {...register("first_name")} />
            <Input label="Last name" placeholder="Okafor" error={errors.last_name?.message} {...register("last_name")} />
          </div>
          <Input label="Middle name" placeholder="Blessed" {...register("middle_name")} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Gender" options={GENDER_OPTIONS} placeholder="Select gender" {...register("gender")} />
            <Input label="Date of birth" type="date" {...register("date_of_birth")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Email" type="email" placeholder="student@email.com" {...register("email")} />
            <Input label="Phone" placeholder="08012345678" {...register("phone")} />
          </div>
          <Input label="Medical notes" placeholder="Allergies, conditions…" {...register("medical_information")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setModalOpen(false); setEditStudent(null); reset(); }}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting}>
              {editStudent ? "Save changes" : "Create student"}
            </Button>
          </div>
        </form>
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
