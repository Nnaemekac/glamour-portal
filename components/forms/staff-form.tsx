"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import { apiError, staffApi } from "@/lib/api";
import type { AdminUser } from "@/lib/types";

export default function StaffForm({ staff }: { staff?: AdminUser }) {
  const router = useRouter();
  const isEdit = !!staff;
  const [submitting, setSubmitting] = useState(false);

  const [firstName, setFirstName] = useState(staff?.first_name ?? "");
  const [lastName, setLastName] = useState(staff?.last_name ?? "");
  const [email, setEmail] = useState(staff?.email ?? "");
  const [phone, setPhone] = useState(staff?.phone ?? "");
  const [password, setPassword] = useState("");
  const [isActive, setIsActive] = useState(staff?.is_active ?? true);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !phone.trim()) {
      toast.error("Name, email and phone are required");
      return;
    }
    if (!isEdit && password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (isEdit && password && password.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    setSubmitting(true);
    try {
      if (isEdit) {
        await staffApi.update(staff.id, {
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          is_active: isActive,
          password: password || undefined,
        });
        toast.success("Staff member updated");
        router.push(`/super/admins/${staff.id}`);
        router.refresh();
      } else {
        const res = await staffApi.create({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          is_active: isActive,
        });
        toast.success("Staff member created");
        router.push(`/super/admins/${res.data.data.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update staff member" : "Failed to create staff member"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Staff details</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="First name" placeholder="Chidi" value={firstName} onChange={(e) => setFirstName(e.target.value)} />
            <Input label="Last name" placeholder="Nwosu" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Email" type="email" placeholder="admin@glamour.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Phone" placeholder="08012345678" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <Input
            label={isEdit ? "New password" : "Password"}
            type="password"
            placeholder={isEdit ? "Leave blank to keep current password" : "At least 8 characters"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]"
            />
            <span className="text-[13px] text-[#374151]">Active</span>
          </label>
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
            Branch access is granted separately from the branch record, under Branches.
          </p>
        </div>
      </motion.section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/super/admins/${staff.id}` : "/super/admins")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create staff member"}
        </Button>
      </div>
    </form>
  );
}
