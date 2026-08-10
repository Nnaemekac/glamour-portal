"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { CalendarRange, Plus, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Modal from "@/components/ui/modal";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import { apiError, sessionsApi, teachersApi, timetablesApi } from "@/lib/api";
import { useClassArms } from "@/lib/use-class-arms";
import { DAYS_OF_WEEK, formatTime } from "@/lib/format";
import type { AcademicSession, Teacher, TimetableEntry, Timetable } from "@/lib/types";

interface OfferingChoice {
  key: string;
  subjectId: string;
  teacherId: string;
  label: string;
}

export default function TimetablePage() {
  const router = useRouter();
  const { arms, loading: armsLoading } = useClassArms();
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [armId, setArmId] = useState("");
  const [sessionId, setSessionId] = useState("");
  const [sessionsLoaded, setSessionsLoaded] = useState(false);

  const [timetable, setTimetable] = useState<Timetable | null>(null);
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [offeringKey, setOfferingKey] = useState("");
  const [day, setDay] = useState("1");
  const [startTime, setStartTime] = useState("08:00");
  const [endTime, setEndTime] = useState("09:00");
  const [room, setRoom] = useState("");
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  useEffect(() => {
    Promise.allSettled([sessionsApi.list({ limit: 50 }), teachersApi.list({ limit: 100 })]).then(
      ([sessionRes, teacherRes]) => {
        if (sessionRes.status === "fulfilled") {
          const list = sessionRes.value.data.data;
          setSessions(list);
          const chosen = list.find((s) => s.is_active) ?? list[0];
          if (chosen) setSessionId(chosen.id);
        }
        if (teacherRes.status === "fulfilled") setTeachers(teacherRes.value.data.data);
        setSessionsLoaded(true);
      }
    );
  }, []);

  useEffect(() => {
    if (!armId && arms.length) setArmId(arms[0].id);
  }, [arms, armId]);

  const load = useCallback(async () => {
    if (!armId || !sessionsLoaded || !sessionId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await timetablesApi.get({ class_arm_id: armId, session_id: sessionId });
      setTimetable(res.data.timetable);
      setEntries(res.data.entries);
    } catch (err) {
      setError(apiError(err, "Failed to load timetable"));
      setTimetable(null);
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, [armId, sessionId, sessionsLoaded]);

  useEffect(() => { load(); }, [load]);

  const offerings = useMemo<OfferingChoice[]>(() => {
    if (!armId) return [];
    const list: OfferingChoice[] = [];
    teachers.forEach((t) => {
      (t.assigned_subjects ?? [])
        .filter((s) => s.class_arm_id === armId)
        .forEach((s) => {
          list.push({
            key: `${s.subject_id}:${t.id}`,
            subjectId: s.subject_id,
            teacherId: t.id,
            label: `${s.subject_name} — ${t.first_name} ${t.last_name}`,
          });
        });
    });
    return list;
  }, [teachers, armId]);

  async function addEntry() {
    const choice = offerings.find((o) => o.key === offeringKey);
    if (!choice) {
      toast.error("Select a subject and teacher");
      return;
    }
    if (!sessionId) {
      toast.error("Select an academic session");
      return;
    }
    setSaving(true);
    const entry = {
      subject_id: choice.subjectId,
      teacher_id: choice.teacherId,
      day_of_week: Number(day),
      start_time: startTime,
      end_time: endTime,
      room: room.trim() || undefined,
    };
    try {
      if (timetable) {
        await timetablesApi.addEntries(timetable.id, [entry]);
      } else {
        await timetablesApi.create({ class_arm_id: armId, session_id: sessionId, entries: [entry] });
      }
      toast.success("Period added");
      setAddOpen(false);
      setOfferingKey("");
      setRoom("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to add period"));
    } finally {
      setSaving(false);
    }
  }

  function deleteEntry(entryId: string, label: string) {
    setConfirmState({
      title: "Remove period",
      description: `${label} will be removed from this timetable.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await timetablesApi.deleteEntry(entryId);
          toast.success("Period removed");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to remove period"));
        }
      },
    });
  }

  const armLabel = arms.find((a) => a.id === armId)?.label ?? "";

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Timetable" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <Select
              options={arms.map((a) => ({ label: a.label, value: a.id }))}
              placeholder={armsLoading ? "Loading classes…" : "Select a class"}
              value={armId}
              onChange={(e) => setArmId(e.target.value)}
              className="w-48"
            />
            <Select
              options={sessions.map((s) => ({ label: s.is_active ? `${s.name} (active)` : s.name, value: s.id }))}
              placeholder="Active session"
              value={sessionId}
              onChange={(e) => setSessionId(e.target.value)}
              className="w-48"
            />
          </div>
          <Button onClick={() => setAddOpen(true)} disabled={!armId}>
            <Plus size={14} /> Add period
          </Button>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6] flex items-center justify-between">
            <span className="text-[12px] text-[#9CA3AF]">
              {armLabel ? `${armLabel} · ${entries.length} periods` : "Select a class to view its timetable"}
            </span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : sessionsLoaded && sessions.length === 0 ? (
            <EmptyState
              icon={CalendarRange}
              title="No academic session yet"
              description="A timetable belongs to a session. Create one and mark it active, then come back."
              action={{ label: "Go to sessions", onClick: () => router.push("/sessions") }}
            />
          ) : !armId ? (
            <EmptyState
              icon={CalendarRange}
              title="No class selected"
              description={arms.length ? "Choose a class above to view its weekly timetable." : "Create a class first, then build its timetable."}
              action={arms.length ? undefined : { label: "Go to classes", onClick: () => router.push("/classes") }}
            />
          ) : entries.length === 0 ? (
            <EmptyState
              icon={CalendarRange}
              title="No periods scheduled"
              description="Add the first period for this class and session."
              action={{ label: "Add period", onClick: () => setAddOpen(true) }}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 p-5">
              {DAYS_OF_WEEK.map((d) => {
                const dayEntries = entries
                  .filter((e) => e.day_of_week === d.value)
                  .sort((a, b) => a.start_time.localeCompare(b.start_time));
                if (dayEntries.length === 0) return null;
                return (
                  <div key={d.value} className="rounded-lg border border-[#F3F4F6] overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#FAFAFA] border-b border-[#F3F4F6]">
                      <p className="text-[12px] font-semibold text-[#374151]">{d.label}</p>
                    </div>
                    <div className="divide-y divide-[#F9FAFB]">
                      {dayEntries.map((e) => (
                        <div key={e.id} className="px-4 py-3 flex items-start justify-between gap-2 group/entry">
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-[#111827] truncate">{e.subject_name}</p>
                            <p className="text-[11px] text-[#6B7280] mt-0.5 truncate">
                              {e.teacher_first_name} {e.teacher_last_name}
                            </p>
                            <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                              {formatTime(e.start_time)} – {formatTime(e.end_time)}
                              {e.room && ` · ${e.room}`}
                            </p>
                          </div>
                          <button
                            onClick={() => deleteEntry(e.id, `${e.subject_name} on ${d.label}`)}
                            className="p-1.5 rounded-md text-[#D1D5DB] hover:text-red-500 hover:bg-[#FEF2F2] opacity-0 group-hover/entry:opacity-100 transition-all"
                            title="Remove period"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      </main>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add period" size="lg">
        <div className="space-y-4">
          <Select
            label="Subject & teacher"
            options={offerings.map((o) => ({ label: o.label, value: o.key }))}
            placeholder={offerings.length ? "Select subject and teacher" : "No subject has a teacher yet"}
            value={offeringKey}
            onChange={(e) => setOfferingKey(e.target.value)}
          />
          <Select
            label="Day"
            options={DAYS_OF_WEEK.map((d) => ({ label: d.label, value: String(d.value) }))}
            value={day}
            onChange={(e) => setDay(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start time" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            <Input label="End time" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
          </div>
          <Input label="Room" placeholder="Optional" value={room} onChange={(e) => setRoom(e.target.value)} />
          {offerings.length === 0 && (
            <div className="flex items-start justify-between gap-3 text-[12px] text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2.5">
              <p>
                Nothing to schedule yet. Subjects are set up on the class itself — add them
                to {armLabel || "this class"} and give each one a teacher, then come back here.
              </p>
              <button
                type="button"
                onClick={() => router.push(`/classes/${armId}`)}
                className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline whitespace-nowrap"
              >
                Open {armLabel || "class"}
              </button>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!offeringKey} onClick={addEntry}>Add period</Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={!!confirmState}
        onClose={() => setConfirmState(null)}
        title={confirmState?.title ?? ""}
        description={confirmState?.description}
        onConfirm={confirmState?.onConfirm ?? (() => {})}
      />
    </div>
  );
}
