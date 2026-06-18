import { LucideIcon } from "lucide-react";
import Button from "./button";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export default function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-10 h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] flex items-center justify-center mb-3">
        <Icon size={18} className="text-[#9CA3AF]" />
      </div>
      <p className="text-[14px] font-medium text-[#374151]">{title}</p>
      {description && (
        <p className="text-[12px] text-[#9CA3AF] mt-1 max-w-xs">{description}</p>
      )}
      {action && (
        <div className="mt-4">
          <Button size="sm" onClick={action.onClick}>{action.label}</Button>
        </div>
      )}
    </div>
  );
}
