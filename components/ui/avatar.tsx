import Image from "next/image";
import clsx from "clsx";
import { initials as toInitials } from "@/lib/format";

const sizes = {
  sm: { box: "w-7 h-7", text: "text-[10px]", px: 28 },
  md: { box: "w-9 h-9", text: "text-[12px]", px: 36 },
  lg: { box: "w-14 h-14", text: "text-[16px]", px: 56 },
  xl: { box: "w-20 h-20", text: "text-[22px]", px: 80 },
};

interface AvatarProps {
  src?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  size?: keyof typeof sizes;
  className?: string;
}

export default function Avatar({ src, firstName, lastName, size = "md", className }: AvatarProps) {
  const s = sizes[size];
  return (
    <div
      className={clsx(
        s.box,
        "relative shrink-0 rounded-full overflow-hidden bg-[#1B3A8E]/[0.08] border border-[#E5E7EB] flex items-center justify-center",
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={[firstName, lastName].filter(Boolean).join(" ") || "Profile photo"}
          width={s.px}
          height={s.px}
          className="w-full h-full object-cover"
          unoptimized
        />
      ) : (
        <span className={clsx(s.text, "font-semibold text-[#1B3A8E]")}>
          {toInitials(firstName, lastName)}
        </span>
      )}
    </div>
  );
}
