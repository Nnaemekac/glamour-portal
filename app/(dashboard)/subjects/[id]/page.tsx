"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Spinner from "@/components/ui/spinner";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import { apiError, subjectsApi, teachersApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { formatDate } from "@/lib/format";
import type { Subject, Teacher } from "@/lib/types";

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
  const { levels } = useClassArms();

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
                <p className="px-5 py-8 text-[13px] text-[#9CA3AF] text-center">
                  This subject is not assigned to any class or teacher yet.
                </p>
              )}
            </DetailCard>
          </>
        )}
      </main>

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
