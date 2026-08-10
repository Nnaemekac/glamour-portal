"use client";

import { useCallback, useEffect, useState } from "react";
import { classesApi, enrollmentsApi, teachersApi } from "./api";

export interface ClassArmOption {
  id: string;
  name: string;
  level_id: string | null;
  level_name: string | null;
  label: string;
}

export interface ClassLevelOption {
  id: string;
  name: string;
}

export function useClassArms() {
  const [arms, setArms] = useState<ClassArmOption[]>([]);
  const [levels, setLevels] = useState<ClassLevelOption[]>([]);
  const [derived, setDerived] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await classesApi.getArms();
      setArms(
        res.data.map((a) => ({
          id: a.id,
          name: a.name,
          level_id: a.level_id,
          level_name: a.level_name,
          label: `${a.level_name ?? ""} ${a.name}`.trim(),
        }))
      );
      setLevels(
        dedupe(
          res.data
            .filter((a) => a.level_id)
            .map((a) => ({ id: a.level_id, name: a.level_name ?? a.level_id }))
        )
      );
      setDerived(false);
      setLoading(false);
      return;
    } catch {
      setDerived(true);
    }

    const armMap = new Map<string, ClassArmOption>();
    const levelMap = new Map<string, ClassLevelOption>();

    const [teacherRes, enrollmentRes] = await Promise.allSettled([
      teachersApi.list({ limit: 100 }),
      enrollmentsApi.list({ limit: 100 }),
    ]);

    if (teacherRes.status === "fulfilled") {
      for (const t of teacherRes.value.data.data) {
        for (const c of t.assigned_classes ?? []) {
          if (!c.class_arm_id) continue;
          armMap.set(c.class_arm_id, {
            id: c.class_arm_id,
            name: c.class_arm_name,
            level_id: c.class_level_id ?? null,
            level_name: c.class_level_name ?? null,
            label: `${c.class_level_name ?? ""} ${c.class_arm_name}`.trim(),
          });
          if (c.class_level_id) levelMap.set(c.class_level_id, { id: c.class_level_id, name: c.class_level_name });
        }
        for (const s of t.assigned_subjects ?? []) {
          if (!s.class_arm_id) continue;
          armMap.set(s.class_arm_id, {
            id: s.class_arm_id,
            name: s.class_arm_name,
            level_id: s.class_level_id ?? null,
            level_name: s.class_level_name ?? null,
            label: `${s.class_level_name ?? ""} ${s.class_arm_name}`.trim(),
          });
          if (s.class_level_id) levelMap.set(s.class_level_id, { id: s.class_level_id, name: s.class_level_name });
        }
      }
    }

    if (enrollmentRes.status === "fulfilled") {
      for (const e of enrollmentRes.value.data.data) {
        if (!e.class_arm_id || armMap.has(e.class_arm_id)) continue;
        armMap.set(e.class_arm_id, {
          id: e.class_arm_id,
          name: e.class_arm_name,
          level_id: null,
          level_name: e.class_level_name ?? null,
          label: `${e.class_level_name ?? ""} ${e.class_arm_name}`.trim(),
        });
      }
    }

    setArms([...armMap.values()].sort((a, b) => a.label.localeCompare(b.label)));
    setLevels([...levelMap.values()].sort((a, b) => a.name.localeCompare(b.name)));
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  return { arms, levels, derived, loading, reload: load };
}

function dedupe(items: ClassLevelOption[]) {
  const map = new Map<string, ClassLevelOption>();
  for (const i of items) map.set(i.id, i);
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
}
