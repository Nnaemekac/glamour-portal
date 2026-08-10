"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Search, Users, Pencil, UserX, Eye, Copy, Check } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Avatar from "@/components/ui/avatar";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import PaginationBar from "@/components/ui/pagination-bar";
import { apiError, teachersApi } from "@/lib/api";
import { Teacher, Pagination } from "@/lib/types";

export default function TeachersPage() {
  const router = useRouter();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await teachersApi.list({ page, limit: 20 });
      setTeachers(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load teachers"));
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

  function copyEmployeeNo(id: string, value: string) {
    navigator.clipboard.writeText(value);
    setCopiedId(id);
    setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 2000);
  }

  function deactivate(id: string) {
    setConfirmState({
      title: "Deactivate teacher",
      description: "The teacher and their login will be marked inactive.",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await teachersApi.delete(id);
          toast.success("Teacher deactivated");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to deactivate teacher"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Teachers" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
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
          <Button onClick={() => router.push("/teachers/new")}>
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
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No teachers found"
              description={search ? "Try a different name or employee number." : "Add your first teacher to get started."}
              action={!search ? { label: "Add teacher", onClick: () => router.push("/teachers/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[840px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Employee No.</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Department</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Assignments</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((t) => (
                    <tr key={t.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/teachers/${t.id}`} className="flex items-center gap-3 group/name">
                          <Avatar src={t.passport_url} firstName={t.first_name} lastName={t.last_name} />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors truncate">
                              {t.first_name} {t.last_name}
                            </span>
                            {t.email && <span className="block text-[11px] text-[#9CA3AF] mt-0.5 truncate">{t.email}</span>}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5 group/emp">
                          <span className="font-mono text-[12px] text-[#6B7280]">{t.employee_number}</span>
                          <button
                            onClick={() => copyEmployeeNo(t.id, t.employee_number)}
                            className="p-1 rounded-md text-[#D1D5DB] hover:text-[#374151] hover:bg-[#F3F4F6] opacity-0 group-hover/emp:opacity-100 transition-all"
                            title="Copy employee number"
                          >
                            {copiedId === t.id ? <Check size={12} className="text-[#16A34A]" /> : <Copy size={12} />}
                          </button>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                        {t.department ?? t.specialization ?? <span className="text-[#D1D5DB]">—</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="neutral">{t.assigned_subjects?.length ?? 0} subjects</Badge>
                          <Badge variant="neutral">{t.assigned_classes?.length ?? 0} classes</Badge>
                        </div>
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge status={t.is_active ? "ACTIVE" : "INACTIVE"}>{t.is_active ? "Active" : "Inactive"}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/teachers/${t.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/teachers/${t.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => deactivate(t.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Deactivate">
                            <UserX size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <PaginationBar pagination={pagination} page={page} onPage={setPage} />
        </motion.div>
      </main>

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
