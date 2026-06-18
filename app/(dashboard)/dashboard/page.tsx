"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { GraduationCap, Users, CreditCard, CalendarDays, CheckCircle2 } from "lucide-react";
import Header from "@/components/layout/header";
import StatCard from "@/components/ui/stat-card";
import Badge from "@/components/ui/badge";
import { studentsApi, teachersApi, paymentsApi, sessionsApi } from "@/lib/api";
import { Payment, AcademicSession } from "@/lib/types";

const ApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export default function AdminDashboardPage() {
  const [studentCount, setStudentCount] = useState(0);
  const [teacherCount, setTeacherCount] = useState(0);
  const [pendingPayments, setPendingPayments] = useState<Payment[]>([]);
  const [activeSession, setActiveSession] = useState<AcademicSession | null>(null);
  const [paymentCounts, setPaymentCounts] = useState({ pending: 0, paid: 0, partial: 0, overdue: 0 });
  const [chartsReady, setChartsReady] = useState(false);

  useEffect(() => {
    async function load() {
      const [stuRes, teachRes, payRes, sessRes, paidRes, partialRes, overdueRes] =
        await Promise.allSettled([
          studentsApi.list({ limit: 1 }),
          teachersApi.list({ limit: 1 }),
          paymentsApi.list({ status: "PENDING", limit: 5 }),
          sessionsApi.list({ limit: 20 }),
          paymentsApi.list({ status: "PAID", limit: 1 }),
          paymentsApi.list({ status: "PARTIAL", limit: 1 }),
          paymentsApi.list({ status: "OVERDUE", limit: 1 }),
        ]);

      if (stuRes.status === "fulfilled") setStudentCount(stuRes.value.data.pagination.total);
      if (teachRes.status === "fulfilled") setTeacherCount(teachRes.value.data.pagination.total);
      if (payRes.status === "fulfilled") setPendingPayments(payRes.value.data.data);
      if (sessRes.status === "fulfilled") {
        setActiveSession(sessRes.value.data.data.find((s: AcademicSession) => s.is_active) ?? null);
      }

      const pending = payRes.status === "fulfilled" ? payRes.value.data.pagination.total : 0;
      const paid = paidRes.status === "fulfilled" ? paidRes.value.data.pagination.total : 0;
      const partial = partialRes.status === "fulfilled" ? partialRes.value.data.pagination.total : 0;
      const overdue = overdueRes.status === "fulfilled" ? overdueRes.value.data.pagination.total : 0;
      setPaymentCounts({ pending, paid, partial, overdue });
      setChartsReady(true);
    }
    load();
  }, []);

  const totalPayments = paymentCounts.pending + paymentCounts.paid + paymentCounts.partial + paymentCounts.overdue;

  const donutOptions: ApexCharts.ApexOptions = {
    chart: { toolbar: { show: false }, fontFamily: "inherit", background: "transparent", type: "donut" },
    labels: ["Pending", "Paid", "Partial", "Overdue"],
    colors: ["#C9A020", "#16A34A", "#1B3A8E", "#DC2626"],
    legend: {
      position: "bottom",
      fontSize: "12px",
      labels: { colors: "#6B7280" },
      markers: { size: 6 },
    },
    dataLabels: {
      enabled: true,
      formatter: (v: number) => `${Math.round(v)}%`,
      style: { fontSize: "11px", colors: ["#fff"] },
      dropShadow: { enabled: false },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "62%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Total",
              fontSize: "11px",
              color: "#9CA3AF",
              formatter: () => String(totalPayments),
            },
          },
        },
      },
    },
    stroke: { width: 2, colors: ["#fff"] },
    tooltip: { style: { fontSize: "12px" } },
  };

  const barOptions: ApexCharts.ApexOptions = {
    chart: { toolbar: { show: false }, fontFamily: "inherit", background: "transparent", type: "bar" },
    plotOptions: { bar: { horizontal: false, columnWidth: "45%", borderRadius: 5, borderRadiusApplication: "end" } },
    dataLabels: { enabled: false },
    xaxis: {
      categories: ["Students", "Teachers"],
      labels: { style: { colors: "#9CA3AF", fontSize: "12px" } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: "#9CA3AF", fontSize: "11px" } } },
    grid: { borderColor: "#F3F4F6", yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
    colors: ["#1B3A8E"],
    tooltip: { style: { fontSize: "12px" } },
    fill: { opacity: 1 },
  };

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
                <p className="text-[13px] font-medium text-[#111827]">
                  Active session — {activeSession.name}
                </p>
                <p className="text-[12px] text-[#9CA3AF]">
                  {new Date(activeSession.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                  {" – "}
                  {new Date(activeSession.end_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                </p>
              </div>
            </div>
            <Badge variant="success">Active</Badge>
          </motion.div>
        )}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard title="Students" value={studentCount} icon={GraduationCap} delay={0} />
          <StatCard title="Teachers" value={teacherCount} icon={Users} delay={0.04} />
          <StatCard title="Pending Payments" value={paymentCounts.pending} icon={CreditCard} delay={0.08} />
          <StatCard title="Sessions" value={0} icon={CalendarDays} delay={0.12} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <motion.div
            className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Pending Payments</p>
              <span className="text-[12px] text-[#9CA3AF]">{paymentCounts.pending} awaiting approval</span>
            </div>
            {pendingPayments.length === 0 ? (
              <div className="py-14 flex flex-col items-center gap-2">
                <CheckCircle2 size={24} className="text-[#D1D5DB]" />
                <p className="text-[13px] text-[#9CA3AF]">No pending payments</p>
              </div>
            ) : (
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Method</th>
                    <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Amount</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pendingPayments.map((p) => (
                    <tr key={p.id} className="border-b border-[#F9FAFB] last:border-0">
                      <td className="px-5 py-3.5">
                        <p className="text-[13px] font-medium text-[#111827]">{p.first_name} {p.last_name}</p>
                        <p className="text-[11px] text-[#9CA3AF]">{p.admission_number}</p>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">{p.payment_method.replace(/_/g, " ")}</td>
                      <td className="px-5 py-3.5 text-right text-[13px] font-medium text-[#111827]">₦{Number(p.amount).toLocaleString()}</td>
                      <td className="px-5 py-3.5"><Badge status={p.status}>{p.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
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
                { label: "Class & enrollment", href: "/classes" },
                { label: "Academic sessions", href: "/sessions" },
                { label: "Review payments", href: "/payments" },
                { label: "View reports", href: "/reports" },
              ].map((action) => (
                <a
                  key={action.label}
                  href={action.href}
                  className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-[#F9FAFB] text-[13px] text-[#374151] hover:text-[#111827] transition-colors group"
                >
                  {action.label}
                  <span className="text-[#D1D5DB] group-hover:text-[#9CA3AF] transition-colors text-xs">→</span>
                </a>
              ))}
            </div>
          </motion.div>
        </div>

        {chartsReady && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <motion.div
              className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.28 }}
            >
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Payment Status Distribution</p>
              {totalPayments === 0 ? (
                <div className="h-[240px] flex items-center justify-center">
                  <p className="text-[13px] text-[#9CA3AF]">No payment data yet</p>
                </div>
              ) : (
                <ApexChart
                  type="donut"
                  height={240}
                  options={donutOptions}
                  series={[paymentCounts.pending, paymentCounts.paid, paymentCounts.partial, paymentCounts.overdue]}
                />
              )}
            </motion.div>

            <motion.div
              className="bg-white rounded-xl border border-[#E5E7EB] p-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.32 }}
            >
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Branch Headcount</p>
              <ApexChart
                type="bar"
                height={240}
                options={barOptions}
                series={[{ name: "Count", data: [studentCount, teacherCount] }]}
              />
            </motion.div>
          </div>
        )}

      </main>
    </div>
  );
}
