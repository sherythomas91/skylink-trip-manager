import { DashboardLayout } from '../features/dashboard/components/DashboardLayout';

export default function OperationsDashboard() {
  return (
    <DashboardLayout
      title="Operations Dashboard"
      placeholderTitle="Flight operations"
      placeholderText="Flight operations overview will appear here. It will be delivered in a later milestone."
      linkTo="/ops/flights"
      linkLabel="Flight Operations"
    />
  );
}
