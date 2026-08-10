"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { GraduationCap, Users, Wallet, Building2, CalendarDays } from "lucide-react";
import Header from "@/components/layout/header";
import StatCard from "@/components/ui/stat-card";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import StatFilters, { StatFilterValue } from "@/components/ui/stat-filters";
import { analyticsApi, apiError, enrollmentsApi, sessionsApi, studentsApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { formatDate, formatNaira, toNumber } from "@/lib/format";
import type { AcademicSession, AnalyticsOverview, Enrollment, Student } from "@/lib/types";

const ApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export default function AdminDashboardPage() {
  const { arms, levels, derived } = useClassArms();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [filters, setFilters] = useState<StatFilterValue>({ session_id: "", class_level_id: "", class_arm_id: "" });

  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [feeStudents, setFeeStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    sessionsApi.list({ limit: 50 })
      .then((res) => setSessions(res.data.data))
      .catch(() => setSessions([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = {
      session_id: filters.session_id || undefined,
      class_level_id: filters.class_level_id || undefined,
      class_arm_id: filters.class_arm_id || undefined,
    };
    try {
      const ov = await analyticsApi.overview(params);
      setOverview(ov.data);
    } catch (err) {
      setError(apiError(err, "Failed to load statistics"));
    }

    const [enrRes, stuRes] = await Promise.allSettled([
      enrollmentsApi.list({
        limit: 8,
        class_arm_id: filters.class_arm_id || undefined,
        session_id: filters.session_id || undefined,
        status: "ACTIVE",
      }),
      studentsApi.list({ limit: 100, class_arm_id: filters.class_arm_id || undefined }),
    ]);
    setEnrollments(enrRes.status === "fulfilled" ? enrRes.value.data.data : []);
    setFeeStudents(stuRes.status === "fulfilled" ? stuRes.value.data.data : []);
    setLoading(false);
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const activeSession = sessions.find((s) => s.is_active) ?? null;

  const billed = feeStudents.reduce((sum, s) => sum + toNumber(s.total_amount), 0);
  const collected = feeStudents.reduce((sum, s) => sum + toNumber(s.amount_paid), 0);
  const outstanding = Math.max(0, billed - collected);

  const feeBuckets = feeStudents.reduce(
    (acc, s) => {
      if (s.total_amount === null || s.total_amount === undefined) { acc.none += 1; return acc; }
      const total = toNumber(s.total_amount);
      const paid = toNumber(s.amount_paid);
      if (s.invoice_status === "OVERDUE") acc.overdue += 1;
      else if (total > 0 && paid >= total) acc.paid += 1;
      else if (paid > 0) acc.partial += 1;
      else acc.unpaid += 1;
      return acc;
    },
    { paid: 0, partial: 0, unpaid: 0, overdue: 0, none: 0 }
  );

  const donutSeries = [feeBuckets.paid, feeBuckets.partial, feeBuckets.unpaid, feeBuckets.overdue];
  const donutTotal = donutSeries.reduce((a, b) => a + b, 0);

  const donutOptions: ApexCharts.ApexOptions = {
    chart: { toolbar: { show: false }, fontFamily: "inherit", background: "transparent", type: "donut" },
    labels: ["Fully paid", "Part paid", "Unpaid", "Overdue"],
    colors: ["#16A34A", "#C9A020", "#9CA3AF", "#DC2626"],
    legend: { position: "bottom", fontSize: "12px", labels: { colors: "#6B7280" }, markers: { size: 6 } },
    dataLabels: { enabled: false },
    plotOptions: {
      pie: {
        donut: {
          size: "62%",
          labels: {
            show: true,
            total: { show: true, label: "Students", fontSize: "11px", color: "#9CA3AF", formatter: () => String(donutTotal) },
          },
        },
      },
    },
    stroke: { width: 2, colors: ["#fff"] },
    tooltip: { style: { fontSize: "12px" } },
  };

  const filterLabel = filters.class_arm_id
    ? arms.find((a) => a.id === filters.class_arm_id)?.label
    : filters.class_level_id
      ? levels.find((l) => l.id === filters.class_level_id)?.name
      : null;

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Dashboard" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-5">

        {activeSession && (
          <motion.div
            className="flex items-center justify-between bg-white border border-[#E5E7EB] rounded-xl px-5 py-3.5"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="flex items-center gap-3">
              <div className="w-1.5 h-1.5 rounded-full bg-[#16A34A]" />
              <div>
                <p className="text-[13px] font-medium text-[#111827]">Active session — {activeSession.name}</p>
                <p className="text-[12px] text-[#9CA3AF]">
                  {formatDate(activeSession.start_date)} – {formatDate(activeSession.end_date)}
                </p>
              </div>
            </div>
            <Badge variant="success">Active</Badge>
          </motion.div>
        )}

        <StatFilters
          sessions={sessions}
          levels={levels}
          arms={arms}
          value={filters}
          onChange={setFilters}
          derived={derived}
        />

        {filterLabel && (
          <p className="text-[12px] text-[#6B7280]">
            Showing statistics for <span className="font-medium text-[#111827]">{filterLabel}</span>
          </p>
        )}

        {error ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : loading && !overview ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E5E7EB] h-[100px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Students" value={toNumber(overview?.students.total)} icon={GraduationCap} delay={0} />
            <StatCard title="Teachers" value={toNumber(overview?.teachers.total)} icon={Users} delay={0.04} />
            <StatCard title="Revenue" value={toNumber(overview?.revenue.total)} prefix="₦" decimals={2} icon={Wallet} delay={0.08} />
            <StatCard title="Branches" value={toNumber(overview?.branches.total)} icon={Building2} delay={0.12} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <motion.div
            className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Recent enrollments</p>
              <Link href="/enrollments" className="text-[12px] font-medium text-[#1B3A8E] hover:underline">View all</Link>
            </div>
            {loading ? (
              <Spinner className="py-14" />
            ) : enrollments.length === 0 ? (
              <div className="py-14 flex flex-col items-center gap-2">
                <CalendarDays size={22} className="text-[#D1D5DB]" />
                <p className="text-[13px] text-[#9CA3AF]">No enrollments for this selection</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[520px]">
                  <thead>
                    <tr className="border-b border-[#F3F4F6]">
                      <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                      <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                      <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Enrolled</th>
                      <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enrollments.map((e) => (
                      <tr key={e.id} className="border-b border-[#F9FAFB] last:border-0">
                        <td className="px-5 py-3.5">
                          <Link href={`/students/${e.student_id}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                            {e.student_first_name} {e.student_last_name}
                          </Link>
                          <p className="text-[11px] text-[#9CA3AF]">{e.admission_number}</p>
                        </td>
                        <td className="px-5 py-3.5 text-[13px] text-[#374151]">{e.class_level_name} {e.class_arm_name}</td>
                        <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{formatDate(e.enrollment_date)}</td>
                        <td className="px-5 py-3.5"><Badge status={e.status}>{e.status}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>

          <motion.div
            className="bg-white rounded-xl border border-[#E5E7EB] p-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Quick actions</p>
            <div className="space-y-1.5">
              {[
                { label: "Manage students", href: "/students" },
                { label: "Manage teachers", href: "/teachers" },
                { label: "Manage parents", href: "/parents" },
                { label: "Class enrollments", href: "/enrollments" },
                { label: "Timetable", href: "/timetable" },
                { label: "Announcements", href: "/announcements" },
                { label: "View reports", href: "/reports" },
              ].map((action) => (
                <Link
                  key={action.label}
                  href={action.href}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#F9FAFB] text-[13px] text-[#374151] hover:text-[#111827] transition-colors group"
                >
                  {action.label}
                  <span className="text-[#D1D5DB] group-hover:text-[#9CA3AF] transition-colors text-xs">→</span>
                </Link>
              ))}
            </div>
          </motion.div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <motion.div
            className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
          >
            <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Fee collection</p>
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: "Billed", value: billed, color: "text-[#111827]" },
                { label: "Collected", value: collected, color: "text-[#15803D]" },
                { label: "Outstanding", value: outstanding, color: "text-[#B45309]" },
              ].map((item) => (
                <div key={item.label}>
                  <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">{item.label}</p>
                  <p className={`mt-1.5 text-[18px] font-semibold tracking-tight ${item.color}`}>
                    {formatNaira(item.value)}
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-5">
              <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
                <motion.div
                  className="h-full rounded-full bg-[#16A34A]"
                  initial={{ width: 0 }}
                  animate={{ width: `${billed > 0 ? Math.min(100, Math.round((collected / billed) * 100)) : 0}%` }}
                  transition={{ duration: 0.6, ease: "easeOut" }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-[#9CA3AF]">
                {billed > 0 ? Math.round((collected / billed) * 100) : 0}% of billed fees collected across {feeStudents.length} students
              </p>
            </div>
          </motion.div>

          <motion.div
            className="bg-white rounded-xl border border-[#E5E7EB] p-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.32 }}
          >
            <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Fee status split</p>
            {donutTotal === 0 ? (
              <div className="h-[240px] flex items-center justify-center">
                <p className="text-[13px] text-[#9CA3AF]">No invoices issued yet</p>
              </div>
            ) : (
              <ApexChart type="donut" height={240} options={donutOptions} series={donutSeries} />
            )}
          </motion.div>
        </div>
      </main>
    </div>
  );
}
