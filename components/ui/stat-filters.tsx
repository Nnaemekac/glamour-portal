"use client";

import Select from "./select";
import type { AcademicSession } from "@/lib/types";
import type { ClassArmOption, ClassLevelOption } from "@/lib/use-class-arms";

export interface StatFilterValue {
  session_id: string;
  class_level_id: string;
  class_arm_id: string;
}

interface StatFiltersProps {
  sessions: AcademicSession[];
  levels: ClassLevelOption[];
  arms: ClassArmOption[];
  value: StatFilterValue;
  onChange: (value: StatFilterValue) => void;
  derived?: boolean;
}

export default function StatFilters({ sessions, levels, arms, value, onChange, derived }: StatFiltersProps) {
  const visibleArms = value.class_level_id
    ? arms.filter((a) => a.level_id === value.class_level_id || a.level_id === null)
    : arms;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <Select
          options={sessions.map((s) => ({ label: s.is_active ? `${s.name} (active)` : s.name, value: s.id }))}
          placeholder="All sessions"
          value={value.session_id}
          onChange={(e) => onChange({ ...value, session_id: e.target.value })}
          className="w-44"
        />
        <Select
          options={levels.map((l) => ({ label: l.name, value: l.id }))}
          placeholder="All class levels"
          value={value.class_level_id}
          onChange={(e) => onChange({ ...value, class_level_id: e.target.value, class_arm_id: "" })}
          className="w-44"
        />
        <Select
          options={visibleArms.map((a) => ({ label: a.label, value: a.id }))}
          placeholder="All classes"
          value={value.class_arm_id}
          onChange={(e) => onChange({ ...value, class_arm_id: e.target.value })}
          className="w-44"
        />
        {(value.session_id || value.class_level_id || value.class_arm_id) && (
          <button
            onClick={() => onChange({ session_id: "", class_level_id: "", class_arm_id: "" })}
            className="px-3 py-2 rounded-lg text-[12px] font-medium text-[#6B7280] hover:text-[#111827] hover:bg-[#F3F4F6] transition-colors"
          >
            Clear filters
          </button>
        )}
      </div>
      {derived && (levels.length > 0 || arms.length > 0) && (
        <p className="text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2.5">
          The class list endpoint is not mounted on the API, so these class filters are rebuilt from existing
          teacher and enrollment records. Classes with no teacher and no students yet will not appear.
        </p>
      )}
    </div>
  );
}
