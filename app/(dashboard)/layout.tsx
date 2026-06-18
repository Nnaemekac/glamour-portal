import Sidebar from "@/components/layout/sidebar";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen overflow-x-hidden">
      <Sidebar />
      <div className="flex-1 min-w-0 ml-56 min-h-screen flex flex-col bg-[#F7F7F7]">
        {children}
      </div>
    </div>
  );
}
