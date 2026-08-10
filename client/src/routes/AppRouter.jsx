import { Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from '../auth/ProtectedRoute';
import { AdminRoute } from '../auth/AdminRoute';
import { AppLayout } from '../layouts/AppLayout';
import { AuthLayout } from '../layouts/AuthLayout';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import { ProfilePage } from '../pages/ProfilePage';
import { ParkingListPage } from '../pages/ParkingListPage';
import { ParkingOnboardingPage } from '../pages/ParkingOnboardingPage';
import { AdminParkingQueuePage } from '../pages/AdminParkingQueuePage';
import { AdminParkingDetailPage } from '../pages/AdminParkingDetailPage';
import { HomeRedirect } from './HomeRedirect';

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<LoginPage />} />
      </Route>

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/parking" element={<ParkingListPage />} />
        <Route
          path="/parking/:id/onboarding"
          element={<ParkingOnboardingPage />}
        />
        <Route
          path="/admin/parking"
          element={
            <AdminRoute>
              <AdminParkingQueuePage />
            </AdminRoute>
          }
        />
        <Route
          path="/admin/parking/:id"
          element={
            <AdminRoute>
              <AdminParkingDetailPage />
            </AdminRoute>
          }
        />
      </Route>

      <Route element={<AuthLayout />}>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
