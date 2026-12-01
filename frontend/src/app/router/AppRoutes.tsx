import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingScreen } from '../../components/common/LoadingScreen';
import { AppShell } from '../../components/layout/AppShell';
import { RequireRole } from '../../features/auth/components/RequireRole';
import { useAuth } from '../../features/auth/hooks/useAuth';
import FlightOperationsPage from '../../pages/FlightOperationsPage';
import LoginPage from '../../pages/LoginPage';
import MyTripsPage from '../../pages/MyTripsPage';
import NotFoundPage from '../../pages/NotFoundPage';
import OperationsDashboard from '../../pages/OperationsDashboard';
import PassengerDashboard from '../../pages/PassengerDashboard';
import UnauthorizedPage from '../../pages/UnauthorizedPage';

/** "/" sends each authenticated user to their role's home; others go through the guard to /login. */
function RootRedirect() {
  const { status, homePath } = useAuth();
  if (status === 'INITIALIZING') return <LoadingScreen label="Checking your session…" />;
  return <Navigate to={status === 'AUTHENTICATED' ? homePath : '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<RootRedirect />} />

      <Route element={<RequireRole />}>
        <Route element={<AppShell />}>
          <Route path="/unauthorized" element={<UnauthorizedPage />} />
          <Route element={<RequireRole role="passenger" />}>
            <Route path="/passenger" element={<PassengerDashboard />} />
            <Route path="/passenger/trips" element={<MyTripsPage />} />
          </Route>
          <Route element={<RequireRole role="ops-agent" />}>
            <Route path="/ops" element={<OperationsDashboard />} />
            <Route path="/ops/flights" element={<FlightOperationsPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
