import { lazy, Suspense, type ReactElement } from 'react';
import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { LoadError } from './components/feedback';
import AccessDenied from './components/AccessDenied';
import { useAuth } from './auth';
import Layout from './components/Layout';
import type { Role } from './types';
import Login from './pages/Login';

// Download a page when it is opened, instead of loading charts, QR scanning and reports at login.
const Permissions = lazy(() => import('./pages/admin/Permissions'));
const ChangePasswordRequired = lazy(() => import('./pages/ChangePasswordRequired'));
const AccountProfile = lazy(() => import('./pages/AccountProfile'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const Users = lazy(() => import('./pages/admin/Users'));
const Reports = lazy(() => import('./pages/admin/Reports'));
const Analytics = lazy(() => import('./pages/admin/Analytics'));
const Announcements = lazy(() => import('./pages/admin/Announcements'));
const StaffDashboard = lazy(() => import('./pages/staff/StaffDashboard'));
const Dispense = lazy(() => import('./pages/staff/Dispense'));
const ResidentDashboard = lazy(() => import('./pages/resident/ResidentDashboard'));
const ResidentMedicines = lazy(() => import('./pages/resident/ResidentMedicines'));
const MyNotifications = lazy(() => import('./pages/resident/MyNotifications'));
const Profile = lazy(() => import('./pages/resident/Profile'));
const MyRequests = lazy(() => import('./pages/resident/MyRequests'));
const RequestDetail = lazy(() => import('./pages/resident/RequestDetail'));
const NotificationDetail = lazy(() => import('./pages/resident/NotificationDetail'));
const Medicines = lazy(() => import('./pages/shared/Medicines'));
const Inventory = lazy(() => import('./pages/shared/Inventory'));
const Requests = lazy(() => import('./pages/shared/Requests'));
const DispensingRecords = lazy(() => import('./pages/shared/DispensingRecords'));

/** Pages for some roles only: other roles see Access Denied. */
function Guard({ roles, children }: { roles: Role[]; children: ReactElement }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (!roles.includes(user.role)) return <AccessDenied />;
  return children;
}

/** Pages the administrator can turn off in User Permissions ("a|b" = any of them). */
function Need({ perm, children }: { perm: string; children: ReactElement }) {
  const { can } = useAuth();
  return can(perm) ? children : <AccessDenied feature={perm} />;
}

/** Address that does not exist in the system. */
function NotFound() {
  return (
    <div className="page page-narrow">
      <div className="card status-page">
        <span className="status-page-code">404</span>
        <h1>Page not found</h1>
        <p className="muted">The page you are looking for does not exist or may have been moved. Check the address, or go back to your dashboard.</p>
        <Link className="btn" to="/dashboard">Go to dashboard</Link>
      </div>
    </div>
  );
}

export default function App() {
  const { user, loading, connectionError, retry } = useAuth();
  if (loading) return <div className="app-loading" role="status"><span className="spinner spinner-lg" aria-hidden="true" /> Loading BulanBotikaCare…</div>;
  if (connectionError) {
    return (
      <div className="auth-page">
        <div className="auth-card status-page">
          <LoadError error={connectionError} onRetry={retry} compact />
        </div>
      </div>
    );
  }

  const ALL: Role[] = ['admin', 'staff', 'resident'];
  const OPS: Role[] = ['admin', 'staff'];
  const role = user?.role;

  // Temporary default password (first log-in): nothing else opens until the user changes it.
  if (user?.must_change_password) return <Suspense fallback={<div className="app-loading" role="status">Loading…</div>}><ChangePasswordRequired /></Suspense>;

  return (
    <Suspense fallback={<div className="app-loading" role="status">Loading page…</div>}><Routes>
      <Route path="/" element={<Navigate to={user ? '/dashboard' : '/login'} replace />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" replace /> : <Register />} />
      <Route path="/forgot-password" element={user ? <Navigate to="/dashboard" replace /> : <ForgotPassword />} />

      <Route element={<Guard roles={ALL}><Layout /></Guard>}>
        <Route path="/dashboard" element={
          role === 'admin' ? <AdminDashboard /> : role === 'staff' ? <StaffDashboard /> : <ResidentDashboard />
        } />
        <Route path="/medicines" element={<Need perm="medicines.view">{role === 'resident' ? <ResidentMedicines /> : <Medicines />}</Need>} />
        <Route path="/requests" element={<Need perm="requests.view">{role === 'resident' ? <MyRequests /> : <Requests />}</Need>} />
        <Route path="/requests/:id" element={<Guard roles={['resident']}><Need perm="requests.view"><RequestDetail /></Need></Guard>} />
        <Route path="/notifications/:id" element={<Guard roles={['resident']}><Need perm="notifications.view"><NotificationDetail /></Need></Guard>} />
        <Route path="/dispensing" element={<Need perm={role === 'resident' ? 'history.view' : 'dispensing.records'}><DispensingRecords /></Need>} />
        <Route path="/notifications" element={role === 'admin' ? <Announcements /> : <Guard roles={['resident']}><Need perm="notifications.view"><MyNotifications /></Need></Guard>} />

        <Route path="/profile" element={role === 'resident' ? <Profile /> : <AccountProfile />} />

        <Route path="/inventory" element={<Guard roles={OPS}><Need perm="inventory.view|inventory.manage"><Inventory /></Need></Guard>} />
        <Route path="/dispense" element={<Guard roles={OPS}><Need perm="dispensing.dispense|residents.register"><Dispense /></Need></Guard>} />

        <Route path="/permissions" element={<Guard roles={['admin']}><Permissions /></Guard>} />
        <Route path="/users" element={<Guard roles={['admin']}><Users /></Guard>} />
        <Route path="/reports" element={<Guard roles={['admin']}><Reports /></Guard>} />
        <Route path="/analytics" element={<Guard roles={['admin']}><Analytics /></Guard>} />
        <Route path="/forecasting" element={<Navigate to="/analytics?tab=forecast" replace />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes></Suspense>
  );
}
