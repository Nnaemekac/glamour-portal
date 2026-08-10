"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Building2, GraduationCap, Users, TrendingUp } from "lucide-react";
import Header from "@/components/layout/header";
import StatCard from "@/components/ui/stat-card";
import { analyticsApi } from "@/lib/api";
import { toNumber } from "@/lib/format";
import { AnalyticsOverview, BranchAnalytics } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";

const ApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

export default function SuperDashboardPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [branches, setBranches] = useState<BranchAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setError(null);
      try {
        const [ovRes, brRes] = await Promise.all([
          analyticsApi.overview(),
          analyticsApi.perBranch(),
        ]);
        setOverview(ovRes.data);
        setBranches(brRes.data);
      } catch (err: unknown) {
        setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load analytics");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const branchNames = branches.map((b) => b.name);
  const branchTotal = toNumber(overview?.branches.total);
  const branchActive = toNumber(overview?.branches.active);
  const activePct = branchTotal ? Math.round((branchActive / branchTotal) * 100) : 0;

  const headcountOptions: ApexCharts.ApexOptions = {
    chart: { toolbar: { show: false }, fontFamily: "inherit", background: "transparent", type: "bar" },
    plotOptions: { bar: { columnWidth: "50%", borderRadius: 4, borderRadiusApplication: "end" } },
    dataLabels: { enabled: false },
    xaxis: {
      categories: branchNames,
      labels: { style: { colors: "#9CA3AF", fontSize: "11px" } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: "#9CA3AF", fontSize: "11px" } } },
    grid: { borderColor: "#F3F4F6", yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
    colors: ["#1B3A8E", "#C9A020"],
    legend: {
      position: "top",
      horizontalAlign: "right",
      fontSize: "12px",
      labels: { colors: "#6B7280" },
      markers: { size: 6 },
    },
    tooltip: { style: { fontSize: "12px" } },
  };

  const radialOptions: ApexCharts.ApexOptions = {
    chart: { toolbar: { show: false }, fontFamily: "inherit", background: "transparent", type: "radialBar" },
    plotOptions: {
      radialBar: {
        startAngle: -135,
        endAngle: 135,
        hollow: { size: "60%" },
        track: { background: "#F3F4F6", strokeWidth: "100%" },
        dataLabels: {
          name: { show: true, fontSize: "11px", color: "#9CA3AF", offsetY: 20 },
          value: { show: true, fontSize: "26px", fontWeight: 600, color: "#111827", offsetY: -10 },
        },
      },
    },
    colors: ["#1B3A8E"],
    labels: ["Active"],
    stroke: { lineCap: "round" },
  };

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Platform Overview" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-6">

        {loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-white rounded-xl border border-[#E5E7EB] h-[100px] animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Total Branches" value={branchTotal} icon={Building2} delay={0} />
            <StatCard title="Active Branches" value={branchActive} icon={TrendingUp} delay={0.04} />
            <StatCard title="Total Students" value={toNumber(overview?.students.total)} icon={GraduationCap} delay={0.08} />
            <StatCard title="Total Teachers" value={toNumber(overview?.teachers.total)} icon={Users} delay={0.12} />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <motion.div
            className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
          >
            <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Branch Breakdown</p>
            </div>
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Branch</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Students</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teachers</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Revenue</th>
                </tr>
              </thead>
              <tbody>
                {error ? (
                  <tr><td colSpan={4}><ErrorState message={error} /></td></tr>
                ) : branches.length === 0 ? (
                  <tr><td colSpan={4}><EmptyState icon={Building2} title="No branch data yet" /></td></tr>
                ) : branches.map((b, i) => (
                  <motion.tr
                    key={b.id}
                    className="border-b border-[#F9FAFB] last:border-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.22 + i * 0.04 }}
                  >
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{b.name}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{b.student_count}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{b.teacher_count}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] font-medium text-[#111827]">
                      ₦{Number(b.total_revenue).toLocaleString()}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>

          <motion.div
            className="bg-white rounded-xl border border-[#E5E7EB] p-5"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-1">Total Revenue</p>
            <p className="text-[32px] font-semibold text-[#111827] tracking-tight leading-none mt-3">
              ₦{Number(overview?.revenue.total ?? 0).toLocaleString()}
            </p>
            <p className="text-[12px] text-[#9CA3AF] mt-1">Across all branches</p>

            {branches.length > 0 && (
              <div className="mt-6 pt-5 border-t border-[#F3F4F6] space-y-4">
                <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Revenue split</p>
                {branches.map((b) => {
                  const pct = overview?.revenue.total
                    ? Math.round((Number(b.total_revenue) / Number(overview.revenue.total)) * 100)
                    : 0;
                  return (
                    <div key={b.id}>
                      <div className="flex justify-between text-[12px] mb-1.5">
                        <span className="text-[#374151] font-medium">{b.name}</span>
                        <span className="text-[#6B7280]">{pct}%</span>
                      </div>
                      <div className="h-1 bg-[#F3F4F6] rounded-full overflow-hidden">
                        <motion.div
                          className="h-full bg-[#1B3A8E] rounded-full"
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.5, duration: 0.6 }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </motion.div>
        </div>

        {!loading && !error && branches.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <motion.div
              className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Headcount by Branch</p>
              <ApexChart
                type="bar"
                height={220}
                options={headcountOptions}
                series={[
                  { name: "Students", data: branches.map((b) => toNumber(b.student_count)) },
                  { name: "Teachers", data: branches.map((b) => toNumber(b.teacher_count)) },
                ]}
              />
            </motion.div>

            <motion.div
              className="bg-white rounded-xl border border-[#E5E7EB] p-5 flex flex-col"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.34 }}
            >
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-1">Branch Activity</p>
              <div className="flex-1 flex items-center justify-center">
                <ApexChart
                  type="radialBar"
                  height={220}
                  options={radialOptions}
                  series={[activePct]}
                />
              </div>
              <div className="mt-2 flex justify-around text-center">
                <div>
                  <p className="text-[20px] font-semibold text-[#111827]">{branchActive}</p>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">Active</p>
                </div>
                <div>
                  <p className="text-[20px] font-semibold text-[#111827]">{branchTotal - branchActive}</p>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">Inactive</p>
                </div>
                <div>
                  <p className="text-[20px] font-semibold text-[#111827]">{branchTotal}</p>
                  <p className="text-[11px] text-[#9CA3AF] mt-0.5">Total</p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
}
