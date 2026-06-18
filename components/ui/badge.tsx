import clsx from "clsx";

type BadgeVariant = "success" | "warning" | "danger" | "info" | "neutral" | "purple";

const variants: Record<BadgeVariant, string> = {
  success: "bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]",
  warning: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
  danger: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
  info: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
  neutral: "bg-[#F9FAFB] text-[#6B7280] border-[#E5E7EB]",
  purple: "bg-[#FAF5FF] text-[#7E22CE] border-[#E9D5FF]",
};

function statusToVariant(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    ACTIVE: "success",
    SUCCESS: "success",
    PAID: "success",
    COMPLETED: "success",
    INACTIVE: "neutral",
    WITHDRAWN: "neutral",
    CANCELLED: "neutral",
    PENDING: "warning",
    PARTIAL: "warning",
    OVERDUE: "danger",
    FAILED: "danger",
    SUSPENDED: "danger",
    REVERSED: "danger",
    GRADUATED: "purple",
    TRANSFERRED: "info",
    DRAFT: "neutral",
    ISSUED: "info",
  };
  return map[status] ?? "neutral";
}

interface BadgeProps {
  status?: string;
  variant?: BadgeVariant;
  children: React.ReactNode;
}

export default function Badge({ status, variant, children }: BadgeProps) {
  const resolved = variant ?? (status ? statusToVariant(status) : "neutral");
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide",
        variants[resolved]
      )}
    >
      {children}
    </span>
  );
}
