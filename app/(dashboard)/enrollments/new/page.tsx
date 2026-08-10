"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import { apiError, enrollmentsApi, sessionsApi, studentsApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { AcademicSession, Student } from "@/lib/types";

export default function NewEnrollmentPage() {
  return (
    <Suspense fallback={<Spinner className="py-24" />}>
      <NewEnrollmentForm />
    </Suspense>
  );
}

function NewEnrollmentForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { arms, derived } = useClassArms();

  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [studentId, setStudentId] = useState(searchParams.get("student_id") ?? "");
  const [armId, setArmId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [enrollmentDate, setEnrollmentDate] = useState("");

  useEffect(() => {
    async function load() {
      const [studentRes, sessionRes] = await Promise.allSettled([
        studentsApi.list({ limit: 100, status: "ACTIVE" }),
        sessionsApi.list({ limit: 50 }),
      ]);
      if (studentRes.status === "fulfilled") setStudents(studentRes.value.data.data);
      if (sessionRes.status === "fulfilled") {
        const list = sessionRes.value.data.data;
        setSessions(list);
        const active = list.find((s) => s.is_active);
        if (active) setSessionId(active.id);
      }
      setLoading(false);
    }
    load();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!studentId || !armId || !sessionId) {
      toast.error("Student, class and session are all required");
      return;
    }
    setSubmitting(true);
    try {
      const res = await enrollmentsApi.create({
        student_id: studentId,
        class_arm_id: armId,
        session_id: sessionId,
        enrollment_date: enrollmentDate || undefined,
      });
      toast.success("Student enrolled");
      router.push(`/enrollments/${res.data.id}`);
    } catch (err) {
      toast.error(apiError(err, "Failed to enroll student"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Enroll student" />
      <main className="flex-1 p-6 max-w-2xl mx-auto w-full space-y-4">
        <Link
          href="/enrollments"
          className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6B7280] hover:text-[#111827] transition-colors"
        >
          <ArrowLeft size={13} />
          Back to enrollments
        </Link>

        {loading ? (
          <Spinner className="py-24" />
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <motion.section
              className="bg-white rounded-xl border border-[#E5E7EB]"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
                <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Enrollment</p>
              </div>
              <div className="px-5 py-5 space-y-4">
                <Select
                  label="Student"
                  options={students.map((s) => ({
                    label: `${s.first_name} ${s.last_name} — ${s.admission_number}`,
                    value: s.id,
                  }))}
                  placeholder="Select a student"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                />
                <Select
                  label="Class"
                  options={arms.map((a) => ({ label: a.label, value: a.id }))}
                  placeholder={arms.length ? "Select a class" : "No classes available"}
                  value={armId}
                  onChange={(e) => setArmId(e.target.value)}
                />
                <Select
                  label="Academic session"
                  options={sessions.map((s) => ({ label: s.is_active ? `${s.name} (active)` : s.name, value: s.id }))}
                  placeholder="Select a session"
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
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
                    teacher and enrollment records. Classes with no teacher and no students yet will not appear.
                  </p>
                )}
              </div>
            </motion.section>

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => router.push("/enrollments")}>Cancel</Button>
              <Button type="submit" loading={submitting}>Enroll student</Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}
