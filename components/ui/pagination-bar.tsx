"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Pagination } from "@/lib/types";

interface PaginationBarProps {
  pagination: Pagination;
  page: number;
  onPage: (page: number) => void;
}

export default function PaginationBar({ pagination, page, onPage }: PaginationBarProps) {
  if (pagination.pages <= 1) return null;
  return (
    <div className="px-5 py-3.5 border-t border-[#F3F4F6] flex items-center justify-between">
      <span className="text-[12px] text-[#9CA3AF]">
        Page {page} of {pagination.pages} · {pagination.total} total
      </span>
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPage(Math.max(1, page - 1))}
          disabled={page === 1}
          className="p-1.5 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={14} />
        </button>
        <button
          onClick={() => onPage(Math.min(pagination.pages, page + 1))}
          disabled={page === pagination.pages}
          className="p-1.5 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:bg-[#F9FAFB] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
