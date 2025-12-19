import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';

export default function PrescriptionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prescription, setPrescription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function fetchPrescription() {
      try {
        const token = localStorage.getItem('jwt');
        const response = await fetch(`${process.env.REACT_APP_BACKEND_API_BASE}/api/prescriptions/${id}`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        setPrescription(data);
      } catch (err) {
        console.error('Failed to fetch prescription:', err);
        setError('Failed to load prescription.');
      } finally {
        setLoading(false);
      }
    }

    fetchPrescription();
  }, [id]);

  if (loading) return <p>Loading prescription...</p>;
  if (error) return <p>{error}</p>;
  if (!prescription) return <p>No prescription found.</p>;

  return (
    <div>
      <h2>Prescription Detail</h2>
      <p><strong>ID:</strong> {prescription.id}</p>
      <p><strong>Drug Name:</strong> {prescription.drug_name}</p>
      <p><strong>Patient ID:</strong> {prescription.patient_id}</p>
      <p><strong>Prepared By:</strong> {prescription.prepared_by}</p>
      <p><strong>Prepared At:</strong> {new Date(prescription.prepared_at).toLocaleString()}</p>
      <p><strong>Status:</strong> {prescription.status || 'Unknown'}</p>

      <ButtonLink to="/prescriptions">Back to List</ButtonLink>
    </div>
  );
}
