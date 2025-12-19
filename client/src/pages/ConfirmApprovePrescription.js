import { useNavigate, useParams } from 'react-router-dom';

export default function ConfirmApprovePrescription() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const handleApprove = async () => {
    try {
      await fetch(`${API}/api/prescriptions/${id}/approve`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      });
      navigate('/prescriptions');
    } catch (err) {
      alert('Failed to approve prescription');
    }
  };

  return (
    <div>
      <h3>Approve Prescription</h3>
      <p>Are you sure you want to approve this prescription?</p>
      <button onClick={handleApprove} className="button-link">Yes, Approve</button>
      <button onClick={() => navigate('/prescriptions')} className="button-link">Cancel</button>
    </div>
  );
}
