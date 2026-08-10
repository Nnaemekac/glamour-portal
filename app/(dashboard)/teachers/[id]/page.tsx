"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { FlaskConical, KeyRound, Pencil, Plus, Users, UserX, X } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, teacherAssignmentsApi, teachersApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { formatDate, titleCase } from "@/lib/format";
import type { Teacher } from "@/lib/types";

export default function TeacherViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [teacher, setTeacher] = useState<Teacher | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assignOpen, setAssignOpen] = useState(false);
  const [selectedArm, setSelectedArm] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; confirmLabel?: string; onConfirm: () => void } | null>(null);

  const { arms, loading: armsLoading } = useClassArms();

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await teachersApi.get(id);
      setTeacher(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load teacher"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const assignedArmIds = new Set((teacher?.assigned_classes ?? []).map((c) => c.class_arm_id));
  const availableArms = arms.filter((a) => !assignedArmIds.has(a.id));

  async function assignClass() {
    if (!selectedArm) return;
    setAssigning(true);
    try {
      await teacherAssignmentsApi.assignClasses(id, [selectedArm]);
      toast.success("Class assigned");
      setAssignOpen(false);
      setSelectedArm("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to assign class"));
    } finally {
      setAssigning(false);
    }
  }

  function removeClass(armId: string, label: string) {
    setConfirmState({
      title: "Remove class assignment",
      description: `${teacher?.first_name} will no longer be assigned to ${label}.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await teacherAssignmentsApi.removeClass(id, armId);
          toast.success("Class assignment removed");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to remove class"));
        }
      },
    });
  }

  function removeSubject(offeringId: string, label: string) {
    setConfirmState({
      title: "Remove subject assignment",
      description: `${teacher?.first_name} will no longer teach ${label}.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await teacherAssignmentsApi.removeSubject(id, offeringId);
          toast.success("Subject assignment removed");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to remove subject"));
        }
      },
    });
  }

  function resetPassword() {
    setConfirmState({
      title: "Reset password",
      description: "A new temporary password will be generated and emailed to the teacher.",
      confirmLabel: "Reset password",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          const res = await teachersApi.resetPassword(id);
          toast.success(res.data.message ?? "Password reset");
        } catch (err) {
          toast.error(apiError(err, "Failed to reset password"));
        }
      },
    });
  }

  function deactivate() {
    setConfirmState({
      title: "Deactivate teacher",
      description: "The teacher and their login will be marked inactive.",
      confirmLabel: "Deactivate",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await teachersApi.delete(id);
          toast.success("Teacher deactivated");
          router.push("/teachers");
        } catch (err) {
          toast.error(apiError(err, "Failed to deactivate teacher"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Teacher" />
      <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !teacher ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Teacher not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/teachers"
              backLabel="Back to teachers"
              title={`${teacher.first_name} ${teacher.last_name}`}
              subtitle={<span className="font-mono text-[12px]">{teacher.employee_number}</span>}
              avatar={{ src: teacher.passport_url, firstName: teacher.first_name, lastName: teacher.last_name }}
              meta={
                <>
                  <Badge status={teacher.is_active ? "ACTIVE" : "INACTIVE"}>{teacher.is_active ? "Active" : "Inactive"}</Badge>
                  {teacher.status && <Badge variant="neutral">{titleCase(teacher.status)}</Badge>}
                  {teacher.department && <Badge variant="info">{teacher.department}</Badge>}
                </>
              }
              actions={
                <>
                  <Button variant="secondary" size="sm" onClick={resetPassword}>
                    <KeyRound size={13} /> Reset password
                  </Button>
                  <Link href={`/teachers/${teacher.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={deactivate}>
                    <UserX size={13} /> Deactivate
                  </Button>
                </>
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <DetailCard title="Personal details" delay={0.04}>
                <DetailGrid>
                  <DetailRow label="First name" value={teacher.first_name} />
                  <DetailRow label="Last name" value={teacher.last_name} />
                  <DetailRow label="Gender" value={teacher.gender} />
                  <DetailRow label="Date of birth" value={teacher.date_of_birth ? formatDate(teacher.date_of_birth) : null} />
                  <DetailRow label="Address" value={teacher.address} wide />
                </DetailGrid>
              </DetailCard>

              <DetailCard title="Employment" delay={0.08}>
                <DetailGrid>
                  <DetailRow label="Employee number" value={teacher.employee_number} mono />
                  <DetailRow label="Department" value={teacher.department} />
                  <DetailRow label="Qualification" value={teacher.qualification} />
                  <DetailRow label="Specialization" value={teacher.specialization} />
                  <DetailRow label="Date employed" value={teacher.date_employed ? formatDate(teacher.date_employed) : null} />
                  <DetailRow label="Employment status" value={titleCase(teacher.status)} />
                  <DetailRow label="Email" value={teacher.email} />
                  <DetailRow label="Phone" value={teacher.phone} />
                </DetailGrid>
              </DetailCard>
            </div>

            <DetailCard
              title="Assigned classes"
              delay={0.12}
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setAssignOpen(true)}
                  disabled={armsLoading}
                >
                  <Plus size={13} /> Assign class
                </Button>
              }
            >
              {teacher.assigned_classes?.length ? (
                <div className="px-5 py-4 flex flex-wrap gap-2">
                  {teacher.assigned_classes.map((c) => (
                    <span
                      key={c.class_arm_id}
                      className="inline-flex items-center gap-2 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] pl-3 pr-1.5 py-1.5 text-[12px] text-[#374151]"
                    >
                      <span className="font-medium">{c.class_level_name} {c.class_arm_name}</span>
                      <span className="text-[#9CA3AF]">cap {c.capacity}</span>
                      <button
                        onClick={() => removeClass(c.class_arm_id, `${c.class_level_name} ${c.class_arm_name}`)}
                        className="p-1 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                        title="Remove"
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="Not assigned to a class"
                  description="Assign this teacher to a class so they appear on its register."
                  action={{ label: "Assign class", onClick: () => setAssignOpen(true) }}
                />
              )}
            </DetailCard>

            <DetailCard title="Assigned subjects" delay={0.16}>
              {teacher.assigned_subjects?.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[540px]">
                    <thead>
                      <tr className="border-b border-[#F3F4F6]">
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subject</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Code</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {teacher.assigned_subjects.map((s) => (
                        <tr key={s.offering_id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                          <td className="px-5 py-3.5">
                            <Link href={`/subjects/${s.subject_id}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                              {s.subject_name}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{s.subject_code}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#374151]">{s.class_level_name} {s.class_arm_name}</td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => removeSubject(s.offering_id, `${s.subject_name} (${s.class_level_name} ${s.class_arm_name})`)}
                              className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                              title="Remove"
                            >
                              <X size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={FlaskConical}
                  title="No subjects assigned"
                  description="Subjects are added to a class first. Open a class, add the subject there, then it can be assigned to this teacher."
                  action={{
                    label: teacher.assigned_classes?.length ? "Open their class" : "Go to classes",
                    onClick: () =>
                      router.push(
                        teacher.assigned_classes?.length
                          ? `/classes/${teacher.assigned_classes[0].class_arm_id}`
                          : "/classes"
                      ),
                  }}
                />
              )}
            </DetailCard>
          </>
        )}
      </main>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign class">
        <div className="space-y-4">
          <Select
            label="Class"
            options={availableArms.map((a) => ({ label: a.label, value: a.id }))}
            placeholder={availableArms.length ? "Select a class" : "No classes available"}
            value={selectedArm}
            onChange={(e) => setSelectedArm(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button type="button" loading={assigning} disabled={!selectedArm} onClick={assignClass}>Assign</Button>
          </div>
        </div>
      </Modal>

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
