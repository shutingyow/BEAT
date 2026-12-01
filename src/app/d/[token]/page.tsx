import DashboardView, { DashboardExpiredView } from "@/components/dashboard/DashboardView";
import { resolveDashboardToken } from "@/lib/dashboard/tokens";

interface ShortDashboardPageProps {
  params: Promise<{ token: string }>;
}

export default async function ShortDashboardPage({ params }: ShortDashboardPageProps) {
  const { token } = await params;
  const payload = await resolveDashboardToken(token);

  if (!payload) {
    return <DashboardExpiredView />;
  }

  return <DashboardView payload={payload} />;
}
