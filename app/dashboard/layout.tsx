import { CustomerNavigation } from "@/components/customer-navigation";

export default function CustomerDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <CustomerNavigation />
      {children}
    </>
  );
}
