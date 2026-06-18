"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Users, BookOpen, DollarSign, GraduationCap, Briefcase } from "lucide-react";
import Header from "@/components/layout/header";
import Badge from "@/components/ui/badge";
import { reportsApi } from "@/lib/api";
import {
  StudentReportRow,
  AttendanceReportRow,
  FinanceReportRow,
  AcademicReportRow,
  TeacherReportRow,
} from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";

type Tab = "students" | "attendance" | "finance" | "academic" | "teachers";

const TABS: { id: Tab; label: string; icon: typeof GraduationCap }[] = [
  { id: "students", label: "Students", icon: GraduationCap },
  { id: "attendance", label: "Attendance", icon: Users },
  { id: "finance", label: "Finance", icon: DollarSign },
  { id: "academic", label: "Academic", icon: BookOpen },
  { id: "teachers", label: "Teachers", icon: Briefcase },
];

interface FinanceSummary {
  total_billed: number;
  total_collected: number;
  total_outstanding: number;
}

export default function ReportsPage() {
  const [tab, setTab] = useState<Tab>("students");
  const [students, setStudents] = useState<StudentReportRow[]>([]);
  const [attendance, setAttendance] = useState<AttendanceReportRow[]>([]);
  const [finance, setFinance] = useState<FinanceReportRow[]>([]);
  const [financeSummary, setFinanceSummary] = useState<FinanceSummary | null>(null);
  const [academic, setAcademic] = useState<AcademicReportRow[]>([]);
  const [teachers, setTeachers] = useState<TeacherReportRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError(null);
      try {
        if (tab === "students") {
          const r = await reportsApi.students();
          setStudents(r.data.data);
        } else if (tab === "attendance") {
          const r = await reportsApi.attendance();
          setAttendance(r.data.data);
        } else if (tab === "finance") {
          const r = await reportsApi.finance();
          setFinanceSummary(r.data.summary);
          setFinance(r.data.data);
        } else if (tab === "academic") {
          const r = await reportsApi.academic();
          setAcademic(r.data.data);
        } else if (tab === "teachers") {
          const r = await reportsApi.teachers();
          setTeachers(r.data.data);
        }
      } catch (err: unknown) {
        setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load report");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [tab]);

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Reports" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex bg-white border border-[#E5E7EB] rounded-lg p-0.5 gap-0.5 w-fit">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-colors ${
                tab === t.id
                  ? "bg-[#111827] text-white"
                  : "text-[#6B7280] hover:text-[#374151]"
              }`}
            >
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        {tab === "finance" && !loading && financeSummary && (
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: "Total billed", value: `₦${Number(financeSummary.total_billed).toLocaleString()}` },
              { label: "Total collected", value: `₦${Number(financeSummary.total_collected).toLocaleString()}` },
              { label: "Outstanding", value: `₦${Number(financeSummary.total_outstanding).toLocaleString()}` },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">{stat.label}</p>
                <p className="text-[22px] font-semibold text-[#111827] mt-1 leading-none">{stat.value}</p>
              </motion.div>
            ))}
          </div>
        )}

        <motion.div
          key={tab}
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
        >
          {loading ? (
            <div className="py-16 flex items-center justify-center">
              <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : error ? (
            <ErrorState message={error} />
          ) : tab === "students" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Gender</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody>
                {students.length === 0 && (
                  <tr><td colSpan={5}><EmptyState icon={GraduationCap} title="No student data" description="Student records will appear here once added." /></td></tr>
                )}
                {students.map((s) => (
                  <tr key={s.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{s.first_name} {s.last_name}</td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{s.admission_number}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">
                      {s.class_level ?? <span className="text-[#D1D5DB]">—</span>}
                      {s.class_arm ? ` ${s.class_arm}` : ""}
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{s.gender ?? <span className="text-[#D1D5DB]">—</span>}</td>
                    <td className="px-5 py-3.5"><Badge status={s.status}>{s.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === "attendance" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Present</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Absent</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Late</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Excused</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Rate</th>
                </tr>
              </thead>
              <tbody>
                {attendance.length === 0 && (
                  <tr><td colSpan={7}><EmptyState icon={Users} title="No attendance data" description="Attendance records will appear here once logged." /></td></tr>
                )}
                {attendance.map((a) => {
                  const rate = Number(a.total) ? Math.round((Number(a.present) / Number(a.total)) * 100) : 0;
                  return (
                    <tr key={a.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{a.first_name} {a.last_name}</td>
                      <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{a.admission_number}</td>
                      <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{a.present}</td>
                      <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{a.absent}</td>
                      <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{a.late}</td>
                      <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{a.excused}</td>
                      <td className="px-5 py-3.5 text-right">
                        <span className={`text-[12px] font-medium ${rate >= 80 ? "text-[#16A34A]" : rate >= 60 ? "text-[#D97706]" : "text-red-500"}`}>
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : tab === "finance" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Term</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Billed</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Paid</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Balance</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody>
                {finance.length === 0 && (
                  <tr><td colSpan={6}><EmptyState icon={DollarSign} title="No finance data" description="Payment records will appear here once invoices are generated." /></td></tr>
                )}
                {finance.map((f) => (
                  <tr key={f.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="text-[13px] font-medium text-[#111827]">{f.first_name} {f.last_name}</p>
                      <p className="text-[11px] text-[#9CA3AF] font-mono mt-0.5">{f.admission_number}</p>
                    </td>
                    <td className="px-5 py-3.5 text-[13px] text-[#6B7280]">{f.term_name}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">₦{Number(f.total_amount).toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#16A34A] font-medium">₦{Number(f.amount_paid).toLocaleString()}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#D97706] font-medium">₦{Number(f.balance).toLocaleString()}</td>
                    <td className="px-5 py-3.5"><Badge status={f.invoice_status}>{f.invoice_status.replace(/_/g, " ")}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === "academic" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subject</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Avg score</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Highest</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Lowest</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Assessments</th>
                </tr>
              </thead>
              <tbody>
                {academic.length === 0 && (
                  <tr><td colSpan={6}><EmptyState icon={BookOpen} title="No academic data" description="Assessment scores will appear here once recorded." /></td></tr>
                )}
                {academic.map((a) => (
                  <tr key={a.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{a.first_name} {a.last_name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{a.subject_name}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] font-semibold text-[#111827]">{a.average_score ?? "—"}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#16A34A]">{a.highest ?? "—"}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-red-400">{a.lowest ?? "—"}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#6B7280]">{a.assessments_taken}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teacher</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Employee No.</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subjects</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teaching</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class arms</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody>
                {teachers.length === 0 && (
                  <tr><td colSpan={6}><EmptyState icon={Briefcase} title="No teacher data" description="Teacher records will appear here once added." /></td></tr>
                )}
                {teachers.map((t) => (
                  <tr key={t.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{t.first_name} {t.last_name}</td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{t.employee_number}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] font-semibold text-[#111827]">{t.subject_count}</td>
                    <td className="px-5 py-3.5">
                      {t.subjects.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {t.subjects.map((s, i) => (
                            <span key={i} className="text-[11px] bg-[#F3F4F6] text-[#374151] px-2 py-0.5 rounded-full">{s}</span>
                          ))}
                        </div>
                      ) : <span className="text-[#D1D5DB] text-[13px]">—</span>}
                    </td>
                    <td className="px-5 py-3.5">
                      {t.class_arms.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {t.class_arms.map((c, i) => (
                            <span key={i} className="text-[11px] bg-[#F3F4F6] text-[#374151] px-2 py-0.5 rounded-full">{c}</span>
                          ))}
                        </div>
                      ) : <span className="text-[#D1D5DB] text-[13px]">—</span>}
                    </td>
                    <td className="px-5 py-3.5"><Badge status={t.is_active ? "ACTIVE" : "INACTIVE"}>{t.is_active ? "Active" : "Inactive"}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </main>
    </div>
  );
}
