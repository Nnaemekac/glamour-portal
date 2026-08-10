"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import { apiError, classesApi } from "@/lib/api";
import type { ClassArm, ClassLevel } from "@/lib/types";

export default function ClassForm({ arm }: { arm?: ClassArm }) {
  const router = useRouter();
  const isEdit = !!arm;
  const [levels, setLevels] = useState<ClassLevel[]>([]);
  const [loading, setLoading] = useState(!isEdit);
  const [submitting, setSubmitting] = useState(false);

  const [levelId, setLevelId] = useState(arm?.level_id ?? "");
  const [name, setName] = useState(arm?.name ?? "");
  const [capacity, setCapacity] = useState(String(arm?.capacity ?? 40));
  const [isActive, setIsActive] = useState(arm?.is_active ?? true);

  useEffect(() => {
    if (isEdit) return;
    classesApi.getLevels()
      .then((res) => setLevels(res.data))
      .catch(() => setLevels([]))
      .finally(() => setLoading(false));
  }, [isEdit]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || (!isEdit && !levelId)) {
      toast.error("Class level and arm name are required");
      return;
    }
    setSubmitting(true);
    try {
      if (isEdit) {
        await classesApi.updateArm(arm.id, {
          name: name.trim(),
          capacity: Number(capacity) || 40,
          is_active: isActive,
        });
        toast.success("Class updated");
        router.push(`/classes/${arm.id}`);
        router.refresh();
      } else {
        const res = await classesApi.createArm({
          level_id: levelId,
          name: name.trim(),
          capacity: Number(capacity) || 40,
          is_active: isActive,
        });
        toast.success("Class created");
        router.push(`/classes/${res.data.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update class" : "Failed to create class"));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner className="py-24" />;

  return (
    <form onSubmit={submit} className="space-y-4">
      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Class configuration</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          {isEdit ? (
            <Input label="Class level" value={arm.level_name} disabled />
          ) : (
            <Select
              label="Class level"
              options={levels.map((l) => ({ label: l.name, value: l.id }))}
              placeholder={levels.length ? "Select a class level" : "No class levels yet"}
              value={levelId}
              onChange={(e) => setLevelId(e.target.value)}
            />
          )}
          <Input label="Arm name" placeholder="A" value={name} onChange={(e) => setName(e.target.value)} />
          <Input label="Capacity" type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]"
            />
            <span className="text-[13px] text-[#374151]">Active</span>
          </label>
          {!isEdit && levels.length === 0 && (
            <div className="flex items-center justify-between gap-3 text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2.5">
              <p>There are no class levels yet. A class has to sit under one.</p>
              <button
                type="button"
                onClick={() => router.push("/classes")}
                className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline"
              >
                Create one
              </button>
            </div>
          )}
        </div>
      </motion.section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/classes/${arm.id}` : "/classes")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create class"}
        </Button>
      </div>
    </form>
  );
}
