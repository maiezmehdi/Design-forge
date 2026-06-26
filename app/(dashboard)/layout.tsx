import { DsSidebar } from "@/components/ds-sidebar";
import { MobileHeader } from "@/components/mobile-header";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <TooltipProvider delayDuration={200}>
        <div className="flex min-h-svh df-aurora">
          <DsSidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <MobileHeader />
            <main className="flex-1">{children}</main>
          </div>
        </div>
      </TooltipProvider>
    </ToastProvider>
  );
}
