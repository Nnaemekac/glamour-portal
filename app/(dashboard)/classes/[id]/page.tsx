"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, CalendarRange, FlaskConical, Pencil, Plus, UserMinus, Users, X } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import Tabs, { TabItem } from "@/components/ui/tabs";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import RecordHeader from "@/components/ui/record-header";
import { DetailCard, DetailGrid, DetailRow } from "@/components/ui/detail";
import {
  apiError,
  classesApi,
  enrollmentsApi,
  sessionsApi,
  studentsApi,
  subjectOfferingsApi,
  subjectsApi,
  teacherAssignmentsApi,
  teachersApi,
  timetablesApi,
} from "@/lib/api";
import { DAYS_OF_WEEK, formatDate, formatTime } from "@/lib/format";
import type {
  AcademicSession,
  ClassArm,
  Enrollment,
  Student,
  Subject,
  SubjectOffering,
  Teacher,
  TimetableEntry,
} from "@/lib/types";

type Tab = "students" | "teachers" | "subjects" | "timetable";

interface SubjectRow {
  offeringId: string | null;
  subjectId: string;
  name: string;
  code: string;
  compulsory: boolean | null;
  teacher: Teacher | null;
}

export default function ClassDetailsPage() {
  const { id } = useParams<{ id: string }>();

  const [tab, setTab] = useState<Tab>("students");
  const [arm, setArm] = useState<ClassArm | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [offerings, setOfferings] = useState<SubjectOffering[] | null>(null);
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [sessions, setSessions] = useState<AcademicSession[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [enrollOpen, setEnrollOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [subjectOpen, setSubjectOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState("");
  const [selectedSession, setSelectedSession] = useState("");
  const [selectedTeacher, setSelectedTeacher] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [teacherForSubject, setTeacherForSubject] = useState<SubjectRow | null>(null);
  const [selectedSubjectTeacher, setSelectedSubjectTeacher] = useState("");
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; confirmLabel?: string; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const armRes = await classesApi.getArms();
      const found = armRes.data.find((a) => a.id === id) ?? null;
      if (!found) {
        setError("Class not found");
        setLoading(false);
        return;
      }
      setArm(found);
    } catch (err) {
      setError(apiError(err, "Failed to load class"));
      setLoading(false);
      return;
    }

    const [teacherRes, enrollmentRes, sessionRes, studentRes, subjectRes, offeringRes] =
      await Promise.allSettled([
        teachersApi.list({ limit: 100 }),
        enrollmentsApi.list({ limit: 100, class_arm_id: id }),
        sessionsApi.list({ limit: 50 }),
        studentsApi.list({ limit: 100, status: "ACTIVE" }),
        subjectsApi.list({ limit: 100 }),
        subjectOfferingsApi.list({ class_arm_id: id }),
      ]);

    if (teacherRes.status === "fulfilled") setTeachers(teacherRes.value.data.data);
    if (enrollmentRes.status === "fulfilled") setEnrollments(enrollmentRes.value.data.data);
    if (studentRes.status === "fulfilled") setStudents(studentRes.value.data.data);
    if (subjectRes.status === "fulfilled") setSubjects(subjectRes.value.data.data);
    setOfferings(offeringRes.status === "fulfilled" ? offeringRes.value.data : null);
    let sessionForTimetable = "";
    if (sessionRes.status === "fulfilled") {
      const list = sessionRes.value.data.data;
      setSessions(list);
      const chosen = list.find((s) => s.is_active) ?? list[0];
      if (chosen) {
        setSelectedSession(chosen.id);
        sessionForTimetable = chosen.id;
      }
    }

    if (sessionForTimetable) {
      try {
        const tt = await timetablesApi.get({ class_arm_id: id, session_id: sessionForTimetable });
        setEntries(tt.data.entries);
      } catch {
        setEntries([]);
      }
    } else {
      setEntries([]);
    }

    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const classTeachers = useMemo(
    () => teachers.filter((t) => (t.assigned_classes ?? []).some((c) => c.class_arm_id === id)),
    [teachers, id]
  );

  const teacherByOffering = useMemo(() => {
    const map = new Map<string, Teacher>();
    teachers.forEach((t) => {
      (t.assigned_subjects ?? [])
        .filter((s) => s.class_arm_id === id)
        .forEach((s) => map.set(s.offering_id, t));
    });
    return map;
  }, [teachers, id]);

  const subjectRows = useMemo<SubjectRow[]>(() => {
    if (offerings) {
      return offerings.map((o) => ({
        offeringId: o.id,
        subjectId: o.subject_id,
        name: o.subject_name,
        code: o.subject_code,
        compulsory: o.is_compulsory,
        teacher: teacherByOffering.get(o.id) ?? null,
      }));
    }
    const map = new Map<string, SubjectRow>();
    teachers.forEach((t) => {
      (t.assigned_subjects ?? [])
        .filter((s) => s.class_arm_id === id)
        .forEach((s) => {
          map.set(s.offering_id, {
            offeringId: s.offering_id,
            subjectId: s.subject_id,
            name: s.subject_name,
            code: s.subject_code,
            compulsory: null,
            teacher: t,
          });
        });
    });
    return [...map.values()];
  }, [offerings, teachers, teacherByOffering, id]);

  const activeStudents = enrollments.filter((e) => e.status === "ACTIVE");
  const enrolledIds = new Set(enrollments.map((e) => e.student_id));
  const availableStudents = students.filter((s) => !enrolledIds.has(s.id));
  const assignedTeacherIds = new Set(classTeachers.map((t) => t.id));
  const availableTeachers = teachers.filter((t) => !assignedTeacherIds.has(t.id));
  const offeredSubjectIds = new Set(subjectRows.map((r) => r.subjectId));
  const availableSubjects = subjects.filter((s) => !offeredSubjectIds.has(s.id));

  async function enrollStudent() {
    if (!selectedStudent || !selectedSession) {
      toast.error("Select a student and a session");
      return;
    }
    setSaving(true);
    try {
      await enrollmentsApi.create({
        student_id: selectedStudent,
        class_arm_id: id,
        session_id: selectedSession,
      });
      toast.success("Student enrolled");
      setEnrollOpen(false);
      setSelectedStudent("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to enroll student"));
    } finally {
      setSaving(false);
    }
  }

  async function assignTeacher() {
    if (!selectedTeacher) return;
    setSaving(true);
    try {
      await teacherAssignmentsApi.assignClasses(selectedTeacher, [id]);
      toast.success("Teacher assigned to class");
      setAssignOpen(false);
      setSelectedTeacher("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to assign teacher"));
    } finally {
      setSaving(false);
    }
  }

  async function addSubject() {
    if (!selectedSubject || !selectedSession) {
      toast.error("Select a subject and a session");
      return;
    }
    setSaving(true);
    try {
      await subjectOfferingsApi.create({
        subject_id: selectedSubject,
        class_arm_id: id,
        session_id: selectedSession,
      });
      toast.success("Subject added to class");
      setSubjectOpen(false);
      setSelectedSubject("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to add subject"));
    } finally {
      setSaving(false);
    }
  }

  async function assignTeacherToSubject() {
    if (!teacherForSubject?.offeringId || !selectedSubjectTeacher) return;
    setSaving(true);
    try {
      await teacherAssignmentsApi.assignSubjects(selectedSubjectTeacher, [teacherForSubject.offeringId]);
      toast.success("Teacher assigned to subject");
      setTeacherForSubject(null);
      setSelectedSubjectTeacher("");
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to assign teacher"));
    } finally {
      setSaving(false);
    }
  }

  function withdrawStudent(enrollmentId: string, name: string) {
    setConfirmState({
      title: "Remove from class",
      description: `${name} will be marked as withdrawn from this class.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await enrollmentsApi.withdraw(enrollmentId);
          toast.success("Student removed from class");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to remove student"));
        }
      },
    });
  }

  function removeTeacher(teacherId: string, name: string) {
    setConfirmState({
      title: "Remove teacher from class",
      description: `${name} will no longer be assigned to this class.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await teacherAssignmentsApi.removeClass(teacherId, id);
          toast.success("Teacher removed from class");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to remove teacher"));
        }
      },
    });
  }

  function removeSubject(row: SubjectRow) {
    setConfirmState({
      title: "Remove subject from class",
      description: row.teacher
        ? `${row.name} is taught by ${row.teacher.first_name} ${row.teacher.last_name} here. The teacher will be unassigned and the subject removed from this class.`
        : `${row.name} will no longer be offered in this class.`,
      confirmLabel: "Remove",
      onConfirm: async () => {
        setConfirmState(null);
        if (!row.offeringId) return;
        try {
          if (row.teacher) {
            await teacherAssignmentsApi.removeSubject(row.teacher.id, row.offeringId);
          }
          await subjectOfferingsApi.remove(row.offeringId);
          toast.success("Subject removed from class");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to remove subject"));
        }
      },
    });
  }

  const tabs: TabItem<Tab>[] = [
    { id: "students", label: "Students", icon: Users, count: activeStudents.length },
    { id: "teachers", label: "Teachers", icon: Users, count: classTeachers.length },
    { id: "subjects", label: "Subjects", icon: FlaskConical, count: subjectRows.length },
    { id: "timetable", label: "Timetable", icon: CalendarRange, count: entries.length },
  ];

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Class" />
      <main className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-4">
        {loading ? (
          <Spinner className="py-24" />
        ) : error || !arm ? (
          <div className="bg-white rounded-xl border border-[#E5E7EB]">
            <ErrorState message={error ?? "Class not found"} onRetry={load} />
          </div>
        ) : (
          <>
            <RecordHeader
              backHref="/classes"
              backLabel="Back to classes"
              title={`${arm.level_name} ${arm.name}`}
              subtitle={arm.school_section}
              meta={
                <>
                  <Badge status={arm.is_active ? "ACTIVE" : "INACTIVE"}>{arm.is_active ? "Active" : "Inactive"}</Badge>
                  <Badge variant="info">{activeStudents.length} of {arm.capacity} students</Badge>
                  <Badge variant="neutral">{classTeachers.length} teachers</Badge>
                  <Badge variant="neutral">{subjectRows.length} subjects</Badge>
                </>
              }
              actions={
                <>
                  <Link href="/timetable">
                    <Button variant="secondary" size="sm"><CalendarRange size={13} /> Timetable</Button>
                  </Link>
                  <Link href={`/classes/${arm.id}/edit`}>
                    <Button size="sm"><Pencil size={13} /> Edit</Button>
                  </Link>
                </>
              }
            />

            <DetailCard title="Class configuration" delay={0.04}>
              <DetailGrid>
                <DetailRow label="Class" value={`${arm.level_name} ${arm.name}`} />
                <DetailRow label="Arm" value={arm.name} />
                <DetailRow label="Level" value={arm.level_name} />
                <DetailRow label="Section" value={arm.school_section} />
                <DetailRow label="Capacity" value={String(arm.capacity)} />
                <DetailRow label="Enrolled" value={`${activeStudents.length} of ${arm.capacity}`} />
                <DetailRow label="Status" value={<Badge status={arm.is_active ? "ACTIVE" : "INACTIVE"}>{arm.is_active ? "Active" : "Inactive"}</Badge>} />
                <DetailRow label="Created" value={formatDate(arm.created_at)} />
              </DetailGrid>
            </DetailCard>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <Tabs tabs={tabs} active={tab} onChange={setTab} />
              {tab === "students" && (
                <Button size="sm" onClick={() => setEnrollOpen(true)}><Plus size={13} /> Enroll student</Button>
              )}
              {tab === "teachers" && (
                <Button size="sm" onClick={() => setAssignOpen(true)}><Plus size={13} /> Assign teacher</Button>
              )}
              {tab === "subjects" && (
                <Button size="sm" onClick={() => setSubjectOpen(true)}><Plus size={13} /> Add subject</Button>
              )}
            </div>

            <motion.div
              key={tab}
              className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
            >
              {tab === "students" && (
                enrollments.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No students in this class"
                    description="Enroll a student to build the class register."
                    action={{ label: "Enroll student", onClick: () => setEnrollOpen(true) }}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[620px]">
                      <thead>
                        <tr className="border-b border-[#F3F4F6]">
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission</th>
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Session</th>
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Enrolled</th>
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                          <th className="px-5 py-3" />
                        </tr>
                      </thead>
                      <tbody>
                        {enrollments.map((e) => (
                          <tr key={e.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                            <td className="px-5 py-3.5">
                              <Link href={`/students/${e.student_id}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                                {e.student_first_name} {e.student_last_name}
                              </Link>
                            </td>
                            <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{e.admission_number}</td>
                            <td className="px-5 py-3.5 text-[13px] text-[#374151]">{e.session_name}</td>
                            <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{formatDate(e.enrollment_date)}</td>
                            <td className="px-5 py-3.5"><Badge status={e.status}>{e.status}</Badge></td>
                            <td className="px-5 py-3.5 text-right">
                              {e.status === "ACTIVE" && (
                                <button
                                  onClick={() => withdrawStudent(e.id, `${e.student_first_name} ${e.student_last_name}`)}
                                  className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                                  title="Remove from class"
                                >
                                  <UserMinus size={13} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {tab === "teachers" && (
                classTeachers.length === 0 ? (
                  <EmptyState
                    icon={Users}
                    title="No teachers on this class"
                    description="Assign a teacher so they can take attendance and record results."
                    action={{ label: "Assign teacher", onClick: () => setAssignOpen(true) }}
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[560px]">
                      <thead>
                        <tr className="border-b border-[#F3F4F6]">
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teacher</th>
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Employee No.</th>
                          <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Department</th>
                          <th className="px-5 py-3" />
                        </tr>
                      </thead>
                      <tbody>
                        {classTeachers.map((t) => (
                          <tr key={t.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                            <td className="px-5 py-3.5">
                              <Link href={`/teachers/${t.id}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                                {t.first_name} {t.last_name}
                              </Link>
                            </td>
                            <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{t.employee_number}</td>
                            <td className="px-5 py-3.5 text-[13px] text-[#374151]">{t.department ?? "—"}</td>
                            <td className="px-5 py-3.5 text-right">
                              <button
                                onClick={() => removeTeacher(t.id, `${t.first_name} ${t.last_name}`)}
                                className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                                title="Remove from class"
                              >
                                <X size={13} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {tab === "subjects" && (
                <>
                  {subjectRows.length === 0 ? (
                    <EmptyState
                      icon={FlaskConical}
                      title="No subjects in this class"
                      description="Add the subjects taught here, then assign a teacher to each one."
                      action={{ label: "Add subject", onClick: () => setSubjectOpen(true) }}
                    />
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[600px]">
                        <thead>
                          <tr className="border-b border-[#F3F4F6]">
                            <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subject</th>
                            <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Code</th>
                            <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Type</th>
                            <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teacher</th>
                            <th className="px-5 py-3" />
                          </tr>
                        </thead>
                        <tbody>
                          {subjectRows.map((s) => (
                            <tr key={s.offeringId ?? s.subjectId} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                              <td className="px-5 py-3.5">
                                <Link href={`/subjects/${s.subjectId}`} className="text-[13px] font-medium text-[#111827] hover:text-[#1B3A8E] transition-colors">
                                  {s.name}
                                </Link>
                              </td>
                              <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{s.code}</td>
                              <td className="px-5 py-3.5">
                                {s.compulsory === null
                                  ? <span className="text-[#D1D5DB] text-[13px]">—</span>
                                  : <Badge variant="neutral">{s.compulsory ? "Compulsory" : "Elective"}</Badge>}
                              </td>
                              <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                                {s.teacher ? (
                                  <Link href={`/teachers/${s.teacher.id}`} className="hover:text-[#1B3A8E] transition-colors">
                                    {s.teacher.first_name} {s.teacher.last_name}
                                  </Link>
                                ) : (
                                  <button
                                    onClick={() => { setTeacherForSubject(s); setSelectedSubjectTeacher(""); }}
                                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#1B3A8E] hover:underline"
                                  >
                                    <Plus size={12} /> Assign teacher
                                  </button>
                                )}
                              </td>
                              <td className="px-5 py-3.5 text-right">
                                <button
                                  onClick={() => removeSubject(s)}
                                  className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                                  title="Remove from class"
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
                </>
              )}

              {tab === "timetable" && (
                entries.length === 0 ? (
                  <div className="px-5 py-10 flex flex-col items-center gap-2">
                    <BookOpen size={20} className="text-[#D1D5DB]" />
                    <p className="text-[13px] text-[#9CA3AF]">No periods scheduled for this class.</p>
                    <Link href="/timetable" className="text-[12px] font-medium text-[#1B3A8E] hover:underline">
                      Build the timetable
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5">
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
                              <div key={e.id} className="px-4 py-3">
                                <p className="text-[13px] font-medium text-[#111827]">{e.subject_name}</p>
                                <p className="text-[11px] text-[#6B7280] mt-0.5">
                                  {e.teacher_first_name} {e.teacher_last_name}
                                </p>
                                <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                                  {formatTime(e.start_time)} – {formatTime(e.end_time)}
                                  {e.room && ` · ${e.room}`}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )
              )}
            </motion.div>
          </>
        )}
      </main>

      <Modal open={enrollOpen} onClose={() => setEnrollOpen(false)} title="Enroll student">
        <div className="space-y-4">
          <Select
            label="Student"
            options={availableStudents.map((s) => ({
              label: `${s.first_name} ${s.last_name} — ${s.admission_number}`,
              value: s.id,
            }))}
            placeholder={availableStudents.length ? "Select a student" : "No unenrolled students available"}
            value={selectedStudent}
            onChange={(e) => setSelectedStudent(e.target.value)}
          />
          <Select
            label="Academic session"
            options={sessions.map((s) => ({ label: s.is_active ? `${s.name} (active)` : s.name, value: s.id }))}
            placeholder="Select a session"
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setEnrollOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedStudent} onClick={enrollStudent}>Enroll</Button>
          </div>
        </div>
      </Modal>

      <Modal open={assignOpen} onClose={() => setAssignOpen(false)} title="Assign teacher">
        <div className="space-y-4">
          <Select
            label="Teacher"
            options={availableTeachers.map((t) => ({
              label: `${t.first_name} ${t.last_name} — ${t.employee_number}`,
              value: t.id,
            }))}
            placeholder={availableTeachers.length ? "Select a teacher" : "All teachers already assigned"}
            value={selectedTeacher}
            onChange={(e) => setSelectedTeacher(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setAssignOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedTeacher} onClick={assignTeacher}>Assign</Button>
          </div>
        </div>
      </Modal>

      <Modal
        open={!!teacherForSubject}
        onClose={() => setTeacherForSubject(null)}
        title={`Assign a teacher to ${teacherForSubject?.name ?? "subject"}`}
      >
        <div className="space-y-4">
          <Select
            label="Teacher"
            options={teachers.map((t) => ({
              label: `${t.first_name} ${t.last_name} — ${t.employee_number}`,
              value: t.id,
            }))}
            placeholder={teachers.length ? "Select a teacher" : "No teachers added yet"}
            value={selectedSubjectTeacher}
            onChange={(e) => setSelectedSubjectTeacher(e.target.value)}
          />
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
            Once a subject has a teacher, it can be placed on this class&apos;s timetable.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setTeacherForSubject(null)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedSubjectTeacher} onClick={assignTeacherToSubject}>
              Assign teacher
            </Button>
          </div>
        </div>
      </Modal>

      <Modal open={subjectOpen} onClose={() => setSubjectOpen(false)} title="Add subject to class">
        <div className="space-y-4">
          <Select
            label="Subject"
            options={availableSubjects.map((s) => ({ label: `${s.name} (${s.code})`, value: s.id }))}
            placeholder={availableSubjects.length ? "Select a subject" : "All subjects already offered"}
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          />
          <Select
            label="Academic session"
            options={sessions.map((s) => ({ label: s.is_active ? `${s.name} (active)` : s.name, value: s.id }))}
            placeholder="Select a session"
            value={selectedSession}
            onChange={(e) => setSelectedSession(e.target.value)}
          />
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
            Assign a teacher to the subject afterwards from that teacher&apos;s page.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setSubjectOpen(false)}>Cancel</Button>
            <Button type="button" loading={saving} disabled={!selectedSubject} onClick={addSubject}>Add subject</Button>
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
