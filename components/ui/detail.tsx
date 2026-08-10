"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";
import clsx from "clsx";

interface DetailCardProps {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  delay?: number;
  className?: string;
}

export function DetailCard({ title, action, children, delay = 0, className }: DetailCardProps) {
  return (
    <motion.section
      className={clsx("bg-white rounded-xl border border-[#E5E7EB] overflow-hidden", className)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay }}
    >
      <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between gap-3">
        <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">{title}</p>
        {action}
      </div>
      {children}
    </motion.section>
  );
}

export function DetailGrid({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 px-5 py-5">{children}</dl>;
}

interface DetailRowProps {
  label: string;
  value?: ReactNode;
  mono?: boolean;
  wide?: boolean;
}

export function DetailRow({ label, value, mono, wide }: DetailRowProps) {
  const empty = value === null || value === undefined || value === "" ;
  return (
    <div className={clsx("min-w-0", wide && "sm:col-span-2")}>
      <dt className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">{label}</dt>
      <dd
        className={clsx(
          "mt-1 text-[13px] break-words",
          mono && "font-mono text-[12px]",
          empty ? "text-[#D1D5DB]" : "text-[#111827]"
        )}
      >
        {empty ? "—" : value}
      </dd>
    </div>
  );
}
