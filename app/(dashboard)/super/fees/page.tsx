"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, Trash2, DollarSign, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import { feeCategoriesApi, feeStructuresApi, branchesApi } from "@/lib/api";
import { FeeCategory, FeeStructure, FeeStructureWithItems, Branch } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

type Tab = "categories" | "structures";

const categorySchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
});

const structureSchema = z.object({
  branch_id: z.string().min(1),
  category: z.string().min(1),
  name: z.string().min(2),
});

const itemSchema = z.object({
  fee_category_id: z.string().min(1),
  amount: z.string().min(1),
});

type CategoryForm = z.infer<typeof categorySchema>;
type StructureForm = z.infer<typeof structureSchema>;
type ItemForm = z.infer<typeof itemSchema>;

const CLASS_CATEGORY_OPTIONS = [
  { label: "Kindergarten", value: "KINDERGARTEN" },
  { label: "Primary", value: "PRIMARY" },
  { label: "Junior High", value: "JUNIOR_HIGH" },
  { label: "Senior High", value: "SENIOR_HIGH" },
];

export default function SuperFeesPage() {
  const [tab, setTab] = useState<Tab>("categories");
  const [categories, setCategories] = useState<FeeCategory[]>([]);
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedStructure, setSelectedStructure] = useState<FeeStructureWithItems | null>(null);
  const [loading, setLoading] = useState(false);
  const [catModal, setCatModal] = useState(false);
  const [structModal, setStructModal] = useState(false);
  const [itemModal, setItemModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const catForm = useForm<CategoryForm>({ resolver: zodResolver(categorySchema) });
  const structForm = useForm<StructureForm>({ resolver: zodResolver(structureSchema) });
  const itemForm = useForm<ItemForm>({ resolver: zodResolver(itemSchema) });

  const loadCategories = useCallback(async () => {
    setLoading(true); setError(null);
    try { const r = await feeCategoriesApi.list({ limit: 100 }); setCategories(r.data.data); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load categories"); }
    finally { setLoading(false); }
  }, []);

  const loadStructures = useCallback(async () => {
    setLoading(true); setError(null);
    try {
      const [sRes, bRes] = await Promise.all([feeStructuresApi.list({ limit: 100 }), branchesApi.list({ limit: 100 })]);
      setStructures(sRes.data.data);
      setBranches(bRes.data.data);
    } catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load structures"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (tab === "categories") loadCategories(); else loadStructures(); }, [tab, loadCategories, loadStructures]);

  async function openStructureDetail(s: FeeStructure) {
    try {
      const r = await feeStructuresApi.get(s.id);
      setSelectedStructure(r.data);
    } catch { toast.error("Failed to load structure"); }
  }

  async function onCreateCategory(data: CategoryForm) {
    setSubmitting(true);
    try { await feeCategoriesApi.create(data); toast.success("Category created"); setCatModal(false); catForm.reset(); loadCategories(); }
    catch (err: unknown) { toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed"); }
    finally { setSubmitting(false); }
  }

  async function onCreateStructure(data: StructureForm) {
    setSubmitting(true);
    try { await feeStructuresApi.create(data); toast.success("Structure created"); setStructModal(false); structForm.reset(); loadStructures(); }
    catch (err: unknown) { toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed"); }
    finally { setSubmitting(false); }
  }

  async function onAddItem(data: ItemForm) {
    if (!selectedStructure) return;
    setSubmitting(true);
    try {
      await feeStructuresApi.addItem(selectedStructure.id, { fee_category_id: data.fee_category_id, amount: Number(data.amount) });
      toast.success("Item added");
      setItemModal(false);
      itemForm.reset();
      const r = await feeStructuresApi.get(selectedStructure.id);
      setSelectedStructure(r.data);
    } catch (err: unknown) { toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed"); }
    finally { setSubmitting(false); }
  }

  function deleteCategory(id: string) {
    setConfirmState({
      title: "Delete fee category",
      onConfirm: async () => {
        setConfirmState(null);
        try { await feeCategoriesApi.delete(id); toast.success("Deleted"); loadCategories(); }
        catch (err: unknown) { toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Cannot delete — category is in use"); }
      },
    });
  }

  function deleteStructure(id: string) {
    setConfirmState({
      title: "Delete fee structure",
      onConfirm: async () => {
        setConfirmState(null);
        try { await feeStructuresApi.delete(id); toast.success("Deleted"); loadStructures(); }
        catch { toast.error("Failed to delete"); }
      },
    });
  }

  function deleteItem(structureId: string, itemId: string) {
    setConfirmState({
      title: "Remove fee item",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await feeStructuresApi.deleteItem(structureId, itemId);
          toast.success("Removed");
          const r = await feeStructuresApi.get(structureId);
          setSelectedStructure(r.data);
        } catch { toast.error("Failed to remove item"); }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Fees" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between">
          <div className="flex bg-white border border-[#E5E7EB] rounded-lg p-0.5 gap-0.5">
            {(["categories", "structures"] as Tab[]).map((t) => (
              <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${tab === t ? "bg-[#111827] text-white" : "text-[#6B7280] hover:text-[#374151]"}`}>
                {t === "categories" ? "Fee Categories" : "Fee Structures"}
              </button>
            ))}
          </div>
          <div>
            {tab === "categories" && <Button onClick={() => { setCatModal(true); catForm.reset(); }}><Plus size={14} /> Add category</Button>}
            {tab === "structures" && <Button onClick={() => { setStructModal(true); structForm.reset(); }}><Plus size={14} /> Add structure</Button>}
          </div>
        </div>

        <motion.div key={tab} className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.18 }}>
          {loading ? (
            <div className="py-16 flex items-center justify-center"><div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" /></div>
          ) : error ? (
            <ErrorState message={error} onRetry={() => tab === "categories" ? loadCategories() : loadStructures()} />
          ) : tab === "categories" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Description</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {categories.length === 0 && <tr><td colSpan={4}><EmptyState icon={DollarSign} title="No fee categories yet" action={{ label: "Add category", onClick: () => { setCatModal(true); catForm.reset(); } }} /></td></tr>}
                {categories.map((c) => (
                  <tr key={c.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{c.name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#6B7280]">{c.description ?? <span className="text-[#D1D5DB]">—</span>}</td>
                    <td className="px-5 py-3.5"><Badge status={c.is_active ? "ACTIVE" : "INACTIVE"}>{c.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-5 py-3.5 text-right">
                      <button onClick={() => deleteCategory(c.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Structure</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Branch</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Category</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {structures.length === 0 && <tr><td colSpan={5}><EmptyState icon={DollarSign} title="No fee structures yet" action={{ label: "Add structure", onClick: () => { setStructModal(true); structForm.reset(); } }} /></td></tr>}
                {structures.map((s) => (
                  <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{s.name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{s.branch_name}</td>
                    <td className="px-5 py-3.5"><Badge variant="neutral">{s.category.replace(/_/g, " ")}</Badge></td>
                    <td className="px-5 py-3.5"><Badge status={s.is_active ? "ACTIVE" : "INACTIVE"}>{s.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1 justify-end">
                        <button onClick={() => openStructureDetail(s)} className="flex items-center gap-1 text-[12px] text-[#6B7280] hover:text-[#111827] transition-colors">
                          Items <ChevronRight size={12} />
                        </button>
                        <button onClick={() => deleteStructure(s.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </main>

      <Modal open={catModal} onClose={() => { setCatModal(false); catForm.reset(); }} title="New fee category" size="sm">
        <form onSubmit={catForm.handleSubmit(onCreateCategory)} className="space-y-4">
          <Input label="Name" placeholder="Tuition Fee" error={catForm.formState.errors.name?.message} {...catForm.register("name")} />
          <Input label="Description" placeholder="Optional description" {...catForm.register("description")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setCatModal(false); catForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={structModal} onClose={() => { setStructModal(false); structForm.reset(); }} title="New fee structure">
        <form onSubmit={structForm.handleSubmit(onCreateStructure)} className="space-y-4">
          <Input label="Structure name" placeholder="Primary School Fees 2025" error={structForm.formState.errors.name?.message} {...structForm.register("name")} />
          <Select label="Branch" options={branches.map((b) => ({ label: b.name, value: b.id }))} placeholder="Select branch" error={structForm.formState.errors.branch_id?.message} {...structForm.register("branch_id")} />
          <Select label="Class category" options={CLASS_CATEGORY_OPTIONS} placeholder="Select category" error={structForm.formState.errors.category?.message} {...structForm.register("category")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setStructModal(false); structForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!selectedStructure} onClose={() => setSelectedStructure(null)} title={selectedStructure?.name ?? "Fee items"} size="lg">
        {selectedStructure && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-[13px] text-[#6B7280]">{selectedStructure.branch_name} · {selectedStructure.category.replace(/_/g, " ")}</p>
              <Button size="sm" onClick={() => { setItemModal(true); itemForm.reset(); }}><Plus size={12} /> Add item</Button>
            </div>
            {selectedStructure.items.length === 0 ? (
              <EmptyState icon={DollarSign} title="No fee items yet" description="Add a category and amount to build this structure." action={{ label: "Add item", onClick: () => { setItemModal(true); itemForm.reset(); } }} />
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left py-2.5 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Category</th>
                    <th className="text-right py-2.5 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Amount</th>
                    <th className="py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {selectedStructure.items.map((item) => (
                    <tr key={item.id} className="border-b border-[#F9FAFB] last:border-0">
                      <td className="py-3 text-[13px] font-medium text-[#111827]">{item.category_name}</td>
                      <td className="py-3 text-right text-[13px] font-semibold text-[#111827]">₦{Number(item.amount).toLocaleString()}</td>
                      <td className="py-3 text-right">
                        <button onClick={() => deleteItem(selectedStructure.id, item.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"><Trash2 size={12} /></button>
                      </td>
                    </tr>
                  ))}
                  <tr>
                    <td className="pt-3 text-[12px] font-semibold text-[#374151]">Total</td>
                    <td className="pt-3 text-right text-[14px] font-bold text-[#111827]">₦{selectedStructure.items.reduce((s, i) => s + Number(i.amount), 0).toLocaleString()}</td>
                    <td />
                  </tr>
                </tbody>
              </table>
            )}
          </div>
        )}
      </Modal>

      <Modal open={itemModal} onClose={() => { setItemModal(false); itemForm.reset(); }} title="Add fee item" size="sm">
        <form onSubmit={itemForm.handleSubmit(onAddItem)} className="space-y-4">
          <Select label="Fee category" options={categories.filter((c) => c.is_active).map((c) => ({ label: c.name, value: c.id }))} placeholder="Select category" error={itemForm.formState.errors.fee_category_id?.message} {...itemForm.register("fee_category_id")} />
          <Input label="Amount (₦)" type="number" placeholder="150000" error={itemForm.formState.errors.amount?.message} {...itemForm.register("amount")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setItemModal(false); itemForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Add</Button>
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
