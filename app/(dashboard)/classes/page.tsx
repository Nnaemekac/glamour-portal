"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { BookOpen, Eye, Layers, Pencil, Plus, Search, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Badge from "@/components/ui/badge";
import Input from "@/components/ui/input";
import Modal from "@/components/ui/modal";
import Select from "@/components/ui/select";
import Spinner from "@/components/ui/spinner";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";
import ConfirmModal from "@/components/ui/confirm-modal";
import { apiError, classesApi, enrollmentsApi, teachersApi } from "@/lib/api";
import type { ClassArm, ClassLevel, Enrollment, Teacher } from "@/lib/types";

const CATEGORY_OPTIONS = [
  { label: "Kindergarten", value: "KINDERGARTEN" },
  { label: "Primary", value: "PRIMARY" },
  { label: "Junior High", value: "JUNIOR_HIGH" },
  { label: "Senior High", value: "SENIOR_HIGH" },
];

export default function ClassesPage() {
  const router = useRouter();
  const [levels, setLevels] = useState<ClassLevel[]>([]);
  const [arms, setArms] = useState<ClassArm[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [levelsOpen, setLevelsOpen] = useState(false);
  const [levelModal, setLevelModal] = useState(false);
  const [editLevel, setEditLevel] = useState<ClassLevel | null>(null);
  const [levelName, setLevelName] = useState("");
  const [levelSection, setLevelSection] = useState("");
  const [levelCategory, setLevelCategory] = useState("PRIMARY");
  const [levelOrder, setLevelOrder] = useState("0");
  const [saving, setSaving] = useState(false);
  const [confirmState, setConfirmState] = useState<{ title: string; description?: string; onConfirm: () => void } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [levelRes, armRes] = await Promise.all([classesApi.getLevels(), classesApi.getArms()]);
      setLevels(levelRes.data);
      setArms(armRes.data);
    } catch (err) {
      setError(apiError(err, "Failed to load classes"));
      setLoading(false);
      return;
    }

    const [teacherRes, enrollmentRes] = await Promise.allSettled([
      teachersApi.list({ limit: 100 }),
      enrollmentsApi.list({ limit: 100, status: "ACTIVE" }),
    ]);
    if (teacherRes.status === "fulfilled") setTeachers(teacherRes.value.data.data);
    if (enrollmentRes.status === "fulfilled") setEnrollments(enrollmentRes.value.data.data);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => {
    return arms.map((a) => {
      const teacherCount = teachers.filter((t) =>
        (t.assigned_classes ?? []).some((c) => c.class_arm_id === a.id)
      ).length;
      const subjectIds = new Set<string>();
      teachers.forEach((t) => {
        (t.assigned_subjects ?? [])
          .filter((s) => s.class_arm_id === a.id)
          .forEach((s) => subjectIds.add(s.subject_id));
      });
      return {
        arm: a,
        students: enrollments.filter((e) => e.class_arm_id === a.id).length,
        teachers: teacherCount,
        subjects: subjectIds.size,
      };
    });
  }, [arms, teachers, enrollments]);

  const filtered = search
    ? rows.filter((r) =>
        `${r.arm.level_name} ${r.arm.name}`.toLowerCase().includes(search.toLowerCase())
      )
    : rows;

  function openCreateLevel() {
    setEditLevel(null);
    setLevelName("");
    setLevelSection("");
    setLevelCategory("PRIMARY");
    setLevelOrder("0");
    setLevelModal(true);
  }

  function openEditLevel(l: ClassLevel) {
    setEditLevel(l);
    setLevelName(l.name);
    setLevelSection(l.school_section);
    setLevelCategory(l.category);
    setLevelOrder(String(l.sort_order ?? 0));
    setLevelModal(true);
  }

  async function saveLevel() {
    if (!levelName.trim() || !levelSection.trim()) {
      toast.error("Class name and section are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: levelName.trim(),
        school_section: levelSection.trim(),
        category: levelCategory,
        sort_order: Number(levelOrder) || 0,
      };
      if (editLevel) {
        await classesApi.updateLevel(editLevel.id, payload);
        toast.success("Class level updated");
      } else {
        await classesApi.createLevel(payload);
        toast.success("Class level created");
      }
      setLevelModal(false);
      load();
    } catch (err) {
      toast.error(apiError(err, "Failed to save class level"));
    } finally {
      setSaving(false);
    }
  }

  function deleteLevel(l: ClassLevel) {
    setConfirmState({
      title: "Delete class level",
      description: `${l.name} will be removed. Classes under it must be deleted first.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await classesApi.deleteLevel(l.id);
          toast.success("Class level deleted");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to delete class level"));
        }
      },
    });
  }

  function deleteArm(a: ClassArm) {
    setConfirmState({
      title: "Delete class",
      description: `${a.level_name} ${a.name} will be removed.`,
      onConfirm: async () => {
        setConfirmState(null);
        try {
          await classesApi.deleteArm(a.id);
          toast.success("Class deleted");
          load();
        } catch (err) {
          toast.error(apiError(err, "Failed to delete class"));
        }
      },
    });
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Classes" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-4">

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              placeholder="Search class"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-2 text-[13px] border border-[#E5E7EB] rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1B3A8E] w-56 placeholder-[#9CA3AF]"
            />
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" onClick={() => setLevelsOpen(true)}>
              <Layers size={14} /> Class levels
            </Button>
            <Button onClick={() => router.push("/classes/new")}>
              <Plus size={14} /> New class
            </Button>
          </div>
        </div>

        <motion.div
          className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="px-5 py-3 border-b border-[#F3F4F6]">
            <span className="text-[12px] text-[#9CA3AF]">
              {arms.length} classes across {levels.length} levels
            </span>
          </div>

          {loading ? (
            <Spinner />
          ) : error ? (
            <ErrorState message={error} onRetry={load} />
          ) : filtered.length === 0 ? (
            search ? (
              <EmptyState icon={BookOpen} title="No classes found" description="Try a different class name." />
            ) : levels.length === 0 ? (
              <EmptyState
                icon={Layers}
                title="Start with a class level"
                description="Levels are year groups like JSS 1 or Primary 4. Create one, then add classes under it."
                action={{ label: "Create class level", onClick: () => { setLevelsOpen(true); openCreateLevel(); } }}
              />
            ) : (
              <EmptyState
                icon={BookOpen}
                title="No classes yet"
                description={`You have ${levels.length} class level${levels.length > 1 ? "s" : ""}. Add a class such as A or B under one of them.`}
                action={{ label: "New class", onClick: () => router.push("/classes/new") }}
              />
            )
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px]">
                <thead>
                  <tr className="border-b border-[#F3F4F6]">
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Class</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Level</th>
                    <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Students</th>
                    <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Teachers</th>
                    <th className="text-right px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Subjects</th>
                    <th className="text-left px-5 py-3 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Status</th>
                    <th className="px-5 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map(({ arm, students, teachers: tc, subjects }) => (
                    <tr key={arm.id} className="border-b border-[#F9FAFB] last:border-0 hover:bg-[#FAFAFA] transition-colors">
                      <td className="px-5 py-3.5">
                        <Link href={`/classes/${arm.id}`} className="flex items-center gap-2.5 group/name">
                          <span className="w-8 h-8 rounded-lg bg-[#1B3A8E]/[0.08] flex items-center justify-center">
                            <Users size={14} className="text-[#1B3A8E]" />
                          </span>
                          <span className="text-[13px] font-medium text-[#111827] group-hover/name:text-[#1B3A8E] transition-colors">
                            {arm.level_name} {arm.name}
                          </span>
                        </Link>
                      </td>
                      <td className="px-5 py-3.5 text-[13px] text-[#374151]">{arm.level_name}</td>
                      <td className="px-5 py-3.5 text-right text-[13px] text-[#374151]">
                        {students}
                        <span className="text-[#9CA3AF]"> / {arm.capacity}</span>
                      </td>
                      <td className="px-5 py-3.5 text-right"><Badge variant="neutral">{tc}</Badge></td>
                      <td className="px-5 py-3.5 text-right"><Badge variant="neutral">{subjects}</Badge></td>
                      <td className="px-5 py-3.5">
                        <Badge status={arm.is_active ? "ACTIVE" : "INACTIVE"}>{arm.is_active ? "Active" : "Inactive"}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1 justify-end">
                          <Link href={`/classes/${arm.id}`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="View">
                            <Eye size={13} />
                          </Link>
                          <Link href={`/classes/${arm.id}/edit`} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors" title="Edit">
                            <Pencil size={13} />
                          </Link>
                          <button onClick={() => deleteArm(arm)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors" title="Delete">
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </main>

      <Modal open={levelsOpen} onClose={() => setLevelsOpen(false)} title="Class levels" size="xl">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-[#6B7280]">
              Levels are the year groups (JSS 1, Primary 4). Classes sit under them.
            </p>
            <Button size="sm" onClick={openCreateLevel}><Plus size={13} /> Add level</Button>
          </div>
          {levels.length === 0 ? (
            <p className="py-8 text-[13px] text-[#9CA3AF] text-center">No class levels yet.</p>
          ) : (
            <div className="rounded-lg border border-[#F3F4F6] overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-[#F3F4F6] bg-[#FAFAFA]">
                    <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Name</th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Section</th>
                    <th className="text-left px-4 py-2.5 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Category</th>
                    <th className="text-right px-4 py-2.5 text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide">Order</th>
                    <th className="px-4 py-2.5" />
                  </tr>
                </thead>
                <tbody>
                  {levels.map((l) => (
                    <tr key={l.id} className="border-b border-[#F9FAFB] last:border-0">
                      <td className="px-4 py-2.5 text-[13px] font-medium text-[#111827]">{l.name}</td>
                      <td className="px-4 py-2.5 text-[13px] text-[#374151]">{l.school_section}</td>
                      <td className="px-4 py-2.5"><Badge variant="neutral">{l.category.replace(/_/g, " ")}</Badge></td>
                      <td className="px-4 py-2.5 text-right text-[13px] text-[#6B7280]">{l.sort_order}</td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1 justify-end">
                          <button onClick={() => openEditLevel(l)} className="p-1.5 rounded-md hover:bg-[#F3F4F6] text-[#9CA3AF] hover:text-[#374151] transition-colors">
                            <Pencil size={12} />
                          </button>
                          <button onClick={() => deleteLevel(l)} className="p-1.5 rounded-md hover:bg-[#FEF2F2] text-[#9CA3AF] hover:text-red-500 transition-colors">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

      <Modal
        open={levelModal}
        onClose={() => setLevelModal(false)}
        title={editLevel ? "Edit class level" : "Create class level"}
      >
        <div className="space-y-4">
          <Input label="Class name" placeholder="JSS 1" value={levelName} onChange={(e) => setLevelName(e.target.value)} />
          <Input label="Section" placeholder="JSS" value={levelSection} onChange={(e) => setLevelSection(e.target.value)} />
          <Select
            label="Category"
            options={CATEGORY_OPTIONS}
            value={levelCategory}
            onChange={(e) => setLevelCategory(e.target.value)}
          />
          <Input label="Sort order" type="number" value={levelOrder} onChange={(e) => setLevelOrder(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" type="button" onClick={() => setLevelModal(false)}>Cancel</Button>
            <Button type="button" loading={saving} onClick={saveLevel}>
              {editLevel ? "Save changes" : "Create level"}
            </Button>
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
