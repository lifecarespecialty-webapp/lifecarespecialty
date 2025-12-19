import { Outlet } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';

export default function SuperadminDashboard() {
  return (
    <div>
      <h1>Superadmin Dashboard</h1>
      <nav>
        <ButtonLink to="create-practice">Create Practice</ButtonLink>
        <ButtonLink to="practices">View Practices</ButtonLink>
        <ButtonLink to="create-admin">Create Admin</ButtonLink>
        <ButtonLink to="users">View All Users</ButtonLink>
        <ButtonLink to="archived-users">View Archived Users</ButtonLink>
        <ButtonLink to="audit-logs">View Audit Logs</ButtonLink> {/* 🔥 NEW */}
      </nav>
      <hr />
      <Outlet />
    </div>
  );
}
