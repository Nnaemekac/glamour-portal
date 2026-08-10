"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Plus, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import Input from "@/components/ui/input";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, parentStudentsApi, parentsApi, studentsApi } from "@/lib/api";
import { formatDate, titleCase } from "@/lib/format";
import type { Parent, ParentChild, Student } from "@/lib/types";

export default function ParentViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [parent, setParent] = useState<Parent | null>(null);
  const [children, setChildren] = useState<ParentChild[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [relationship, setRelationship] = useState("GUARDIAN");
  const [isPrimary, setIsPrimary] = useState(false);
  const [saving, setSaving] = useState(false);
  const [unlinkState, setUnlinkState] = useState<{ studentId: string; name: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await parentsApi.get(id);
      setParent(res.data);
    } catch (err) {
      setError(apiError(err, "Failed to load parent"));
      setLoading(false);
      return;
    }
    const [childRes, studentRes] = await Promise.allSettled([
      parentStudentsApi.children(id),
      studentsApi.list({ limit: 100, status: "ACTIVE" }),
    ]);
    setChildren(childRes.status === "fulfilled" ? childRes.value.data : []);
    setStudents(studentRes.status === "fulfilled" ? studentRes.value.data.data : []);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const linkedIds = new Set(children.map((c) => c.student_id));
  const availableStudents = students.filter((s) => !linkedIds.has(s.id));

  async function linkChild() {
    if (!selectedStudent) return;
    setSaving(true);
    try {
      await parentStudentsApi.link(id, {
        student_id: selectedStudent,
        relationship: relationship.trim() || undefined,
        is_primary: isPrimary,
      });
      toast.success("Child linked");
      setLinkOpen(false);
      setSelectedStudent("");
      setIsPrimary(false);
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to link child"));
    } finally {
      setSaving(false);
    }
  }

  async function unlinkChild() {
    if (!unlinkState) return;
    const { studentId } = unlinkState;
    setUnlinkState(null);
    try {
      await parentStudentsApi.unlink(id, studentId);
      toast.success("Child unlinked");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to unlink child"));
    }
  }

  async function remove() {
    setConfirmOpen(false);
    try {
      await parentsApi.delete(id);
      toast.success("Parent deleted");
      router.push("/parents");
    } catch (err) {
      toast.error(apiError(err, "Failed to delete parent"));
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Parent" />
      <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !parent ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Parent not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/parents"
              backLabel="Back to parents"
              title={`${parent.first_name} ${parent.last_name}`}
              subtitle={parent.occupation ?? undefined}
              avatar={{ src: parent.passport_url, firstName: parent.first_name, lastName: parent.last_name }}
              meta={<Badge status={parent.is_active ? "ACTIVE" : "INACTIVE"}>{parent.is_active ? "Active" : "Inactive"}</Badge>}
              actions={
                <>
                  <Link href={`/parents/${parent.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                    <Trash2 size={13} /> Delete
                  </Button>
                </>
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <DetailCard title="Parent details" delay={0.04}>
                <DetailGrid>
                  <DetailRow label="First name" value={parent.first_name} />
                  <DetailRow label="Last name" value={parent.last_name} />
                  <DetailRow label="Occupation" value={parent.occupation} />
                  <DetailRow label="Added" value={formatDate(parent.created_at)} />
                </DetailGrid>
              </DetailCard>

              <DetailCard title="Contact" delay={0.08}>
                <DetailGrid>
                  <DetailRow label="Phone" value={parent.phone} />
                  <DetailRow label="Alternate phone" value={parent.alternate_phone} />
                  <DetailRow label="Email" value={parent.email} wide />
                  <DetailRow label="Address" value={parent.address} wide />
                </DetailGrid>
              </DetailCard>
            </div>

            <DetailCard
              title="Linked children"
              delay={0.12}
              action={
                <Button size="sm" variant="secondary" onClick={() => setLinkOpen(true)}>
                  <Plus size={13} /> Link child
                </Button>
              }
            >
              {children.length === 0 ? (
                <p className="px-5 py-8 text-[13px] text-[#9CA3AF] text-center">
                  No children linked to this parent yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[620px]">
                    <thead>
                      <tr className="border-b border-[#F3F4F6]">
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Relationship</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {children.map((c) => (
                        <tr key={c.link_id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                          <td className="px-5 py-3.5">
                            <Link href={`/students/${c.student_id}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                              {c.first_name} {c.last_name}
                            </Link>
                          </td>
                          <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{c.admission_number}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                            {c.class_level_name && c.class_arm_name
                              ? `${c.class_level_name} ${c.class_arm_name}`
                              : <span className="text-[#D1D5DB]">—</span>}
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-[13px] text-[#374151]">{titleCase(c.relationship)}</span>
                              {c.is_primary && <Badge variant="info">Primary</Badge>}
                            </div>
                          </td>
                          <td className="px-5 py-3.5"><Badge status={c.status}>{c.status}</Badge></td>
                          <td className="px-5 py-3.5 text-right">
                            <button
                              onClick={() => setUnlinkState({ studentId: c.student_id, name: `${c.first_name} ${c.last_name}` })}
                              className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                              title="Unlink"
                            >
                              <X size={13} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </DetailCard>
          </>
        )}
      </main>

      <Modal open={linkOpen} onClose={() => setLinkOpen(false)} title="Link a child">
        <div className="space-y-4">
          <Select
            label="Student"
            options={availableStudents.map((s) => ({
              label: `${s.first_name} ${s.last_name} — ${s.admission_number}`,
              value: s.id,
            }))}
            placeholder={availableStudents.length ? "Select a student" : "No unlinked students available"}
            value={selectedStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
          />
          <Input
            label="Relationship"
            placeholder="Mother, Father, Guardian…"
            value={relationship}
            onChange={(e) => setRelationship(e.target.value)}
          />
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isPrimary}
              onChange={(e) => setIsPrimary(e.target.checked)}
              className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]"
            />
            <span className="text-[13px] text-[#374151]">Primary contact for this student</span>
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setLinkOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedStudent} onClick={linkChild}>Link child</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!unlinkState}
        onClose={() => setUnlinkState(null)}
        title="Unlink child"
        description={unlinkState ? `${unlinkState.name} will no longer be linked to this parent.` : undefined}
        confirmLabel="Unlink"
        onConfirm={unlinkChild}
      />

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete parent"
        description="This parent record will be permanently removed."
        confirmLabel="Delete"
        onConfirm={remove}
      />
    </div>
  );
}
