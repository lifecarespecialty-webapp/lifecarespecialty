import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

export default function CreatePatient() {
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    birthdate: '',
    preferred_pharmacy: '',
    preferred_doctor: ''
  });

  const [doctors, setDoctors] = useState([]);
  const [message, setMessage] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await fetch(`${API}/api/users/doctors-in-practice`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });

        const data = await res.json();
        setDoctors(data);
      } catch (err) {
        console.error('Error fetching doctors:', err);
      }
    };

    fetchDoctors();
  }, [token]);

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch(`${API}/api/patients`, {
        method: 'POST',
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
        setMessage('Patient created');
        setTimeout(() => navigate('/patients'), 1000);
      } else {
        setMessage(data.error || 'Error creating patient');
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Create Patient</h2>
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
          value={formData.preferred_doctor}
          onChange={handleChange}
        >
          <option value="">Select Preferred Doctor</option>
          {doctors.map(doc => (
            <option key={doc.id} value={doc.id}>
              {doc.first_name} {doc.last_name}
            </option>
          ))}
        </select>
        <br />

        <button type="submit" className="button-link">Create Patient</button>
      </form>

      {message && <p>{message}</p>}
    </div>
  );
}
