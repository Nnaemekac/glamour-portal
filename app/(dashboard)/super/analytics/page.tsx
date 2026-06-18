"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "framer-motion";
import { Building2, GraduationCap, Users, TrendingUp } from "lucide-react";
import Header from "@/components/layout/header";
import StatCard from "@/components/ui/stat-card";
import ErrorState from "@/components/ui/error-state";
import { analyticsApi } from "@/lib/api";
import { AnalyticsOverview, BranchAnalytics } from "@/lib/types";

const ApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

const PALETTE = ["#1B3A8E", "#C9A020", "#16A34A", "#D97706", "#7C3AED", "#0EA5E9"];

const baseChart = {
  toolbar: { show: false },
  fontFamily: "inherit",
  background: "transparent",
  animations: { enabled: true, speed: 500 },
};

export default function AnalyticsPage() {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [branches, setBranches] = useState<BranchAnalytics[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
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

  useEffect(() => { load(); }, []);

  const branchNames = branches.map((b) => b.name);

  const revenueOptions: ApexCharts.ApexOptions = {
    chart: { ...baseChart, type: "bar" },
    plotOptions: {
      bar: { horizontal: true, borderRadius: 4, borderRadiusApplication: "end", barHeight: "55%" },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: branchNames,
      labels: {
        style: { colors: "#9CA3AF", fontSize: "11px" },
        formatter: (v) => `₦${Number(v).toLocaleString()}`,
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: "#374151", fontSize: "12px" } } },
    grid: { borderColor: "#F3F4F6", xaxis: { lines: { show: true } }, yaxis: { lines: { show: false } } },
    colors: [PALETTE[1]],
    tooltip: {
      y: { formatter: (v) => `₦${Number(v).toLocaleString()}` },
      style: { fontSize: "12px" },
    },
    fill: { opacity: 1 },
  };

  const headcountOptions: ApexCharts.ApexOptions = {
    chart: { ...baseChart, type: "bar" },
    plotOptions: {
      bar: { horizontal: false, columnWidth: "50%", borderRadius: 4, borderRadiusApplication: "end" },
    },
    dataLabels: { enabled: false },
    xaxis: {
      categories: branchNames,
      labels: { style: { colors: "#9CA3AF", fontSize: "11px" } },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    yaxis: { labels: { style: { colors: "#9CA3AF", fontSize: "11px" } } },
    grid: { borderColor: "#F3F4F6", yaxis: { lines: { show: true } }, xaxis: { lines: { show: false } } },
    colors: [PALETTE[0], PALETTE[1]],
    legend: {
      position: "top",
      horizontalAlign: "right",
      fontSize: "12px",
      labels: { colors: "#6B7280" },
      markers: { size: 6 },
    },
    tooltip: { style: { fontSize: "12px" } },
    fill: { opacity: 1 },
  };

  const donutOptions: ApexCharts.ApexOptions = {
    chart: { ...baseChart, type: "donut" },
    labels: branchNames,
    colors: PALETTE,
    legend: {
      position: "bottom",
      fontSize: "12px",
      labels: { colors: "#6B7280" },
      markers: { size: 6 },
    },
    dataLabels: {
      enabled: true,
      formatter: (_v, opts) => `${opts?.w?.globals?.series?.[opts?.seriesIndex] ?? 0}%`,
      style: { fontSize: "11px", colors: ["#fff"] },
      dropShadow: { enabled: false },
    },
    plotOptions: {
      pie: {
        donut: {
          size: "65%",
          labels: {
            show: true,
            total: {
              show: true,
              label: "Total",
              fontSize: "11px",
              color: "#9CA3AF",
              formatter: () => `₦${Number(overview?.revenue.total ?? 0).toLocaleString()}`,
            },
          },
        },
      },
    },
    tooltip: {
      y: { formatter: (v) => `${v}%` },
      style: { fontSize: "12px" },
    },
    stroke: { width: 2, colors: ["#fff"] },
  };

  const totalRevenue = branches.reduce((s, b) => s + Number(b.total_revenue), 0);
  const revenueDonutSeries = branches.map((b) =>
    totalRevenue ? Math.round((Number(b.total_revenue) / totalRevenue) * 100) : 0
  );

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Analytics" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-6">

        {loading ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="bg-white rounded-xl border border-[#E5E7EB] h-[100px] animate-pulse" />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              {[...Array(3)].map((_, i) => (
                <div key={i} className={`bg-white rounded-xl border border-[#E5E7EB] h-[300px] animate-pulse ${i === 0 ? "lg:col-span-2" : ""}`} />
              ))}
            </div>
            <div className="bg-white rounded-xl border border-[#E5E7EB] h-[280px] animate-pulse" />
          </>
        ) : error ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="Total Branches" value={overview?.branches.total ?? 0} icon={Building2} delay={0} />
              <StatCard title="Active Branches" value={overview?.branches.active ?? 0} icon={TrendingUp} delay={0.04} />
              <StatCard title="Total Students" value={overview?.students.total ?? 0} icon={GraduationCap} delay={0.08} />
              <StatCard title="Total Teachers" value={overview?.teachers.total ?? 0} icon={Users} delay={0.12} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <motion.div
                className="lg:col-span-2 bg-white rounded-xl border border-[#E5E7EB] p-5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.16 }}
              >
                <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Students & Teachers by Branch</p>
                <ApexChart
                  type="bar"
                  height={260}
                  options={headcountOptions}
                  series={[
                    { name: "Students", data: branches.map((b) => b.student_count) },
                    { name: "Teachers", data: branches.map((b) => b.teacher_count) },
                  ]}
                />
              </motion.div>

              <motion.div
                className="bg-white rounded-xl border border-[#E5E7EB] p-5"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Revenue Distribution</p>
                {revenueDonutSeries.every((v) => v === 0) ? (
                  <div className="flex items-center justify-center h-[260px]">
                    <p className="text-[13px] text-[#9CA3AF]">No revenue data yet</p>
                  </div>
                ) : (
                  <ApexChart
                    type="donut"
                    height={260}
                    options={donutOptions}
                    series={revenueDonutSeries}
                  />
                )}
              </motion.div>
            </div>

            <motion.div
              className="bg-white rounded-xl border border-[#E5E7EB] p-5"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.24 }}
            >
              <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide mb-4">Revenue by Branch</p>
              <ApexChart
                type="bar"
                height={220}
                options={revenueOptions}
                series={[{ name: "Revenue", data: branches.map((b) => Number(b.total_revenue)) }]}
              />
            </motion.div>
          </>
        )}
      </main>
    </div>
  );
}
