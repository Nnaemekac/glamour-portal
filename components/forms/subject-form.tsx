"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import { apiError, subjectsApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import type { Subject } from "@/lib/types";

const schema = z.object({
  name: z.string().min(1, "Required"),
  code: z.string().min(1, "Required"),
  description: z.string().optional(),
  class_level_id: z.string().optional(),
  is_elective: z.boolean().optional(),
});

type FormData = z.infer<typeof schema>;

function blank(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export default function SubjectForm({ subject }: { subject?: Subject }) {
  const router = useRouter();
  const isEdit = !!subject;
  const [submitting, setSubmitting] = useState(false);
  const { levels } = useClassArms();

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: subject
      ? {
          name: subject.name,
          code: subject.code,
          description: subject.description ?? "",
          class_level_id: subject.class_level_id ?? "",
          is_elective: subject.is_elective,
        }
      : { is_elective: false },
  });

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      const payload = {
        name: data.name.trim(),
        code: data.code.trim(),
        description: blank(data.description),
        class_level_id: blank(data.class_level_id),
        is_elective: data.is_elective ?? false,
      };
      if (isEdit) {
        await subjectsApi.update(subject.id, payload);
        toast.success("Subject updated");
        router.push(`/subjects/${subject.id}`);
        router.refresh();
      } else {
        const res = await subjectsApi.create(payload);
        toast.success("Subject created");
        router.push(`/subjects/${res.data.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update subject" : "Failed to create subject"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Subject details</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Subject name" placeholder="Mathematics" error={errors.name?.message} {...register("name")} />
            <Input label="Code" placeholder="MTH101" error={errors.code?.message} {...register("code")} />
          </div>
          <Select
            label="Class level"
            options={levels.map((l) => ({ label: l.name, value: l.id }))}
            placeholder={levels.length ? "All levels" : "No class levels available"}
            {...register("class_level_id")}
          />
          <Textarea label="Description" rows={3} placeholder="What this subject covers…" {...register("description")} />
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" {...register("is_elective")} className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]" />
            <span className="text-[13px] text-[#374151]">Elective subject</span>
          </label>
        </div>
      </motion.section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/subjects/${subject.id}` : "/subjects")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create subject"}
        </Button>
      </div>
    </form>
  );
}
