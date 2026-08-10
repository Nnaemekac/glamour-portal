"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { CreditCard, CheckCircle2, XCircle, ChevronLeft, ChevronRight, Eye } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Badge from "@/components/ui/badge";
import { paymentsApi } from "@/lib/api";
import { Payment, Pagination } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";

type StatusFilter = "" | "PENDING" | "SUCCESS" | "FAILED" | "REVERSED";

const STATUS_TABS: { label: string; value: StatusFilter }[] = [
  { label: "All", value: "" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "SUCCESS" },
  { label: "Rejected", value: "FAILED" },
  { label: "Reversed", value: "REVERSED" },
];

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [pagination, setPagination] = useState<Pagination>({ page: 1, limit: 20, total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("");
  const [page, setPage] = useState(1);
  const [actioning, setActioning] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const pendingCount = payments.filter((p) => p.status === "PENDING").length;
  const totalAmount = payments.reduce((sum, p) => sum + Number(p.amount), 0);
  const approvedAmount = payments.filter((p) => p.status === "SUCCESS").reduce((sum, p) => sum + Number(p.amount), 0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await paymentsApi.list({ page, limit: 20, status: statusFilter || undefined });
      setPayments(res.data.data);
      setPagination(res.data.pagination);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load payments");
    } finally { setLoading(false); }
  }, [page, statusFilter]);

  useEffect(() => { load(); }, [load]);

  async function approve(id: string) {
    setActioning(id);
    try { await paymentsApi.approve(id); toast.success("Payment approved"); load(); }
    catch { toast.error("Failed to approve"); }
    finally { setActioning(null); }
  }

  async function reject(id: string) {
    setActioning(id);
    try { await paymentsApi.reject(id); toast.success("Payment rejected"); load(); }
    catch { toast.error("Failed to reject"); }
    finally { setActioning(null); }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Payments" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Total payments", value: `₦${totalAmount.toLocaleString()}`, sub: `${pagination.total} records` },
            { label: "Approved", value: `₦${approvedAmount.toLocaleString()}`, sub: `${payments.filter((p) => p.status === "SUCCESS").length} payments` },
            { label: "Pending review", value: String(pendingCount), sub: pendingCount === 1 ? "payment awaiting" : "payments awaiting" },
          ].map((stat) => (
            <motion.div
              key={stat.label}
              className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">{stat.label}</p>
              <p className="text-[24px] font-semibold text-[#111827] mt-1 leading-none">{stat.value}</p>
              <p className="text-[12px] text-[#9CA3AF] mt-1">{stat.sub}</p>
            </motion.div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <div className="flex bg-white border border-[#E5E7EB] rounded-lg p-0.5 gap-0.5">
            {STATUS_TABS.map((t) => (
              <button
                key={t.value}
                onClick={() => { setStatusFilter(t.value); setPage(1); }}
                className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                  statusFilter === t.value
                    ? "bg-[#111827] text-white"
                    : "text-[#6B7280] hover:text-[#374151]"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : payments.length === 0 ? (
            <EmptyState icon={CreditCard} title="No payments found" description="Payments will appear here once students begin paying fees." />
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Method</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Reference</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Amount</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Date</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <Link href={`/payments/${p.id}`} className="block group/name">
                        <span className="block text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors">{p.first_name} {p.last_name}</span>
                        <span className="block text-[11px] text-[#9CA3AF] mt-0.5 font-mono">{p.admission_number}</span>
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{p.payment_method.replace(/_/g, " ")}</td>
                    <td className="px-5 py-3.5 font-mono text-[11px] text-[#9CA3AF]">{p.transaction_reference ?? "—"}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] font-semibold text-[#111827]">₦{Number(p.amount).toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{new Date(p.payment_date).toLocaleDateString("en-GB")}</td>
                    <td className="px-5 py-3.5"><Badge status={p.status}>{p.status}</Badge></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-1.5 justify-end">
                        <Link href={`/payments/${p.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                          <Eye size={13} />
                        </Link>
                      {p.status === "PENDING" && (
                        <>
                          <button
                            onClick={() => approve(p.id)}
                            disabled={actioning === p.id}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium text-[#16A34A] border border-[#BBF7D0] hover:bg-[#F0FDF4] disabled:opacity-50 transition-colors"
                          >
                            <CheckCircle2 size={12} /> Approve
                          </button>
                          <button
                            onClick={() => reject(p.id)}
                            disabled={actioning === p.id}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-md text-[12px] font-medium text-red-600 border border-[#FECACA] hover:bg-[#FEF2F2] disabled:opacity-50 transition-colors"
                          >
                            <XCircle size={12} /> Reject
                          </button>
                        </>
                      )}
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
    </div>
  );
}
