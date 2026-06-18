"use client";

import { useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Plus, ChevronDown, ChevronUp, Lock, Play, Calendar } from "lucide-react";
import toast from "react-hot-toast";
import Header from "@/components/layout/header";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Badge from "@/components/ui/badge";
import Modal from "@/components/ui/modal";
import { sessionsApi } from "@/lib/api";
import { SessionWithTerms } from "@/lib/types";
import EmptyState from "@/components/ui/empty-state";
import ErrorState from "@/components/ui/error-state";

const schema = z.object({
  name: z.string().min(1),
  start_date: z.string().min(1),
  end_date: z.string().min(1),
});

type FormData = z.infer<typeof schema>;

export default function SessionsPage() {
  const [sessions, setSessions] = useState<SessionWithTerms[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await sessionsApi.list({ limit: 50 });
      setSessions(res.data.data as SessionWithTerms[]);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed to load sessions");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  async function onCreate(data: FormData) {
    setSubmitting(true);
    try {
      await sessionsApi.create(data);
      toast.success("Session created");
      setModalOpen(false);
      reset();
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { error?: string } } })?.response?.data?.error ?? "Failed");
    } finally { setSubmitting(false); }
  }

  async function activate(id: string) {
    try { await sessionsApi.activate(id); toast.success("Session activated"); load(); }
    catch { toast.error("Failed to activate"); }
  }

  async function lock(id: string) {
    try { await sessionsApi.lock(id); toast.success("Session locked"); load(); }
    catch { toast.error("Failed to lock"); }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Header title="Sessions" />
      <main className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-3">

        <div className="flex items-center justify-between">
          <p className="text-[13px] text-[#9CA3AF]">{sessions.length} session{sessions.length !== 1 ? "s" : ""}</p>
          <Button onClick={() => { setModalOpen(true); reset(); }}>
            <Plus size={14} /> New session
          </Button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl">
            <ErrorState message={error} onRetry={load} />
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-white border border-[#E5E7EB] rounded-xl">
            <EmptyState icon={Calendar} title="No academic sessions yet" description="Create one to get started." action={{ label: "New session", onClick: () => { setModalOpen(true); reset(); } }} />
          </div>
        ) : (
          <div className="space-y-2">
            {sessions.map((s, i) => (
              <motion.div
                key={s.id}
                className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
              >
                <button
                  className="w-full flex items-center justify-between px-5 py-4 hover:bg-[#FAFAFA] transition-colors"
                  onClick={() => setExpanded(expanded === s.id ? null : s.id)}
                >
                  <div className="flex items-center gap-4">
                    <div className="text-left">
                      <p className="text-[14px] font-semibold text-[#111827]">{s.name}</p>
                      <p className="text-[12px] text-[#9CA3AF] mt-0.5">
                        {new Date(s.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                        {" – "}
                        {new Date(s.end_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {s.is_active && <Badge variant="success">Active</Badge>}
                      {s.is_locked && <Badge variant="neutral">Locked</Badge>}
                      {s.terms?.length > 0 && (
                        <span className="text-[11px] text-[#9CA3AF] bg-[#F9FAFB] border border-[#E5E7EB] px-2 py-0.5 rounded-full">
                          {s.terms.length} term{s.terms.length !== 1 ? "s" : ""}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!s.is_active && !s.is_locked && (
                      <button
                        onClick={(e) => { e.stopPropagation(); activate(s.id); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] transition-colors"
                      >
                        <Play size={11} /> Activate
                      </button>
                    )}
                    {s.is_active && !s.is_locked && (
                      <button
                        onClick={(e) => { e.stopPropagation(); lock(s.id); }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium text-[#374151] border border-[#E5E7EB] hover:bg-[#F9FAFB] transition-colors"
                      >
                        <Lock size={11} /> Lock
                      </button>
                    )}
                    {s.is_locked && (
                      <span className="flex items-center gap-1.5 text-[12px] text-[#9CA3AF]">
                        <Lock size={11} /> Locked
                      </span>
                    )}
                    {expanded === s.id ? <ChevronUp size={15} className="text-[#9CA3AF]" /> : <ChevronDown size={15} className="text-[#9CA3AF]" />}
                  </div>
                </button>

                <AnimatePresence>
                  {expanded === s.id && s.terms?.length > 0 && (
                    <motion.div
                      key="terms"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 pb-4 border-t border-[#F3F4F6]">
                        <p className="text-[11px] font-medium text-[#9CA3AF] uppercase tracking-wide pt-4 pb-3">Terms</p>
                        <div className="grid grid-cols-3 gap-3">
                          {s.terms.map((t) => (
                            <div key={t.id} className="border border-[#E5E7EB] rounded-lg px-4 py-3">
                              <p className="text-[13px] font-medium text-[#111827]">{t.name}</p>
                              <p className="text-[11px] text-[#9CA3AF] mt-0.5">
                                {new Date(t.start_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                                {" – "}
                                {new Date(t.end_date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                              </p>
                              <div className="mt-2">
                                {t.is_active ? <Badge variant="success">Active</Badge> : <Badge variant="neutral">Inactive</Badge>}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      <Modal open={modalOpen} onClose={() => { setModalOpen(false); reset(); }} title="New academic session">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-4">
          <Input label="Session name" placeholder="2024/2025 Session" error={errors.name?.message} {...register("name")} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Start date" type="date" error={errors.start_date?.message} {...register("start_date")} />
            <Input label="End date" type="date" error={errors.end_date?.message} {...register("end_date")} />
          </div>
          <div className="flex justify-end gap-2 pt-1">
            <Button variant="secondary" type="button" onClick={() => { setModalOpen(false); reset(); }}>Cancel</Button>
            <Button type="submit" loading={submitting}>Create session</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
