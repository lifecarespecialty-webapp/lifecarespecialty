import { useNavigate, useParams } from 'react-router-dom';
import { useEffect, useState } from 'react';

export default function ConfirmRePrescribe() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPrescription = async () => {
      try {
        const res = await fetch(`${API}/api/prescriptions/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });

        if (res.ok) {
          const data = await res.json();
          setPrescription(data);
        } else {
          const text = await res.text();
          console.error('Load prescription failed:', text);
          alert('Failed to load prescription');
          navigate('/prescriptions/history');
        }
      } catch (err) {
        alert(`Network error: ${err.message}`);
        navigate('/prescriptions/history');
      } finally {
        setLoading(false);
      }
    };

    fetchPrescription();
  }, [id, token, navigate]);

  const handleRePrescribe = async () => {
    try {
      const res = await fetch(`${API}/api/prescriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify({
          drug_name: prescription.drug_name,
          patient_id: prescription.patient_id
        })
      });

      if (res.ok) {
        navigate('/prescriptions');
      } else {
        const text = await res.text();
        console.error('Create prescription failed:', text);
        alert('Failed to create prescription.');
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div>
      <h3>Re-Prescribe</h3>
      <p>
        Are you sure you want to create a new prescription for <strong>{prescription.drug_name}</strong>
        for this patient?
      </p>
      <button onClick={handleRePrescribe} className="button-link">Yes, Re-Prescribe</button>
      <button onClick={() => navigate('/prescriptions/history')} className="button-link">Cancel</button>
    </div>
  );
}
