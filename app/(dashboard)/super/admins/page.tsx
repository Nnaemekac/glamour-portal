"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Search, Users, Pencil, UserX, ChevronLeft, ChevronRight, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import { adminsApi } from "@/lib/api";
import { AdminUser, Pagination } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

const createSchema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  email: z.string().min(1),
  phone: z.string().min(7),
  password: z.string().min(8),
});

const updateSchema = z.object({
  first_name: z.string().optional(),
  last_name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  password: z.string().optional(),
});

type CreateForm = z.infer<typeof createSchema>;
type UpdateForm = z.infer<typeof updateSchema>;

export default function SuperAdminsPage() {
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [createOpen, setCreateOpen] = useState(false);
  const [editAdmin, setEditAdmin] = useState<AdminUser | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);
  const [createdPassword, setCreatedPassword] = useState<string | null>(null);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const createForm = useForm<CreateForm>({ resolver: zodResolver(createSchema) });
  const updateForm = useForm<UpdateForm>({ resolver: zodResolver(updateSchema) });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await adminsApi.list({ page, limit: 20 });
      setAdmins(res.data.data);
      setPagination(res.data.pagination);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load admins");
    } finally { setLoading(false); }
  }, [page]);

  useEffect(() => { load(); }, [load]);

  const filtered = search
    ? admins.filter((a) => {
        const q = search.toLowerCase();
        return a.first_name.toLowerCase().includes(q) || a.last_name.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
      })
    : admins;

  async function onCreate(data: CreateForm) {
    setSubmitting(true);
    try {
      await adminsApi.create(data);
      setCreateOpen(false);
      setCreatedPassword(data.password);
      createForm.reset();
      setPasswordModalOpen(true);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  function copyPassword() {
    navigator.clipboard.writeText(createdPassword ?? "");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function onUpdate(data: UpdateForm) {
    if (!editAdmin) return;
    setSubmitting(true);
    try {
      const payload = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== "" && v !== undefined));
      await adminsApi.update(editAdmin.id, payload);
      toast.success("Admin updated");
      setEditAdmin(null);
      updateForm.reset();
      load();
    } catch { toast.error("Failed to update admin"); }
    finally { setSubmitting(false); }
  }

  function deactivate(id: string) {
    setConfirmState({
      title: "Deactivate admin",
      description: "This admin will lose access to the platform.",
      onConfirm: async () => {
        setConfirmState(null);
        try { await adminsApi.update(id, { is_active: false }); toast.success("Admin deactivated"); load(); }
        catch { toast.error("Failed"); }
      },
    });
  }

  function openEdit(a: AdminUser) {
    setEditAdmin(a);
    updateForm.reset({ first_name: a.first_name, last_name: a.last_name, email: a.email, phone: a.phone ?? "" });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Admins" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input type="text" placeholder="Search name or email" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-64 placeholder-[#9CA3AF]" />
          </div>
          <Button onClick={() => { setCreateOpen(true); createForm.reset(); }}><Plus size={14} /> New admin</Button>
        </div>

        <motion.div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} admins</span>
          </div>
          {loading ? (
            <div className="py-16 flex items-center justify-center"><div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" /></div>
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Phone</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Joined</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && <tr><td colSpan={5}><EmptyState icon={Users} title="No admins found" description={search ? "Try a different name or email." : "Create your first admin to get started."} action={!search ? { label: "New admin", onClick: () => { setCreateOpen(true); createForm.reset(); } } : undefined} /></td></tr>}
                {filtered.map((a) => (
                  <tr key={a.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-medium text-[#111827]">{a.first_name} {a.last_name}</p>
                      <p className="text-[11px] text-[#9CA3AF] mt-0.5">{a.email}</p>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{a.phone ?? <span className="text-[#D1D5DB]">—</span>}</td>
                    <td className="px-5 py-3.5"><Badge status={a.is_active ? "ACTIVE" : "INACTIVE"}>{a.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{new Date(a.created_at).toLocaleDateString("en-GB")}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openEdit(a)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors"><Pencil size={13} /></button>
                        {a.is_active && <button onClick={() => deactivate(a.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"><UserX size={13} /></button>}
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

      <Modal open={createOpen} onClose={() => { setCreateOpen(false); createForm.reset(); }} title="New admin">
        <form onSubmit={createForm.handleSubmit(onCreate)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" placeholder="Chioma" error={createForm.formState.errors.first_name?.message} {...createForm.register("first_name")} />
            <Input label="Last name" placeholder="Obi" error={createForm.formState.errors.last_name?.message} {...createForm.register("last_name")} />
          </div>
          <Input label="Email" type="email" placeholder="admin@glamour.ng" error={createForm.formState.errors.email?.message} {...createForm.register("email")} />
          <Input label="Phone" placeholder="08012345678" error={createForm.formState.errors.phone?.message} {...createForm.register("phone")} />
          <Input label="Password" type="password" placeholder="Min 8 characters" error={createForm.formState.errors.password?.message} {...createForm.register("password")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setCreateOpen(false); createForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create admin</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editAdmin} onClose={() => { setEditAdmin(null); updateForm.reset(); }} title="Edit admin">
        <form onSubmit={updateForm.handleSubmit(onUpdate)} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="First name" {...updateForm.register("first_name")} />
            <Input label="Last name" {...updateForm.register("last_name")} />
          </div>
          <Input label="Email" type="email" {...updateForm.register("email")} />
          <Input label="Phone" {...updateForm.register("phone")} />
          <Input label="New password" type="password" placeholder="Leave blank to keep current" {...updateForm.register("password")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setEditAdmin(null); updateForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save changes</Button>
          </div>
        </form>
      </Modal>
      <Modal open={passwordModalOpen} onClose={() => { setPasswordModalOpen(false); setCopied(false); }} title="Admin created" size="sm">
        <div className="space-y-4">
          <p className="text-[13px] text-[#6B7280]">
            Share these login credentials with the new admin. They should change their password after first login.
          </p>
          <div className="flex items-center gap-2 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg px-4 py-3">
            <code className="flex-1 text-[13px] font-mono text-[#111827]">{createdPassword}</code>
            <button onClick={copyPassword} className="text-[#9CA3AF] hover:text-[#374151] transition-colors">
              {copied ? <Check size={14} className="text-[#16A34A]" /> : <Copy size={14} />}
            </button>
          </div>
          <Button onClick={() => { setPasswordModalOpen(false); setCopied(false); }} className="w-full">Done</Button>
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
