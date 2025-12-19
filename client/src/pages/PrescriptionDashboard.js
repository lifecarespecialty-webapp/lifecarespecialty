import { Outlet, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

export default function PrescriptionDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');
  let role = '';

  try {
    if (token) {
      const decoded = jwtDecode(token);
      role = decoded.role;
    }
  } catch (err) {
    console.warn('Failed to decode JWT:', err.message);
  }

  return (
    <div>
      <h2>Prescription Management</h2>

      <div style={{ marginBottom: '1rem' }}>
        {(role === 'doctor' || role === 'nurse') && (
          <button className="button-link" onClick={() => navigate('/prescriptions/create')}>
            Create Prescription
          </button>
        )}
        <button className="button-link" onClick={() => navigate('/prescriptions')}>
          View All Prescriptions
        </button>
        <button className="button-link" onClick={() => navigate('/prescriptions/history')}>
          View Prescription History
        </button>
      </div>

      <Outlet />
    </div>
  );
}
