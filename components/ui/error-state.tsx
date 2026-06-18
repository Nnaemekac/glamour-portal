import { ServerCrash } from "lucide-react";
import Button from "./button";

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export default function ErrorState({
  message = "Something went wrong. Please try again.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="w-10 h-10 rounded-xl border border-red-100 bg-red-50 flex items-center justify-center mb-3">
        <ServerCrash size={18} className="text-red-400" />
      </div>
      <p className="text-[14px] font-medium text-[#374151]">Failed to load</p>
      <p className="text-[12px] text-[#9CA3AF] mt-1 max-w-xs">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button size="sm" variant="secondary" onClick={onRetry}>Try again</Button>
        </div>
      )}
    </div>
  );
}
