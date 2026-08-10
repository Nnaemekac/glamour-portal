"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { ImagePlus, X } from "lucide-react";
import toast from "react-hot-toast";

const MAX_BYTES = 5 * 1024 * 1024;

interface ImageUploadProps {
  label?: string;
  hint?: string;
  currentUrl?: string | null;
  file: File | null;
  onChange: (file: File | null) => void;
}

export default function ImageUpload({
  label = "Profile photo",
  hint = "JPG or PNG, up to 5MB",
  currentUrl,
  file,
  onChange,
}: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function pick(selected: File | undefined) {
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      toast.error("Only image files are allowed");
      return;
    }
    if (selected.size > MAX_BYTES) {
      toast.error("Image must be 5MB or smaller");
      return;
    }
    onChange(selected);
  }

  const shown = preview ?? currentUrl ?? null;

  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[13px] font-medium text-[#374151]">{label}</label>
      <div className="flex items-center gap-3">
        <div className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-center">
          {shown ? (
            <Image src={shown} alt="Preview" width={64} height={64} className="w-full h-full object-cover" unoptimized />
          ) : (
            <ImagePlus size={18} className="text-[#D1D5DB]" />
          )}
        </div>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-[12px] font-medium text-[#374151] hover:bg-[#F9FAFB] transition-colors"
            >
              {shown ? "Change photo" : "Upload photo"}
            </button>
            {file && (
              <button
                type="button"
                onClick={() => {
                  onChange(null);
                  if (inputRef.current) inputRef.current.value = "";
                }}
                className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-red-500 hover:bg-[#FEF2F2] transition-colors"
                title="Remove selected photo"
              >
                <X size={13} />
              </button>
            )}
          </div>
          <span className="text-[11px] text-[#9CA3AF]">{hint}</span>
        </div>
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => pick(e.target.files?.[0])}
      />
    </div>
  );
}
