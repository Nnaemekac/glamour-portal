"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Pencil, Building2 } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import { adminBranchesApi } from "@/lib/api";
import { Branch } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";

const schema = z.object({
  name: z.string().min(2).optional(),
  address: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

export default function BranchProfilePage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [editBranch, setEditBranch] = useState<Branch | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function load() {
    setLoading(true);
    setError(null);
    try { const res = await adminBranchesApi.myBranches(); setBranches(res.data); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load branch data"); }
    finally { setLoading(false); }
  }

  useEffect(() => { load(); }, []);

  function openEdit(b: Branch) {
    setEditBranch(b);
    reset({ name: b.name, address: b.address ?? "", city: b.city ?? "", state: b.state ?? "", phone: b.phone ?? "", email: b.email ?? "" });
  }

  async function onSubmit(data: FormData) {
    if (!editBranch) return;
    setSubmitting(true);
    const payload = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== "" && v !== undefined));
    try {
      await adminBranchesApi.update(editBranch.id, payload);
      toast.success("Branch updated");
      setEditBranch(null);
      reset();
      load();
    } catch { toast.error("Failed to update branch"); }
    finally { setSubmitting(false); }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Branch Profile" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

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
            <EmptyState icon={Building2} title="No branches assigned" description="Contact the super admin to assign a branch to your account." />
          </div>
        ) : (
          <div className="space-y-3">
            {branches.map((b, i) => (
              <motion.div key={b.id} className="bg-white border border-[#E5E7EB] rounded-xl p-5" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-[16px] font-semibold text-[#111827]">{b.name}</h2>
                      <Badge status={b.is_active ? "ACTIVE" : "INACTIVE"}>{b.is_active ? "Active" : "Inactive"}</Badge>
                    </div>
                    <p className="text-[12px] text-[#9CA3AF] mt-0.5">{[b.city, b.state].filter(Boolean).join(", ") || "No location set"}</p>
                  </div>
                  <button onClick={() => openEdit(b)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] transition-colors">
                    <Pencil size={12} /> Edit
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-5 pt-4 border-t border-[#F3F4F6]">
                  {[
                    { label: "Address", value: b.address },
                    { label: "City", value: b.city },
                    { label: "State", value: b.state },
                    { label: "Phone", value: b.phone },
                    { label: "Email", value: b.email },
                  ].map((field) => (
                    <div key={field.label}>
                      <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide mb-1">{field.label}</p>
                      <p className="text-[13px] text-[#374151]">{field.value ?? <span className="text-[#D1D5DB]">—</span>}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <Modal open={!!editBranch} onClose={() => { setEditBranch(null); reset(); }} title="Edit branch details">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input label="Branch name" {...register("name")} />
          <Input label="Address" {...register("address")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="City" {...register("city")} />
            <Input label="State" {...register("state")} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Phone" {...register("phone")} />
            <Input label="Email" type="email" {...register("email")} />
          </div>
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">Only fill in fields you want to change. Leave blank to keep current values.</p>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setEditBranch(null); reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Save changes</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
