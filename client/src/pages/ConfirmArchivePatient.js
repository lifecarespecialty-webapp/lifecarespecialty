import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

export default function ConfirmArchivePatient() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const [patient, setPatient] = useState(null);
  const [message, setMessage] = useState(null);

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const res = await fetch(`${API}/api/patients/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        if (res.ok) {
          setPatient(data);
        } else {
          setMessage(data.error || 'Failed to load patient');
        }
      } catch (err) {
        setMessage(`Network error: ${err.message}`);
      }
    };

    fetchPatient();
  }, [id, token]);

  const handleArchive = async () => {
    try {
      const res = await fetch(`${API}/api/patients/${id}/archive`, {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`
        },
        credentials: 'include'
      });

      if (res.ok) {
        navigate('/patients', { state: { message: 'Patient archived' } });
      } else {
        const data = await res.json();
        setMessage(data.error || 'Failed to archive patient');
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h3>Confirm Archive Patient</h3>
      {message && <p>{message}</p>}

      {patient ? (
        <>
          <p>Are you sure you want to archive <strong>{patient.name}</strong>?</p>
          <button 
            onClick={handleArchive}
            className="button-link"
            style={{ backgroundColor: 'red', color: 'white', marginRight: '10px' }}
          >
            Yes, Archive
          </button>
          <button 
            onClick={() => navigate('/patients')}
            className="button-link"
          >
            Cancel
          </button>
        </>
      ) : (
        !message && <p>Loading patient details...</p>
      )}
    </div>
  );
}
