import { useNavigate, useParams } from 'react-router-dom';

export default function ConfirmArchivePrescription() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const handleArchive = async () => {
    try {
      await fetch(`${API}/api/prescriptions/${id}/archive`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      });
      navigate('/prescriptions');
    } catch (err) {
      alert('Failed to archive prescription');
    }
  };

  return (
    <div>
      <h3>Archive Prescription</h3>
      <p>Are you sure you want to archive this prescription?</p>
      <button onClick={handleArchive} className="button-link">Yes, Archive</button>
      <button onClick={() => navigate('/prescriptions')} className="button-link">Cancel</button>
    </div>
  );
}
