import { DashboardLayout } from '../features/dashboard/components/DashboardLayout';

export default function PassengerDashboard() {
  return (
    <DashboardLayout
      title="Passenger Dashboard"
      placeholderTitle="Upcoming trips"
      placeholderText="Your upcoming trips will appear here. Trip management arrives in a later milestone."
      linkTo="/passenger/trips"
      linkLabel="My Trips"
    />
  );
}
