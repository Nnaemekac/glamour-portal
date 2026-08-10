"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Search, GraduationCap, Pencil, Trash2, Eye, Copy, Check } from "lucide-react";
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
import FeeProgress from "@/components/ui/fee-progress";
import { apiError, studentsApi } from "@/lib/api";
import { Student, Pagination } from "@/lib/types";

const STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Graduated", value: "GRADUATED" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
];

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentsApi.list({ page, limit: 20, status: statusFilter || undefined });
      setStudents(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load students"));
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

  function copyAdmission(id: string, admissionNumber: string) {
    navigator.clipboard.writeText(admissionNumber);
    setCopiedId(id);
    setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 2000);
  }

  function onDelete(id: string) {
    setConfirmState({
      title: "Withdraw student",
      description: "This student will be marked as withdrawn and their login disabled.",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await studentsApi.delete(id);
          toast.success("Student withdrawn");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to withdraw student"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Students" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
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
            <div className="flex items-center gap-1 flex-wrap">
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
          <Button onClick={() => router.push("/students/new")} size="md">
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
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No students found"
              description={search ? "Try a different name or admission number." : "Add your first student to get started."}
              action={!search ? { label: "Add student", onClick: () => router.push("/students/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission No.</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Fee progress</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((s) => (
                    <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/students/${s.id}`} className="flex items-center gap-3 group/name">
                          <Avatar src={s.passport_url} firstName={s.first_name} lastName={s.last_name} />
                          <span className="min-w-0">
                            <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors truncate">
                              {s.first_name} {s.middle_name ? s.middle_name + " " : ""}{s.last_name}
                            </span>
                            {s.email && <span className="block text-[11px] text-[#9CA3AF] mt-0.5 truncate">{s.email}</span>}
                          </span>
                        </Link>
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
                      <td className="px-5 py-3.5">
                        <FeeProgress
                          compact
                          total={s.total_amount}
                          paid={s.amount_paid}
                          balance={s.balance}
                          status={s.invoice_status}
                        />
                      </td>
                      <td className="px-5 py-3.5"><Badge status={s.status}>{s.status}</Badge></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/students/${s.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/students/${s.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => onDelete(s.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Withdraw">
                            <Trash2 size={13} />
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
