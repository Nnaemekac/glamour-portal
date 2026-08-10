"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { motion } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import ImageUpload from "@/components/ui/image-upload";
import { apiError, studentsApi } from "@/lib/api";
import { toDateInput } from "@/lib/format";
import type { StudentDetail } from "@/lib/types";

const contactSchema = z.object({
  name: z.string().min(1, "Required"),
  phone: z.string().min(7, "At least 7 digits"),
  relationship: z.string().optional(),
  address: z.string().optional(),
});

const schema = z.object({
  first_name: z.string().min(1, "Required"),
  last_name: z.string().min(1, "Required"),
  middle_name: z.string().optional(),
  gender: z.string().optional(),
  date_of_birth: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
  blood_group: z.string().max(5, "Max 5 characters").optional(),
  medical_information: z.string().optional(),
  status: z.string().optional(),
  emergency_contacts: z.array(contactSchema).optional(),
});

type FormData = z.infer<typeof schema>;

const GENDER_OPTIONS = [
  { label: "Male", value: "Male" },
  { label: "Female", value: "Female" },
];

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Graduated", value: "GRADUATED" },
  { label: "Suspended", value: "SUSPENDED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
];

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((g) => ({ label: g, value: g }));

function blank(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

interface StudentFormProps {
  student?: StudentDetail;
}

export default function StudentForm({ student }: StudentFormProps) {
  const router = useRouter();
  const isEdit = !!student;
  const [photo, setPhoto] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: student
      ? {
          first_name: student.first_name,
          last_name: student.last_name,
          middle_name: student.middle_name ?? "",
          gender: student.gender ?? "",
          date_of_birth: toDateInput(student.date_of_birth),
          email: student.email ?? "",
          phone: student.phone ?? "",
          address: student.address ?? "",
          blood_group: student.blood_group ?? "",
          medical_information: student.medical_information ?? "",
          status: student.status,
          emergency_contacts: [],
        }
      : { emergency_contacts: [] },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "emergency_contacts" });

  async function onSubmit(data: FormData) {
    setSubmitting(true);
    try {
      const payload = {
        first_name: data.first_name.trim(),
        last_name: data.last_name.trim(),
        middle_name: blank(data.middle_name),
        gender: blank(data.gender),
        date_of_birth: blank(data.date_of_birth),
        email: blank(data.email),
        phone: blank(data.phone),
        address: blank(data.address),
        blood_group: blank(data.blood_group),
        medical_information: blank(data.medical_information),
      };

      if (isEdit) {
        await studentsApi.update(student.id, { ...payload, status: blank(data.status) });
        if (photo) await studentsApi.uploadPassport(student.id, payload.first_name, photo);
        toast.success("Student updated");
        router.push(`/students/${student.id}`);
        router.refresh();
      } else {
        const contacts = (data.emergency_contacts ?? []).filter((c) => c.name && c.phone);
        const res = await studentsApi.create({
          ...payload,
          emergency_contacts: contacts.length ? contacts : undefined,
        });
        const created = res.data.data;
        if (photo) await studentsApi.uploadPassport(created.id, payload.first_name, photo);
        toast.success("Student created");
        if (created.password) {
          toast.success(`Temporary password: ${created.password}`, { duration: 12000 });
        }
        router.push(`/students/${created.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update student" : "Failed to create student"));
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
          <ImageUpload currentUrl={student?.passport_url} file={photo} onChange={setPhoto} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="First name" placeholder="Chukwuemeka" error={errors.first_name?.message} {...register("first_name")} />
            <Input label="Last name" placeholder="Okafor" error={errors.last_name?.message} {...register("last_name")} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Middle name" placeholder="Blessed" {...register("middle_name")} />
            <Select label="Gender" options={GENDER_OPTIONS} placeholder="Select gender" {...register("gender")} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Date of birth" type="date" {...register("date_of_birth")} />
            <Select label="Blood group" options={BLOOD_GROUPS} placeholder="Select blood group" error={errors.blood_group?.message} {...register("blood_group")} />
          </div>
          {isEdit && (
            <Select label="Status" options={STATUS_OPTIONS} {...register("status")} />
          )}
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
            <Input label="Email" type="email" placeholder="student@email.com" {...register("email")} />
            <Input label="Phone" placeholder="08012345678" {...register("phone")} />
          </div>
          <Input label="Home address" placeholder="12 Wetheral Road, Owerri" {...register("address")} />
          <Textarea label="Medical notes" rows={3} placeholder="Allergies, conditions, medication…" {...register("medical_information")} />
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
            A login account is created only when an email or phone number is supplied. The temporary
            password is shown once on creation and emailed to the student.
          </p>
        </div>
      </motion.section>

      {!isEdit && (
        <motion.section
          className="bg-white rounded-xl border border-[#E5E7EB]"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, delay: 0.1 }}
        >
          <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
            <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Emergency contacts</p>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => append({ name: "", phone: "", relationship: "", address: "" })}
            >
              <Plus size={13} /> Add contact
            </Button>
          </div>
          <div className="px-5 py-5 space-y-4">
            {fields.length === 0 && (
              <p className="text-[13px] text-[#9CA3AF]">No emergency contacts added.</p>
            )}
            {fields.map((field, index) => (
              <div key={field.id} className="rounded-lg border border-[#F3F4F6] bg-[#FAFAFA] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-medium text-[#374151]">Contact {index + 1}</p>
                  <button
                    type="button"
                    onClick={() => remove(index)}
                    className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    label="Full name"
                    placeholder="Ngozi Okafor"
                    error={errors.emergency_contacts?.[index]?.name?.message}
                    {...register(`emergency_contacts.${index}.name` as const)}
                  />
                  <Input
                    label="Phone"
                    placeholder="08012345678"
                    error={errors.emergency_contacts?.[index]?.phone?.message}
                    {...register(`emergency_contacts.${index}.phone` as const)}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input label="Relationship" placeholder="Mother" {...register(`emergency_contacts.${index}.relationship` as const)} />
                  <Input label="Address" placeholder="Optional" {...register(`emergency_contacts.${index}.address` as const)} />
                </div>
              </div>
            ))}
          </div>
        </motion.section>
      )}

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/students/${student.id}` : "/students")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create student"}
        </Button>
      </div>
    </form>
  );
}
