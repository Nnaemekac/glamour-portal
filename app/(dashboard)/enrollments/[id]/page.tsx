"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Pencil, UserMinus } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, enrollmentsApi } from "@/lib/api";
import { formatDate, formatDateTime } from "@/lib/format";
import type { Enrollment } from "@/lib/types";

export default function EnrollmentViewPage() {
  const { id } = useParams<{ id: string }>();
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await enrollmentsApi.get(id);
      setEnrollment(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load enrollment"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function withdraw() {
    setConfirmOpen(false);
    try {
      await enrollmentsApi.withdraw(id);
      toast.success("Student withdrawn");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to withdraw student"));
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Enrollment" />
      <main className="flex-1 p-6 max-w-4xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !enrollment ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Enrollment not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/enrollments"
              backLabel="Back to enrollments"
              title={`${enrollment.student_first_name} ${enrollment.student_last_name}`}
              subtitle={
                <>
                  <span className="font-mono text-[12px]">{enrollment.admission_number}</span>
                  <span className="mx-2 text-[#D1D5DB]">·</span>
                  {enrollment.class_level_name} {enrollment.class_arm_name}
                </>
              }
              avatar={{ firstName: enrollment.student_first_name, lastName: enrollment.student_last_name }}
              meta={
                <>
                  <Badge status={enrollment.status}>{enrollment.status}</Badge>
                  <Badge variant="info">{enrollment.session_name}</Badge>
                </>
              }
              actions={
                <>
                  <Link href={`/students/${enrollment.student_id}`}>
                    <Button variant="secondary" size="sm">View student</Button>
                  </Link>
                  <Link href={`/enrollments/${enrollment.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  {enrollment.status !== "WITHDRAWN" && (
                    <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                      <UserMinus size={13} /> Withdraw
                    </Button>
                  )}
                </>
              }
            />

            <DetailCard title="Enrollment details" delay={0.04}>
              <DetailGrid>
                <DetailRow label="Student" value={`${enrollment.student_first_name} ${enrollment.student_last_name}`} />
                <DetailRow label="Admission number" value={enrollment.admission_number} mono />
                <DetailRow label="Class level" value={enrollment.class_level_name} />
                <DetailRow label="Class arm" value={enrollment.class_arm_name} />
                <DetailRow label="Academic session" value={enrollment.session_name} />
                <DetailRow label="Status" value={<Badge status={enrollment.status}>{enrollment.status}</Badge>} />
                <DetailRow label="Enrollment date" value={formatDate(enrollment.enrollment_date)} />
                <DetailRow label="Last updated" value={formatDateTime(enrollment.updated_at)} />
              </DetailGrid>
            </DetailCard>
          </>
        )}
      </main>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Withdraw from class"
        description="This enrollment will be marked as withdrawn."
        confirmLabel="Withdraw"
        onConfirm={withdraw}
      />
    </div>
  );
}
