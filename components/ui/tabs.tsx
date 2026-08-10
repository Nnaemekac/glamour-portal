"use client";

import { LucideIcon } from "lucide-react";

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

interface TabsProps<T extends string> {
  tabs: TabItem<T>[];
  active: T;
  onChange: (id: T) => void;
}

export default function Tabs<T extends string>({ tabs, active, onChange }: TabsProps<T>) {
  return (
    <div className="inline-flex bg-white border border-[#E5E7EB] rounded-lg p-0.5 gap-0.5">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
            active === t.id ? "bg-[#111827] text-white" : "text-[#6B7280] hover:text-[#374151]"
          }`}
        >
          {t.icon && <t.icon size={14} />}
          {t.label}
          {t.count !== undefined && (
            <span
              className={`text-[11px] rounded px-1.5 py-0.5 ${
                active === t.id ? "bg-white/15 text-white" : "bg-[#F3F4F6] text-[#9CA3AF]"
              }`}
            >
              {t.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
