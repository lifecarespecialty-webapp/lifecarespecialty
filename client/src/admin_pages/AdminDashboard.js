import { Outlet } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';
import { jwtDecode } from 'jwt-decode';

function AdminDashboard() {
  const token = localStorage.getItem('jwt');
  let greeting = '';

  if (token) {
    try {
      const decoded = jwtDecode(token);

      const firstName = decoded.first_name || '';
      const lastName = decoded.last_name || '';
      const role = decoded.role ? decoded.role.toLowerCase() : '';
      const username = decoded.username || '';

      if (role === 'doctor' && lastName) {
        greeting = `Hello Dr. ${lastName}`;
      } else if (firstName && lastName) {
        greeting = `Welcome, ${firstName} ${lastName}`;
      } else if (firstName) {
        greeting = `Welcome, ${firstName}`;
      } else {
        greeting = `Welcome, ${username}`;
      }
    } catch (err) {
      console.error('Failed to decode JWT:', err);
    }
  }

  return (
    <div>
      <h1>Admin Dashboard</h1>
      {greeting && <p>{greeting}</p>}
      <nav>
        <ButtonLink to="users">User List</ButtonLink>
        <ButtonLink to="create">Create User</ButtonLink>
        <ButtonLink to="archived">Archived Users</ButtonLink>
      </nav>
      <hr />
      <Outlet />
    </div>
  );
}

export default AdminDashboard;
