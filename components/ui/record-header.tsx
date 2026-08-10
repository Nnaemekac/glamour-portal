"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { ReactNode } from "react";
import Avatar from "./avatar";

interface RecordHeaderProps {
  backHref: string;
  backLabel: string;
  title: string;
  subtitle?: ReactNode;
  meta?: ReactNode;
  avatar?: { src?: string | null; firstName?: string | null; lastName?: string | null };
  actions?: ReactNode;
}

export default function RecordHeader({
  backHref,
  backLabel,
  title,
  subtitle,
  meta,
  avatar,
  actions,
}: RecordHeaderProps) {
  return (
    <div className="space-y-4">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
      >
        <ArrowLeft size={13} />
        {backLabel}
      </Link>

      <motion.div
        className="bg-white rounded-xl border border-[#E5E7EB] px-5 py-5 flex items-start justify-between gap-4 flex-wrap"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div className="flex items-center gap-4 min-w-0">
          {avatar && (
            <Avatar src={avatar.src} firstName={avatar.firstName} lastName={avatar.lastName} size="lg" />
          )}
          <div className="min-w-0">
            <h2 className="text-[18px] font-semibold text-[#111827] tracking-tight truncate">{title}</h2>
            {subtitle && <div className="mt-1 text-[13px] text-[#6B7280]">{subtitle}</div>}
            {meta && <div className="mt-2.5 flex items-center gap-2 flex-wrap">{meta}</div>}
          </div>
        </div>
        {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
      </motion.div>
    </div>
  );
}
