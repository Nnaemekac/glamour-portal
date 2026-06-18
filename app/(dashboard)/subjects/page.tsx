"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, FlaskConical, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import { subjectsApi } from "@/lib/api";
import { Subject, Pagination } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

const schema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  is_elective: z.boolean().optional(),
});

type FormData = z.infer<typeof schema>;

export default function SubjectsPage() {
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editSubject, setEditSubject] = useState<Subject | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await subjectsApi.list({ page, limit: 20 });
      setSubjects(res.data.data);
      setPagination(res.data.pagination);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load subjects");
    } finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  function openCreate() { setEditSubject(null); reset({ code: "", name: "", description: "", is_elective: false }); setModalOpen(true); }
  function openEdit(s: Subject) {
    setEditSubject(s);
    reset({ code: s.code, name: s.name, description: s.description ?? "", is_elective: s.is_elective });
    setModalOpen(true);
  }

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      if (editSubject) {
        await subjectsApi.update(editSubject.id, data);
        toast.success("Subject updated");
      } else {
        await subjectsApi.create(data);
        toast.success("Subject created");
      }
      setModalOpen(false);
      reset();
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  function deleteSubject(id: string) {
    setConfirmState({
      title: "Delete subject",
      description: "All related assignments, offerings, and exam data will also be removed.",
      onConfirm: async () => {
        setConfirmState(null);
        try { await subjectsApi.delete(id); toast.success("Subject deleted"); load(); }
        catch { toast.error("Failed to delete subject"); }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Subjects" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between">
          <p className="text-[13px] text-[#9CA3AF]">{pagination.total} subject{pagination.total !== 1 ? "s" : ""}</p>
          <Button onClick={openCreate}><Plus size={14} /> New subject</Button>
        </div>

        <motion.div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {loading ? (
            <div className="py-16 flex items-center justify-center"><div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" /></div>
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : subjects.length === 0 ? (
            <EmptyState icon={FlaskConical} title="No subjects yet" description="Add your first subject to get started." action={{ label: "New subject", onClick: openCreate }} />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subject</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Code</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Type</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {subjects.map((s) => (
                  <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-medium text-[#111827]">{s.name}</p>
                      {s.description && <p className="text-[11px] text-[#9CA3AF] mt-0.5">{s.description}</p>}
                    </td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{s.code}</td>
                    <td className="px-5 py-3.5"><Badge variant="neutral">{s.is_elective ? "Elective" : "Compulsory"}</Badge></td>
                    <td className="px-5 py-3.5"><Badge status={s.is_active ? "ACTIVE" : "INACTIVE"}>{s.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openEdit(s)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors"><Pencil size={13} /></button>
                        <button onClick={() => deleteSubject(s.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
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
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="p-1.5 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed"><ChevronLeft size={14} /></button>
                <button onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))} disabled={page === pagination.pages} className="p-1.5 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed"><ChevronRight size={14} /></button>
              </div>
            </div>
          )}
        </motion.div>
      </main>

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditSubject(null); reset(); }} title={editSubject ? "Edit subject" : "New subject"}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Subject name" placeholder="Mathematics" error={errors.name?.message} {...register("name")} />
            <Input label="Code" placeholder="MTH101" error={errors.code?.message} {...register("code")} />
          </div>
          <Input label="Description" placeholder="Optional description" {...register("description")} />
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" {...register("is_elective")} className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]" />
            <span className="text-[13px] text-[#374151]">Elective subject</span>
          </label>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setModalOpen(false); setEditSubject(null); reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>{editSubject ? "Save changes" : "Create subject"}</Button>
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
