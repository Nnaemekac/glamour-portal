"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { KeyRound, Pencil, Trash2, UserPlus, Users } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import FeeProgress from "@/components/ui/fee-progress";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, enrollmentsApi, studentsApi } from "@/lib/api";
import { formatDate, fullName, titleCase } from "@/lib/format";
import type { Enrollment, StudentDetail } from "@/lib/types";

export default function StudentViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [student, setStudent] = useState<StudentDetail | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; confirmLabel?: string; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await studentsApi.get(id);
      setStudent(res.data);
      try {
        const enr = await enrollmentsApi.list({ student_id: id, limit: 50 });
        setEnrollments(enr.data.data);
      } catch {
        setEnrollments([]);
      }
    } catch (err) {
      setError(apiError(err, "Failed to load student"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  function resetPassword() {
    setConfirmState({
      title: "Reset password",
      description: "A new temporary password will be generated and emailed to the student.",
      confirmLabel: "Reset password",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await studentsApi.resetPassword(id);
          toast.success(res.data.message ?? "Password reset");
        } catch (err) {
          toast.error(apiError(err, "Failed to reset password"));
        }
      },
    });
  }

  function withdraw() {
    setConfirmState({
      title: "Withdraw student",
      description: "This student will be marked as withdrawn and their login disabled.",
      confirmLabel: "Withdraw",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await studentsApi.delete(id);
          toast.success("Student withdrawn");
          router.push("/students");
        } catch (err) {
          toast.error(apiError(err, "Failed to withdraw student"));
        }
      },
    });
  }

  const currentEnrollment = enrollments.find((e) => e.status === "ACTIVE") ?? enrollments[0];

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Student" />
      <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !student ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Student not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/students"
              backLabel="Back to students"
              title={fullName(student)}
              subtitle={
                <span className="font-mono text-[12px]">{student.admission_number}</span>
              }
              avatar={{ src: student.passport_url, firstName: student.first_name, lastName: student.last_name }}
              meta={
                <>
                  <Badge status={student.status}>{student.status}</Badge>
                  {currentEnrollment && (
                    <Badge variant="info">
                      {currentEnrollment.class_level_name} {currentEnrollment.class_arm_name}
                    </Badge>
                  )}
                  {student.invoice_status && <Badge status={String(student.invoice_status)}>{String(student.invoice_status)}</Badge>}
                </>
              }
              actions={
                <>
                  <Link href={`/enrollments/new?student_id=${student.id}`}>
                    <Button variant="secondary" size="sm"><UserPlus size={13} /> Enroll in class</Button>
                  </Link>
                  <Button variant="secondary" size="sm" onClick={resetPassword}>
                    <KeyRound size={13} /> Reset password
                  </Button>
                  <Link href={`/students/${student.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={withdraw}>
                    <Trash2 size={13} /> Withdraw
                  </Button>
                </>
              }
            />

            <DetailCard title="Fee payment progress" delay={0.04}>
              <FeeProgress
                total={student.total_amount}
                paid={student.amount_paid}
                balance={student.balance}
                status={student.invoice_status}
                dueDate={student.due_date}
              />
            </DetailCard>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <DetailCard title="Personal details" delay={0.08}>
                <DetailGrid>
                  <DetailRow label="First name" value={student.first_name} />
                  <DetailRow label="Last name" value={student.last_name} />
                  <DetailRow label="Middle name" value={student.middle_name} />
                  <DetailRow label="Gender" value={student.gender} />
                  <DetailRow label="Date of birth" value={student.date_of_birth ? formatDate(student.date_of_birth) : null} />
                  <DetailRow label="Blood group" value={student.blood_group} />
                  <DetailRow label="Admission number" value={student.admission_number} mono />
                  <DetailRow label="Admission date" value={student.admission_date ? formatDate(student.admission_date) : null} />
                </DetailGrid>
              </DetailCard>

              <DetailCard title="Contact" delay={0.12}>
                <DetailGrid>
                  <DetailRow label="Email" value={student.email} />
                  <DetailRow label="Phone" value={student.phone} />
                  <DetailRow label="Address" value={student.address} wide />
                  <DetailRow label="Medical information" value={student.medical_information} wide />
                </DetailGrid>
              </DetailCard>
            </div>

            <DetailCard title="Emergency contacts" delay={0.16}>
              {student.emergency_contacts?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px]">
                    <thead>
                      <tr className="border-b border-[#F3F4F6]">
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Relationship</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Phone</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Address</th>
                      </tr>
                    </thead>
                    <tbody>
                      {student.emergency_contacts.map((c) => (
                        <tr key={c.id} className="border-b border-[#F9FAFB] last:border-0">
                          <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{c.name}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#374151]">{titleCase(c.relationship)}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#374151]">{c.phone}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#6B7280]">{c.address ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="px-5 py-8 text-[13px] text-[#9CA3AF] text-center">No emergency contacts on file.</p>
              )}
            </DetailCard>

            <DetailCard title="Enrollment history" delay={0.2}>
              {enrollments.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px]">
                    <thead>
                      <tr className="border-b border-[#F3F4F6]">
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Session</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Enrolled</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {enrollments.map((e) => (
                        <tr key={e.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                          <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{e.session_name}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#374151]">{e.class_level_name} {e.class_arm_name}</td>
                          <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{formatDate(e.enrollment_date)}</td>
                          <td className="px-5 py-3.5"><Badge status={e.status}>{e.status}</Badge></td>
                          <td className="px-5 py-3.5 text-right">
                            <Link href={`/enrollments/${e.id}`} className="text-[12px] font-medium text-[#1B3A8E] hover:underline">
                              View
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-5 py-8 flex flex-col items-center gap-2">
                  <Users size={20} className="text-[#D1D5DB]" />
                  <p className="text-[13px] text-[#9CA3AF]">Not enrolled in any class yet.</p>
                  <Link href="/enrollments/new" className="text-[12px] font-medium text-[#1B3A8E] hover:underline">
                    Enroll this student
                  </Link>
                </div>
              )}
            </DetailCard>
          </>
        )}
      </main>

      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={confirmState?.onConfirm ?? (() => {})}
      />
    </div>
  );
}
