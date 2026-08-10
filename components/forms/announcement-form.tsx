"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import Button from "@/components/ui/button";
import Input from "@/components/ui/input";
import Select from "@/components/ui/select";
import Textarea from "@/components/ui/textarea";
import { announcementsApi, apiError } from "@/lib/api";
import type { Announcement, AnnouncementAudience } from "@/lib/types";

const AUDIENCE_OPTIONS = [
  { label: "Everyone", value: "ALL" },
  { label: "Students", value: "STUDENTS" },
  { label: "Teachers", value: "TEACHERS" },
  { label: "Parents", value: "PARENTS" },
  { label: "Staff", value: "STAFF" },
];

function toLocalInput(value: string | null | undefined) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toIso(value: string) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export default function AnnouncementForm({ announcement }: { announcement?: Announcement }) {
  const router = useRouter();
  const isEdit = !!announcement;
  const [submitting, setSubmitting] = useState(false);

  const [title, setTitle] = useState(announcement?.title ?? "");
  const [content, setContent] = useState(announcement?.content ?? "");
  const [audience, setAudience] = useState<AnnouncementAudience>(announcement?.audience ?? "ALL");
  const [isPublished, setIsPublished] = useState(announcement?.is_published ?? false);
  const [publishAt, setPublishAt] = useState(toLocalInput(announcement?.publish_at));
  const [expiresAt, setExpiresAt] = useState(toLocalInput(announcement?.expires_at));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required");
      return;
    }
    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        content: content.trim(),
        audience,
        is_published: isPublished,
        publish_at: toIso(publishAt),
        expires_at: toIso(expiresAt),
      };
      if (isEdit) {
        await announcementsApi.update(announcement.id, payload);
        toast.success("Announcement updated");
        router.push(`/announcements/${announcement.id}`);
        router.refresh();
      } else {
        const res = await announcementsApi.create(payload);
        toast.success("Announcement created");
        router.push(`/announcements/${res.data.id}`);
      }
    } catch (err) {
      toast.error(apiError(err, isEdit ? "Failed to update announcement" : "Failed to create announcement"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Announcement</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <Input
            label="Title"
            placeholder="Mid-term break begins Friday"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Textarea
            label="Content"
            rows={7}
            placeholder="Write the announcement…"
            value={content}
            onChange={(e) => setContent(e.target.value)}
          />
          <Select
            label="Audience"
            options={AUDIENCE_OPTIONS}
            value={audience}
            onChange={(e) => setAudience(e.target.value as AnnouncementAudience)}
          />
        </div>
      </motion.section>

      <motion.section
        className="bg-white rounded-xl border border-[#E5E7EB]"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, delay: 0.05 }}
      >
        <div className="px-5 py-3.5 border-b border-[#F3F4F6]">
          <p className="text-[12px] font-semibold text-[#6B7280] uppercase tracking-wide">Scheduling</p>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Publish at"
              type="datetime-local"
              value={publishAt}
              onChange={(e) => setPublishAt(e.target.value)}
            />
            <Input
              label="Expires at"
              type="datetime-local"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="w-4 h-4 rounded border-[#E5E7EB] accent-[#111827]"
            />
            <span className="text-[13px] text-[#374151]">Published</span>
          </label>
        </div>
      </motion.section>

      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={() => router.push(isEdit ? `/announcements/${announcement.id}` : "/announcements")}
        >
          Cancel
        </Button>
        <Button type="submit" loading={submitting}>
          {isEdit ? "Save changes" : "Create announcement"}
        </Button>
      </div>
    </form>
  );
}
