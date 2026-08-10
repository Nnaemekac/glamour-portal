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
import ImageUpload from "@/components/ui/image-upload";
import { apiError, teachersApi } from "@/lib/api";
import { toDateInput } from "@/lib/format";
import type { Teacher } from "@/lib/types";

const schema = z.object({
  first_name: z.string().min(1, "Required"),
  last_name: z.string().min(1, "Required"),
  email: z.string().min(1, "Required"),
  phone: z.string().min(7, "At least 7 digits"),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  qualification: z.string().optional(),
  specialization: z.string().optional(),
  department: z.string().optional(),
  date_employed: z.string().optional(),
  address: z.string().optional(),
  status: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const GENDER_OPTIONS = [
  { label: "Male", value: "Male" },
  { label: "Female", value: "Female" },
];

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "On leave", value: "ON_LEAVE" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Resigned", value: "RESIGNED" },
];

function blank(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export default function TeacherForm({ teacher }: { teacher?: Teacher }) {
  const router = useRouter();
  const isEdit = !!teacher;
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: teacher
      ? {
          first_name: teacher.first_name,
          last_name: teacher.last_name,
          email: teacher.email ?? "",
          phone: teacher.phone ?? "",
          gender: teacher.gender ?? "",
          date_of_birth: toDateInput(teacher.date_of_birth),
          qualification: teacher.qualification ?? "",
          specialization: teacher.specialization ?? "",
          department: teacher.department ?? "",
          date_employed: toDateInput(teacher.date_employed),
          address: teacher.address ?? "",
          status: teacher.status ?? "ACTIVE",
        }
      : undefined,
  });

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      const payload = {
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
        gender: blank(data.gender),
        date_of_birth: blank(data.date_of_birth),
        qualification: blank(data.qualification),
        specialization: blank(data.specialization),
        department: blank(data.department),
        date_employed: blank(data.date_employed),
        address: blank(data.address),
      };

      if (isEdit) {
        await teachersApi.update(teacher.id, { ...payload, status: blank(data.status) });
        if (photo) await teachersApi.uploadPassport(teacher.id, payload.first_name, photo);
        toast.success("Teacher updated");
        router.push(`/teachers/${teacher.id}`);
        router.refresh();
      } else {
        const res = await teachersApi.create(payload);
        const created = res.data.data;
        if (photo) await teachersApi.uploadPassport(created.id, payload.first_name, photo);
        toast.success("Teacher created");
        if (created.password) {
          toast.success(`Temporary password: ${created.password}`, { duration: 12000 });
        }
        router.push(`/teachers/${created.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update teacher" : "Failed to create teacher"));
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
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Personal details</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <ImageUpload currentUrl={teacher?.passport_url} file={photo} onChange={setPhoto} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="First name" placeholder="Ngozi" error={errors.first_name?.message} {...register("first_name")} />
            <Input label="Last name" placeholder="Eze" error={errors.last_name?.message} {...register("last_name")} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Gender" options={GENDER_OPTIONS} placeholder="Select gender" {...register("gender")} />
            <Input label="Date of birth" type="date" {...register("date_of_birth")} />
          </div>
          <Input label="Home address" placeholder="12 Wetheral Road, Owerri" {...register("address")} />
        </div>
      </motion.section>

      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.05 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Account & employment</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Email" type="email" placeholder="teacher@glamour.com" error={errors.email?.message} {...register("email")} />
            <Input label="Phone" placeholder="08012345678" error={errors.phone?.message} {...register("phone")} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Qualification" placeholder="B.Ed Mathematics" {...register("qualification")} />
            <Input label="Specialization" placeholder="Further Mathematics" {...register("specialization")} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Department" placeholder="Sciences" {...register("department")} />
            <Input label="Date employed" type="date" {...register("date_employed")} />
          </div>
          {isEdit && <Select label="Employment status" options={STATUS_OPTIONS} {...register("status")} />}
          {!isEdit && (
            <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
              A login account is created automatically. The temporary password is shown once here and
              emailed to the teacher.
            </p>
          )}
        </div>
      </motion.section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/teachers/${teacher.id}` : "/teachers")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create teacher"}
        </Button>
      </div>
    </form>
  );
}
