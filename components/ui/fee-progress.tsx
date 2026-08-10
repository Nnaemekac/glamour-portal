"use client";

import { motion } from "framer-motion";
import clsx from "clsx";
import Badge from "./badge";
import { formatNaira, toNumber } from "@/lib/format";
import type { InvoiceStatus } from "@/lib/types";

interface FeeProgressProps {
  total?: string | number | null;
  paid?: string | number | null;
  balance?: string | number | null;
  status?: InvoiceStatus | string | null;
  dueDate?: string | null;
  compact?: boolean;
}

function barColor(pct: number, status?: string | null) {
  if (status === "OVERDUE") return "bg-[#DC2626]";
  if (pct >= 100) return "bg-[#16A34A]";
  if (pct > 0) return "bg-[#C9A020]";
  return "bg-[#E5E7EB]";
}

export function feePercent(total?: string | number | null, paid?: string | number | null) {
  const t = toNumber(total);
  const p = toNumber(paid);
  if (t <= 0) return p > 0 ? 100 : 0;
  return Math.max(0, Math.min(100, Math.round((p / t) * 100)));
}

export default function FeeProgress({ total, paid, balance, status, dueDate, compact }: FeeProgressProps) {
  const hasInvoice = total !== null && total !== undefined && total !== "";

  if (!hasInvoice) {
    return <span className="text-[12px] text-[#D1D5DB]">No invoice</span>;
  }

  const pct = feePercent(total, paid);
  const outstanding = balance ?? toNumber(total) - toNumber(paid);

  if (compact) {
    return (
      <div className="min-w-[130px]">
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className="text-[11px] font-medium text-[#374151]">{pct}%</span>
          <span className="text-[11px] text-[#9CA3AF]">{formatNaira(outstanding)} left</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
          <motion.div
            className={clsx("h-full rounded-full", barColor(pct, status))}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="px-5 py-5 space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Paid so far</p>
          <p className="mt-1 text-[22px] font-semibold text-[#111827] leading-none tracking-tight">
            {formatNaira(paid)}
          </p>
          <p className="mt-1.5 text-[12px] text-[#6B7280]">of {formatNaira(total)} billed</p>
        </div>
        <div className="text-right">
          {status && <Badge status={String(status)}>{String(status)}</Badge>}
          <p className="mt-2 text-[12px] text-[#6B7280]">
            {formatNaira(outstanding)} outstanding
          </p>
        </div>
      </div>

      <div>
        <div className="h-2 w-full rounded-full bg-[#F3F4F6] overflow-hidden">
          <motion.div
            className={clsx("h-full rounded-full", barColor(pct, status))}
            initial={{ width: 0 }}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: "easeOut" }}
          />
        </div>
        <div className="mt-1.5 flex items-center justify-between">
          <span className="text-[11px] font-medium text-[#374151]">{pct}% complete</span>
          {dueDate && (
            <span className="text-[11px] text-[#9CA3AF]">
              Due {new Date(dueDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
