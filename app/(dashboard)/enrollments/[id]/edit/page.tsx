"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import { apiError, enrollmentsApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { toDateInput } from "@/lib/format";
import type { Enrollment } from "@/lib/types";

const STATUS_OPTIONS = [
  { label: "Active", value: "ACTIVE" },
  { label: "Transferred", value: "TRANSFERRED" },
  { label: "Withdrawn", value: "WITHDRAWN" },
  { label: "Completed", value: "COMPLETED" },
];

export default function EditEnrollmentPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { arms, derived } = useClassArms();

  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [armId, setArmId] = useState("");
  const [status, setStatus] = useState("");
  const [enrollmentDate, setEnrollmentDate] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentsApi.get(id);
      setEnrollment(res.data);
      setArmId(res.data.class_arm_id);
      setStatus(res.data.status);
      setEnrollmentDate(toDateInput(res.data.enrollment_date));
    } catch (err) {
      setError(apiError(err, "Failed to load enrollment"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      await enrollmentsApi.update(id, {
        class_arm_id: armId || undefined,
        status: status || undefined,
        enrollment_date: enrollmentDate || undefined,
      });
      toast.success("Enrollment updated");
      router.push(`/enrollments/${id}`);
      router.refresh();
    } catch (err) {
      toast.error(apiError(err, "Failed to update enrollment"));
    } finally {
      setSubmitting(false);
    }
  }

  const armOptions = arms.length
    ? arms.map((a) => ({ label: a.label, value: a.id }))
    : enrollment
      ? [{ label: `${enrollment.class_level_name} ${enrollment.class_arm_name}`, value: enrollment.class_arm_id }]
      : [];

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Edit enrollment" />
      <main className="flex-1 p-6 max-w-2xl mx-auto w-full space-y-4">
        <Link
          href={`/enrollments/${id}`}
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to enrollment
        </Link>

        {loading ? (
          <Spinner className="py-24" />
        ) : error || !enrollment ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Enrollment not found"} onRetry={load} />
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <motion.section
              className="bg-white rounded-xl border border-[#E5E7EB]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
                <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">
                  {enrollment.student_first_name} {enrollment.student_last_name} · {enrollment.session_name}
                </p>
              </div>
              <div className="px-5 py-5 space-y-4">
                <Select
                  label="Class"
                  options={armOptions}
                  placeholder="Select a class"
                  value={armId}
                  onChange={(e) => setArmId(e.target.value)}
                />
                <Select
                  label="Status"
                  options={STATUS_OPTIONS}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                />
                <Input
                  label="Enrollment date"
                  type="date"
                  value={enrollmentDate}
                  onChange={(e) => setEnrollmentDate(e.target.value)}
                />
                {derived && (
                  <p className="text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2.5">
                    The class list endpoint is not mounted on the API, so this list is rebuilt from existing
                    teacher and enrollment records.
                  </p>
                )}
              </div>
            </motion.section>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => router.push(`/enrollments/${id}`)}>Cancel</Button>
              <Button type="submit" loading={submitting}>Save changes</Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
