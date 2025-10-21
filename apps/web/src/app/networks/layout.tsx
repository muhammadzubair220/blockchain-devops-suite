import { DashboardLayout } from '@/components/layout/DashboardLayout';

export default function NetworksLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <DashboardLayout>{children}</DashboardLayout>;
}