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
import ImageUpload from "@/components/ui/image-upload";
import { apiError, parentsApi } from "@/lib/api";
import type { Parent } from "@/lib/types";

const schema = z.object({
  first_name: z.string().min(1, "Required"),
  last_name: z.string().min(1, "Required"),
  email: z.string().optional(),
  phone: z.string().optional(),
  alternate_phone: z.string().optional(),
  occupation: z.string().optional(),
  address: z.string().optional(),
  is_active: z.boolean().optional(),
});

type FormData = z.infer<typeof schema>;

function blank(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export default function ParentForm({ parent }: { parent?: Parent }) {
  const router = useRouter();
  const isEdit = !!parent;
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: parent
      ? {
          first_name: parent.first_name,
          last_name: parent.last_name,
          email: parent.email ?? "",
          phone: parent.phone ?? "",
          alternate_phone: parent.alternate_phone ?? "",
          occupation: parent.occupation ?? "",
          address: parent.address ?? "",
          is_active: parent.is_active,
        }
      : { is_active: true },
  });

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      const payload = {
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        email: blank(data.email),
        phone: blank(data.phone),
        alternate_phone: blank(data.alternate_phone),
        occupation: blank(data.occupation),
        address: blank(data.address),
        is_active: data.is_active ?? true,
      };

      if (isEdit) {
        await parentsApi.update(parent.id, payload);
        if (photo) await parentsApi.uploadPassport(parent.id, payload.first_name, photo);
        toast.success("Parent updated");
        router.push(`/parents/${parent.id}`);
        router.refresh();
      } else {
        const res = await parentsApi.create(payload);
        const created = res.data;
        if (photo) await parentsApi.uploadPassport(created.id, payload.first_name, photo);
        toast.success("Parent created");
        router.push(`/parents/${created.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update parent" : "Failed to create parent"));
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
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Parent details</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <ImageUpload currentUrl={parent?.passport_url} file={photo} onChange={setPhoto} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="First name" placeholder="Ngozi" error={errors.first_name?.message} {...register("first_name")} />
            <Input label="Last name" placeholder="Okafor" error={errors.last_name?.message} {...register("last_name")} />
          </div>
          <Input label="Occupation" placeholder="Civil engineer" {...register("occupation")} />
        </div>
      </motion.section>

      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.05 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Contact</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Phone" placeholder="08012345678" {...register("phone")} />
            <Input label="Alternate phone" placeholder="08087654321" {...register("alternate_phone")} />
          </div>
          <Input label="Email" type="email" placeholder="parent@email.com" {...register("email")} />
          <Input label="Home address" placeholder="12 Wetheral Road, Owerri" {...register("address")} />
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input type="checkbox" {...register("is_active")} className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]" />
            <span className="text-[13px] text-[#374151]">Active</span>
          </label>
        </div>
      </motion.section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/parents/${parent.id}` : "/parents")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create parent"}
        </Button>
      </div>
    </form>
  );
}
