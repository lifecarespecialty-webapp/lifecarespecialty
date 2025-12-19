import { Outlet, useNavigate } from 'react-router-dom';
// import './PatientDashboard.css'; // Optional for styling

export default function PatientDashboard() {
  const navigate = useNavigate();

  return (
    <div>
      <h2>Patient Management</h2>

      <div style={{ marginBottom: '1rem' }}>
        <button className="button-link" onClick={() => navigate('/patients/create')}>Create Patient</button>
        <button className="button-link" onClick={() => navigate('/patients')}>View All Patients</button>
        <button className="button-link" onClick={() => navigate('/patients/archived')}>View Archived Patients</button>
      </div>

      <Outlet />
    </div>
  );
}
