"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Pencil, Trash2, Users, ChevronDown, ChevronUp, Building2 } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import { branchesApi, adminsApi } from "@/lib/api";
import { Branch, AdminUser, BranchAdminRecord } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

const branchSchema = z.object({
  name: z.string().min(2),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
});

type BranchForm = z.infer<typeof branchSchema>;

export default function SuperBranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [branchAdmins, setBranchAdmins] = useState<Record<string, BranchAdminRecord[]>>({});
  const [allAdmins, setAllAdmins] = useState<AdminUser[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const [assignModal, setAssignModal] = useState<string | null>(null);
  const [selectedAdminId, setSelectedAdminId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<BranchForm>({ resolver: zodResolver(branchSchema) });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [brRes, admRes] = await Promise.all([
        branchesApi.list({ limit: 100 }),
        adminsApi.list({ limit: 100 }),
      ]);
      setBranches(brRes.data.data);
      setAllAdmins(admRes.data.data);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load branches");
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function loadBranchAdmins(branchId: string) {
    try {
      const res = await branchesApi.getAdmins(branchId);
      setBranchAdmins((prev) => ({ ...prev, [branchId]: res.data.data }));
    } catch { /* silent */ }
  }

  function toggleExpand(id: string) {
    if (expanded === id) { setExpanded(null); return; }
    setExpanded(id);
    if (!branchAdmins[id]) loadBranchAdmins(id);
  }

  async function onSubmit(data: BranchForm) {
    setSubmitting(true);
    try {
      if (editBranch) {
        await branchesApi.update(editBranch.id, data);
        toast.success("Branch updated");
      } else {
        await branchesApi.create(data);
        toast.success("Branch created");
      }
      setModalOpen(false);
      setEditBranch(null);
      reset();
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  function deleteBranch(id: string) {
    setConfirmState({
      title: "Delete branch",
      description: "This cannot be undone.",
      onConfirm: async () => {
        setConfirmState(null);
        try { await branchesApi.delete(id); toast.success("Branch deleted"); load(); }
        catch { toast.error("Failed to delete branch"); }
      },
    });
  }

  async function assignAdmin() {
    if (!assignModal || !selectedAdminId) return;
    setSubmitting(true);
    try {
      await branchesApi.assignAdmin(assignModal, selectedAdminId);
      toast.success("Admin assigned");
      setAssignModal(null);
      setSelectedAdminId("");
      loadBranchAdmins(assignModal);
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  function removeAdmin(branchId: string, userId: string) {
    setConfirmState({
      title: "Remove admin",
      description: "This admin will be unassigned from the branch.",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await branchesApi.removeAdmin(branchId, userId);
          toast.success("Admin removed");
          loadBranchAdmins(branchId);
        } catch { toast.error("Failed to remove admin"); }
      },
    });
  }

  function openCreate() { setEditBranch(null); reset({}); setModalOpen(true); }
  function openEdit(b: Branch) {
    setEditBranch(b);
    reset({ name: b.name, address: b.address ?? "", city: b.city ?? "", state: b.state ?? "", phone: b.phone ?? "", email: b.email ?? "" });
    setModalOpen(true);
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Branches" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-3">

        <div className="flex items-center justify-between">
          <p className="text-[13px] text-[#9CA3AF]">{branches.length} branch{branches.length !== 1 ? "es" : ""}</p>
          <Button onClick={openCreate}><Plus size={14} /> New branch</Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : branches.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl">
            <EmptyState icon={Building2} title="No branches yet" description="Create your first branch to get started." action={{ label: "New branch", onClick: openCreate }} />
          </div>
        ) : (
          <div className="space-y-2">
            {branches.map((b, i) => (
              <motion.div key={b.id} className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
                <div className="flex items-center px-5 py-4">
                  <button className="flex-1 flex items-center gap-4 text-left" onClick={() => toggleExpand(b.id)}>
                    <div>
                      <p className="text-[14px] font-semibold text-[#111827]">{b.name}</p>
                      <p className="text-[12px] text-[#9CA3AF] mt-0.5">{[b.city, b.state].filter(Boolean).join(", ") || "No location set"}</p>
                    </div>
                    <Badge status={b.is_active ? "ACTIVE" : "INACTIVE"}>{b.is_active ? "Active" : "Inactive"}</Badge>
                    {expanded === b.id ? <ChevronUp size={14} className="text-[#9CA3AF] ml-1" /> : <ChevronDown size={14} className="text-[#9CA3AF] ml-1" />}
                  </button>
                  <div className="flex items-center gap-1 ml-4">
                    <button onClick={() => { setAssignModal(b.id); if (!branchAdmins[b.id]) loadBranchAdmins(b.id); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] transition-colors" title="Assign a staff member to this branch">
                      <Users size={12} /> Assign staff
                      {branchAdmins[b.id] && (
                        <span className="text-[#9CA3AF]">({branchAdmins[b.id].length})</span>
                      )}
                    </button>
                    <button onClick={() => openEdit(b)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors"><Pencil size={13} /></button>
                    <button onClick={() => deleteBranch(b.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
                  </div>
                </div>

                {expanded === b.id && (
                  <div className="px-5 pb-4 border-t border-[#F3F4F6]">
                    <div className="grid grid-cols-3 gap-4 pt-4 text-[13px]">
                      {b.address && <div><p className="text-[11px] text-[#9CA3AF] uppercase tracking-wide mb-1">Address</p><p className="text-[#374151]">{b.address}</p></div>}
                      {b.phone && <div><p className="text-[11px] text-[#9CA3AF] uppercase tracking-wide mb-1">Phone</p><p className="text-[#374151]">{b.phone}</p></div>}
                      {b.email && <div><p className="text-[11px] text-[#9CA3AF] uppercase tracking-wide mb-1">Email</p><p className="text-[#374151]">{b.email}</p></div>}
                    </div>
                    {branchAdmins[b.id] && branchAdmins[b.id].length > 0 && (
                      <div className="mt-4">
                        <p className="text-[11px] text-[#9CA3AF] uppercase tracking-wide mb-2">Assigned admins</p>
                        <div className="space-y-1.5">
                          {branchAdmins[b.id].map((a) => (
                            <div key={a.id} className="flex items-center justify-between px-3 py-2 bg-[#F9FAFB] rounded-lg">
                              <div>
                                <p className="text-[13px] font-medium text-[#111827]">{a.first_name} {a.last_name}</p>
                                <p className="text-[11px] text-[#9CA3AF]">{a.email}</p>
                              </div>
                              <button onClick={() => removeAdmin(b.id, a.id)} className="text-[11px] text-red-400 hover:text-red-600 transition-colors">Remove</button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); setEditBranch(null); reset(); }} title={editBranch ? "Edit branch" : "New branch"}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Branch name" placeholder="Owerri Campus" error={errors.name?.message} {...register("name")} />
          <Input label="Address" placeholder="15 Douglas Road" {...register("address")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City" placeholder="Owerri" {...register("city")} />
            <Input label="State" placeholder="Imo" {...register("state")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" placeholder="08012345678" {...register("phone")} />
            <Input label="Email" type="email" placeholder="owerri@glamour.ng" {...register("email")} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setModalOpen(false); setEditBranch(null); reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>{editBranch ? "Save changes" : "Create branch"}</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!assignModal} onClose={() => { setAssignModal(null); setSelectedAdminId(""); }} title="Assign admin to branch" size="sm">
        <div className="space-y-4">
          <div>
            <label className="block text-[12px] font-medium text-[#374151] mb-1.5">Select admin</label>
            <select value={selectedAdminId} onChange={(e) => setSelectedAdminId(e.target.value)} className="w-full px-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E]">
              <option value="">Choose an admin…</option>
              {allAdmins.filter((a) => a.is_active).map((a) => (
                <option key={a.id} value={a.id}>{a.first_name} {a.last_name} — {a.email}</option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => { setAssignModal(null); setSelectedAdminId(""); }}>Cancel</Button>
            <Button onClick={assignAdmin} loading={submitting} disabled={!selectedAdminId}>Assign</Button>
          </div>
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
