"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Plus, Search, Users, Pencil, Eye, UserMinus } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import PaginationBar from "@/components/ui/pagination-bar";
import { apiError, enrollmentsApi, sessionsApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { formatDate } from "@/lib/format";
import { AcademicSession, Enrollment, Pagination } from "@/lib/types";

const STATUS_OPTIONS = [
  { label: "All", value: "" },
  { label: "Active", value: "ACTIVE" },
  { label: "Transferred", value: "TRANSFERRED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
  { label: "Completed", value: "COMPLETED" },
];

export default function EnrollmentsPage() {
  const router = useRouter();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [armFilter, setArmFilter] = useState("");
  const [sessionFilter, setSessionFilter] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const { arms } = useClassArms();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentsApi.list({
        page,
        limit: 20,
        status: statusFilter || undefined,
        class_arm_id: armFilter || undefined,
        session_id: sessionFilter || undefined,
      });
      setEnrollments(res.data.data);
      setPagination(res.data.pagination);
    } catch (err) {
      setError(apiError(err, "Failed to load enrollments"));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, armFilter, sessionFilter]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    sessionsApi.list({ limit: 50 })
      .then((res) => setSessions(res.data.data))
      .catch(() => setSessions([]));
  }, []);

  const filtered = search
    ? enrollments.filter((e) => {
        const q = search.toLowerCase();
        return (
          e.student_first_name.toLowerCase().includes(q) ||
          e.student_last_name.toLowerCase().includes(q) ||
          e.admission_number.toLowerCase().includes(q)
        );
      })
    : enrollments;

  function withdraw(id: string, name: string) {
    setConfirmState({
      title: "Withdraw from class",
      description: `${name} will be marked as withdrawn from this class.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await enrollmentsApi.withdraw(id);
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
      <Header title="Enrollments" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
              <input
                type="text"
                placeholder="Search student or admission no."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-64 placeholder-[#9CA3AF]"
              />
            </div>
            <Select
              options={arms.map((a) => ({ label: a.label, value: a.id }))}
              placeholder="All classes"
              value={armFilter}
              onChange={(e) => { setArmFilter(e.target.value); setPage(1); }}
              className="w-44"
            />
            <Select
              options={sessions.map((s) => ({ label: s.name, value: s.id }))}
              placeholder="All sessions"
              value={sessionFilter}
              onChange={(e) => { setSessionFilter(e.target.value); setPage(1); }}
              className="w-44"
            />
          </div>
          <Button onClick={() => router.push("/enrollments/new")}>
            <Plus size={14} /> Enroll student
          </Button>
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

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">{pagination.total} enrollments</span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No enrollments found"
              description={search ? "Try a different student name or admission number." : "Enroll a student into a class to get started."}
              action={!search ? { label: "Enroll student", onClick: () => router.push("/enrollments/new") } : undefined}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Session</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Enrolled</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((e) => (
                    <tr key={e.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/students/${e.student_id}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                          {e.student_first_name} {e.student_last_name}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{e.admission_number}</td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">{e.class_level_name} {e.class_arm_name}</td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">{e.session_name}</td>
                      <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{formatDate(e.enrollment_date)}</td>
                      <td className="px-5 py-3.5"><Badge status={e.status}>{e.status}</Badge></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/enrollments/${e.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/enrollments/${e.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button
                            onClick={() => withdraw(e.id, `${e.student_first_name} ${e.student_last_name}`)}
                            className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors"
                            title="Withdraw"
                          >
                            <UserMinus size={13} />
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
