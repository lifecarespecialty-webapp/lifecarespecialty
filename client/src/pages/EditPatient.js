import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';

export default function EditPatient() {
  const { id } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [formData, setFormData] = useState({
    name: '',
    address: '',
    birthdate: '',
    preferred_pharmacy: '',
    preferred_doctor: ''
  });

  const [doctors, setDoctors] = useState([]);
  const [message, setMessage] = useState(null);

  // Fetch patient details
  useEffect(() => {
    const fetchPatient = async () => {
      try {
        const res = await fetch(`${API}/api/patients/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        if (res.ok) {
          setFormData({
            name: data.name || '',
            address: data.address || '',
            birthdate: data.birthdate ? data.birthdate.split('T')[0] : '',
            preferred_pharmacy: data.preferred_pharmacy || '',
            preferred_doctor: data.preferred_doctor || ''
          });
        } else {
          setMessage(data.error || 'Failed to load patient data');
        }
      } catch (err) {
        setMessage(`Network error: ${err.message}`);
      }
    };

    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API}/api/users?role=doctor`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setDoctors(data);
      } catch (err) {
        console.error('Error fetching doctors:', err);
      }
    };

    fetchPatient();
    fetchDoctors();
  }, [id, token]);

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch(`${API}/api/patients/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify({
          ...formData,
          preferred_doctor: formData.preferred_doctor === '' ? null : parseInt(formData.preferred_doctor)
        })
      });

      const data = await res.json();
      if (res.ok) {
        setMessage('Patient updated');
        setTimeout(() => navigate('/patients'), 1000);
      } else {
        setMessage(data.error || 'Error updating patient');
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h3>Edit Patient</h3>
      <form onSubmit={handleSubmit}>
        <input
          name="name"
          placeholder="Full Name"
          value={formData.name}
          onChange={handleChange}
          required
        /><br />

        <input
          name="address"
          placeholder="Address"
          value={formData.address}
          onChange={handleChange}
        /><br />

        <input
          type="date"
          name="birthdate"
          value={formData.birthdate}
          onChange={handleChange}
          required
        /><br />

        <input
          name="preferred_pharmacy"
          placeholder="Preferred Pharmacy"
          value={formData.preferred_pharmacy}
          onChange={handleChange}
        /><br />

        <select
          name="preferred_doctor"
          value={formData.preferred_doctor || ''}
          onChange={handleChange}
        >
          <option value="">Select Preferred Doctor</option>
          {doctors.map(doc => (
            <option key={doc.id} value={doc.id}>
              {doc.first_name} {doc.last_name}
            </option>
          ))}
        </select><br />

        <button type="submit" className="button-link">Save Changes</button>
        <ButtonLink 
          to={`/patients/${id}/confirm-archive`}
          style={{ backgroundColor: 'red', color: 'white', marginLeft: '10px' }}
        >
          Archive Patient
        </ButtonLink>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
