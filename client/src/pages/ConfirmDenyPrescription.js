import { useNavigate, useParams } from 'react-router-dom';

export default function ConfirmDenyPrescription() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const handleDeny = async () => {
    try {
      await fetch(`${API}/api/prescriptions/${id}/deny`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      });
      navigate('/prescriptions');
    } catch (err) {
      alert('Failed to deny prescription');
    }
  };

  return (
    <div>
      <h3>Deny Prescription</h3>
      <p>Are you sure you want to deny this prescription?</p>
      <button onClick={handleDeny} className="button-link">Yes, Deny</button>
      <button onClick={() => navigate('/prescriptions')} className="button-link">Cancel</button>
    </div>
  );
}
