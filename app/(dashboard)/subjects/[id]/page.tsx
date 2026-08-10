"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
import { apiError, sessionsApi, subjectOfferingsApi, subjectsApi, teachersApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { formatDate } from "@/lib/format";
import { BookOpen } from "lucide-react";
import type { AcademicSession, Subject, Teacher } from "@/lib/types";

interface OfferingRow {
  offeringId: string;
  className: string;
  teacherId: string;
  teacherName: string;
}

export default function SubjectViewPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [subject, setSubject] = useState<Subject | null>(null);
  const [offerings, setOfferings] = useState<OfferingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { levels, arms } = useClassArms();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [addOpen, setAddOpen] = useState(false);
  const [selectedArm, setSelectedArm] = useState("");
  const [selectedSession, setSelectedSession] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    sessionsApi.list({ limit: 50 })
      .then((res) => {
        setSessions(res.data.data);
        const active = res.data.data.find((s) => s.is_active);
        if (active) setSelectedSession(active.id);
      })
      .catch(() => setSessions([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await subjectsApi.get(id);
      setSubject(res.data);
      try {
        const teachersRes = await teachersApi.list({ limit: 100 });
        const rows: OfferingRow[] = [];
        teachersRes.data.data.forEach((t: Teacher) => {
          (t.assigned_subjects ?? [])
            .filter((s) => s.subject_id === id)
            .forEach((s) => {
              rows.push({
                offeringId: s.offering_id,
                className: `${s.class_level_name ?? ""} ${s.class_arm_name ?? ""}`.trim(),
                teacherId: t.id,
                teacherName: `${t.first_name} ${t.last_name}`,
              });
            });
        });
        setOfferings(rows);
      } catch {
        setOfferings([]);
      }
    } catch (err) {
      setError(apiError(err, "Failed to load subject"));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function remove() {
    setConfirmOpen(false);
    try {
      await subjectsApi.delete(id);
      toast.success("Subject deleted");
      router.push("/subjects");
    } catch (err) {
      toast.error(apiError(err, "Failed to delete subject"));
    }
  }

  async function addToClass() {
    if (!selectedArm || !selectedSession) {
      toast.error("Select a class and a session");
      return;
    }
    setSaving(true);
    try {
      await subjectOfferingsApi.create({
        subject_id: id,
        class_arm_id: selectedArm,
        session_id: selectedSession,
      });
      toast.success("Subject added to class");
      setAddOpen(false);
      setSelectedArm("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to add subject to class"));
    } finally {
      setSaving(false);
    }
  }

  const levelName = levels.find((l) => l.id === subject?.class_level_id)?.name ?? null;

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Subject" />
      <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !subject ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Subject not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/subjects"
              backLabel="Back to subjects"
              title={subject.name}
              subtitle={<span className="font-mono text-[12px]">{subject.code}</span>}
              meta={
                <>
                  <Badge variant="neutral">{subject.is_elective ? "Elective" : "Compulsory"}</Badge>
                  {levelName && <Badge variant="info">{levelName}</Badge>}
                </>
              }
              actions={
                <>
                  <Button variant="secondary" size="sm" onClick={() => setAddOpen(true)}>
                    <Plus size={13} /> Add to class
                  </Button>
                  <Link href={`/subjects/${subject.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                  <Button variant="danger" size="sm" onClick={() => setConfirmOpen(true)}>
                    <Trash2 size={13} /> Delete
                  </Button>
                </>
              }
            />

            <DetailCard title="Subject details" delay={0.04}>
              <DetailGrid>
                <DetailRow label="Name" value={subject.name} />
                <DetailRow label="Code" value={subject.code} mono />
                <DetailRow label="Class level" value={levelName ?? "All levels"} />
                <DetailRow label="Type" value={subject.is_elective ? "Elective" : "Compulsory"} />
                <DetailRow label="Created" value={formatDate(subject.created_at)} />
                <DetailRow label="Last updated" value={formatDate(subject.updated_at)} />
                <DetailRow label="Description" value={subject.description} wide />
              </DetailGrid>
            </DetailCard>

            <DetailCard title="Taught in" delay={0.08}>
              {offerings.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px]">
                    <thead>
                      <tr className="border-b border-[#F3F4F6]">
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                        <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teacher</th>
                        <th className="px-5 py-3" />
                      </tr>
                    </thead>
                    <tbody>
                      {offerings.map((o) => (
                        <tr key={o.offeringId} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                          <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{o.className}</td>
                          <td className="px-5 py-3.5 text-[13px] text-[#374151]">{o.teacherName}</td>
                          <td className="px-5 py-3.5 text-right">
                            <Link href={`/teachers/${o.teacherId}`} className="text-[12px] font-medium text-[#1B3A8E] hover:underline">
                              View teacher
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState
                  icon={BookOpen}
                  title="Not offered in any class yet"
                  description="Add this subject to a class, then assign a teacher to it from that teacher's page."
                  action={{ label: "Add to class", onClick: () => setAddOpen(true) }}
                />
              )}
            </DetailCard>
          </>
        )}
      </main>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add ${subject?.name ?? "subject"} to a class`}>
        <div className="space-y-4">
          <Select
            label="Class"
            options={arms.map((a) => ({ label: a.label, value: a.id }))}
            placeholder={arms.length ? "Select a class" : "No classes created yet"}
            value={selectedArm}
            onChange={(e) => setSelectedArm(e.target.value)}
          />
          <Select
            label="Academic session"
            options={sessions.map((s) => ({ label: s.is_active ? `${s.name} (active)` : s.name, value: s.id }))}
            placeholder="Select a session"
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
          />
          {arms.length === 0 && (
            <div className="flex items-center justify-between gap-3 text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2.5">
              <p>There are no classes yet.</p>
              <button
                type="button"
                onClick={() => router.push("/classes")}
                className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline"
              >
                Create one
              </button>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedArm} onClick={addToClass}>Add to class</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Delete subject"
        description="All related offerings, assignments and exam data will also be removed."
        confirmLabel="Delete"
        onConfirm={remove}
      />
    </div>
  );
}
