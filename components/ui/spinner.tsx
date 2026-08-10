export default function Spinner({ className = "py-16" }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center ${className}`}>
      <div className="w-5 h-5 border-2 border-[#111827] border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
