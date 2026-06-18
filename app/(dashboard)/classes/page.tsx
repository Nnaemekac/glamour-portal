"use client";

import { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, BookOpen, Trash2, Users, List } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import { classesApi } from "@/lib/api";
import { ClassLevel, ClassArm, Enrollment } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";

type Tab = "levels" | "arms" | "enrollments";

const levelSchema = z.object({
  school_section: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  sort_order: z.string().optional(),
});

const armSchema = z.object({
  level_id: z.string().min(1),
  name: z.string().min(1),
  capacity: z.string().optional(),
});

const enrollSchema = z.object({
  student_id: z.string().min(1),
  class_arm_id: z.string().min(1),
});

type LevelForm = z.infer<typeof levelSchema>;
type ArmForm = z.infer<typeof armSchema>;
type EnrollForm = z.infer<typeof enrollSchema>;

const CATEGORY_OPTIONS = [
  { label: "Kindergarten", value: "KINDERGARTEN" },
  { label: "Primary", value: "PRIMARY" },
  { label: "Junior High", value: "JUNIOR_HIGH" },
  { label: "Senior High", value: "SENIOR_HIGH" },
];

const tabs: { id: Tab; label: string; icon: typeof BookOpen }[] = [
  { id: "levels", label: "Levels", icon: List },
  { id: "arms", label: "Arms", icon: BookOpen },
  { id: "enrollments", label: "Enrollments", icon: Users },
];

export default function ClassesPage() {
  const [tab, setTab] = useState<Tab>("levels");
  const [levels, setLevels] = useState<ClassLevel[]>([]);
  const [arms, setArms] = useState<ClassArm[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(false);
  const [levelModal, setLevelModal] = useState(false);
  const [armModal, setArmModal] = useState(false);
  const [enrollModal, setEnrollModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const levelForm = useForm<LevelForm>({ resolver: zodResolver(levelSchema) });
  const armForm = useForm<ArmForm>({ resolver: zodResolver(armSchema) });
  const enrollForm = useForm<EnrollForm>({ resolver: zodResolver(enrollSchema) });

  const loadLevels = useCallback(async () => {
    setLoading(true); setError(null);
    try { const res = await classesApi.getLevels(); setLevels(res.data); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load levels"); }
    finally { setLoading(false); }
  }, []);

  const loadArms = useCallback(async () => {
    setLoading(true); setError(null);
    try { const res = await classesApi.getArms(); setArms(res.data); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load arms"); }
    finally { setLoading(false); }
  }, []);

  const loadEnrollments = useCallback(async () => {
    setLoading(true); setError(null);
    try { const res = await classesApi.getEnrollments({ limit: 50 }); setEnrollments(res.data.data); }
    catch (err: unknown) { setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load enrollments"); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    if (tab === "levels") loadLevels();
    if (tab === "arms") { loadArms(); loadLevels(); }
    if (tab === "enrollments") { loadEnrollments(); loadArms(); }
  }, [tab, loadLevels, loadArms, loadEnrollments]);

  async function onCreateLevel(data: LevelForm) {
    setSubmitting(true);
    try {
      await classesApi.createLevel({ ...data, sort_order: data.sort_order ? Number(data.sort_order) : 0 });
      toast.success("Level created");
      setLevelModal(false);
      levelForm.reset();
      loadLevels();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  async function onCreateArm(data: ArmForm) {
    setSubmitting(true);
    try {
      await classesApi.createArm({ ...data, capacity: data.capacity ? Number(data.capacity) : 40 });
      toast.success("Arm created");
      setArmModal(false);
      armForm.reset();
      loadArms();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  async function onCreateEnrollment(data: EnrollForm) {
    setSubmitting(true);
    try {
      await classesApi.createEnrollment(data);
      toast.success("Student enrolled");
      setEnrollModal(false);
      enrollForm.reset();
      loadEnrollments();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  function deleteLevel(id: string) {
    setConfirmState({
      title: "Delete class level",
      onConfirm: async () => {
        setConfirmState(null);
        try { await classesApi.deleteLevel(id); toast.success("Deleted"); loadLevels(); }
        catch { toast.error("Failed to delete"); }
      },
    });
  }

  function deleteArm(id: string) {
    setConfirmState({
      title: "Delete class arm",
      onConfirm: async () => {
        setConfirmState(null);
        try { await classesApi.deleteArm(id); toast.success("Deleted"); loadArms(); }
        catch { toast.error("Failed to delete"); }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Classes" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between">
          <div className="flex bg-white border border-[#E5E7EB] rounded-lg p-0.5 gap-0.5">
            {tabs.map((t) => (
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
          <div>
            {tab === "levels" && <Button onClick={() => { setLevelModal(true); levelForm.reset(); }}><Plus size={14} /> Add level</Button>}
            {tab === "arms" && <Button onClick={() => { setArmModal(true); armForm.reset(); }}><Plus size={14} /> Add arm</Button>}
            {tab === "enrollments" && <Button onClick={() => { setEnrollModal(true); enrollForm.reset(); }}><Plus size={14} /> Enroll student</Button>}
          </div>
        </div>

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
            <ErrorState message={error} onRetry={() => { if (tab === "levels") loadLevels(); else if (tab === "arms") { loadArms(); loadLevels(); } else { loadEnrollments(); loadArms(); } }} />
          ) : tab === "levels" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Section</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Category</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Order</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {levels.length === 0 && (
                  <tr><td colSpan={5}><EmptyState icon={List} title="No class levels yet" action={{ label: "Add level", onClick: () => { setLevelModal(true); levelForm.reset(); } }} /></td></tr>
                )}
                {levels.map((l) => (
                  <tr key={l.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{l.name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{l.school_section}</td>
                    <td className="px-5 py-3.5"><Badge variant="neutral">{l.category.replace(/_/g, " ")}</Badge></td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#6B7280]">{l.sort_order}</td>
                    <td className="px-5 py-3.5 text-right">
                      <button onClick={() => deleteLevel(l.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : tab === "arms" ? (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Arm</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Level</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Section</th>
                  <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Capacity</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody>
                {arms.length === 0 && (
                  <tr><td colSpan={6}><EmptyState icon={BookOpen} title="No class arms yet" action={{ label: "Add arm", onClick: () => { setArmModal(true); armForm.reset(); } }} /></td></tr>
                )}
                {arms.map((a) => (
                  <tr key={a.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{a.name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{a.level_name}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#6B7280]">{a.school_section}</td>
                    <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">{a.capacity}</td>
                    <td className="px-5 py-3.5"><Badge status={a.is_active ? "ACTIVE" : "INACTIVE"}>{a.is_active ? "Active" : "Inactive"}</Badge></td>
                    <td className="px-5 py-3.5 text-right">
                      <button onClick={() => deleteArm(a.id)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors">
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-[#F3F4F6]">
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Student</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Admission</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Enrolled</th>
                  <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody>
                {enrollments.length === 0 && (
                  <tr><td colSpan={5}><EmptyState icon={Users} title="No enrollments yet" action={{ label: "Enroll student", onClick: () => { setEnrollModal(true); enrollForm.reset(); } }} /></td></tr>
                )}
                {enrollments.map((e) => (
                  <tr key={e.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                    <td className="px-5 py-3.5 text-[13px] font-medium text-[#111827]">{e.first_name} {e.last_name}</td>
                    <td className="px-5 py-3.5 font-mono text-[12px] text-[#6B7280]">{e.admission_number}</td>
                    <td className="px-5 py-3.5 text-[13px] text-[#374151]">{e.level_name} {e.class_arm_name}</td>
                    <td className="px-5 py-3.5 text-[12px] text-[#9CA3AF]">{new Date(e.enrollment_date).toLocaleDateString("en-GB")}</td>
                    <td className="px-5 py-3.5"><Badge status={e.status}>{e.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </motion.div>
      </main>

      <Modal open={levelModal} onClose={() => { setLevelModal(false); levelForm.reset(); }} title="Create class level">
        <form onSubmit={levelForm.handleSubmit(onCreateLevel)} className="space-y-4">
          <Input label="Class name" placeholder="JSS 1" error={levelForm.formState.errors.name?.message} {...levelForm.register("name")} />
          <Input label="Section" placeholder="JSS" error={levelForm.formState.errors.school_section?.message} {...levelForm.register("school_section")} />
          <Select label="Category" options={CATEGORY_OPTIONS} placeholder="Select category" error={levelForm.formState.errors.category?.message} {...levelForm.register("category")} />
          <Input label="Sort order" type="number" defaultValue="0" {...levelForm.register("sort_order")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setLevelModal(false); levelForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={armModal} onClose={() => { setArmModal(false); armForm.reset(); }} title="Create class arm">
        <form onSubmit={armForm.handleSubmit(onCreateArm)} className="space-y-4">
          <Select label="Class level" options={levels.map((l) => ({ label: l.name, value: l.id }))} placeholder="Select level" error={armForm.formState.errors.level_id?.message} {...armForm.register("level_id")} />
          <Input label="Arm name" placeholder="A" error={armForm.formState.errors.name?.message} {...armForm.register("name")} />
          <Input label="Capacity" type="number" defaultValue="40" {...armForm.register("capacity")} />
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setArmModal(false); armForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create</Button>
          </div>
        </form>
      </Modal>

      <Modal open={enrollModal} onClose={() => { setEnrollModal(false); enrollForm.reset(); }} title="Enroll student">
        <form onSubmit={enrollForm.handleSubmit(onCreateEnrollment)} className="space-y-4">
          <Input label="Student ID" placeholder="Paste student UUID" error={enrollForm.formState.errors.student_id?.message} {...enrollForm.register("student_id")} />
          <Select label="Class arm" options={arms.map((a) => ({ label: `${a.level_name} ${a.name}`, value: a.id }))} placeholder="Select class arm" error={enrollForm.formState.errors.class_arm_id?.message} {...enrollForm.register("class_arm_id")} />
          <p className="text-[12px] text-[#9CA3AF] bg-[#F9FAFB] rounded-lg px-3 py-2.5">
            The student will be enrolled in the currently active session.
          </p>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setEnrollModal(false); enrollForm.reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Enroll</Button>
          </div>
        </form>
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
