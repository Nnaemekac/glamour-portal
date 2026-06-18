"use client";

import { motion } from "framer-motion";
import CountUp from "react-countup";
import { LucideIcon } from "lucide-react";

interface StatCardProps {
  title: string;
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  icon: LucideIcon;
  trend?: { value: number; positive: boolean };
  delay?: number;
}

export default function StatCard({
  title,
  value,
  prefix,
  suffix,
  decimals = 0,
  icon: Icon,
  trend,
  delay = 0,
}: StatCardProps) {
  return (
    <motion.div
      className="bg-white rounded-xl border border-[#E5E7EB] p-5"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay }}
    >
      <div className="flex items-start justify-between">
        <p className="text-[12px] font-medium text-[#6B7280] uppercase tracking-wide">{title}</p>
        <Icon size={16} className="text-[#9CA3AF]" />
      </div>
      <p className="mt-3 text-[28px] font-semibold text-[#111827] leading-none tracking-tight">
        {prefix}
        <CountUp end={value} duration={1.2} decimals={decimals} separator="," />
        {suffix}
      </p>
      {trend && (
        <p className={`mt-2 text-[12px] font-medium ${trend.positive ? "text-[#15803D]" : "text-[#B91C1C]"}`}>
          {trend.positive ? "↑" : "↓"} {trend.value}% from last term
        </p>
      )}
    </motion.div>
  );
}
