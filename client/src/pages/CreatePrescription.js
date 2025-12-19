import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Select from 'react-select';

export default function CreatePrescription() {
  const [formData, setFormData] = useState({
    drug_name: '',
    patient_id: '',
  });

  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [message, setMessage] = useState(null);
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await fetch(`${API}/api/patients`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setPatients(data);
      } catch (err) {
        console.error('Error fetching patients:', err);
      }
    };
    fetchPatients();
  }, [token]);

  const patientOptions = patients.map(p => ({
    value: p.id,
    label: `${p.name} (${p.birthdate ? new Date(p.birthdate).toLocaleDateString() : 'No DOB'}) [${p.id}]`
  }));

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  const handlePatientSelect = (selectedOption) => {
    setSelectedPatient(selectedOption);
    setFormData(prev => ({
      ...prev,
      patient_id: selectedOption ? selectedOption.value : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedPatient) {
      setMessage('Please select a patient.');
      return;
    }

    try {
      const res = await fetch(`${API}/api/prescriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      if (res.ok) {
        setMessage('Prescription created');
        setTimeout(() => navigate('/prescriptions'), 1000);
      } else {
        setMessage(data.error || 'Error creating prescription');
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h3>Create Prescription</h3>
      <form onSubmit={handleSubmit}>
        <input
          name="drug_name"
          placeholder="Drug Name"
          value={formData.drug_name}
          onChange={handleChange}
          required
        /><br />

        <Select
          options={patientOptions}
          value={selectedPatient}
          onChange={handlePatientSelect}
          placeholder="Select Patient..."
          isClearable
        /><br />

        <button type="submit" className="button-link">Create Prescription</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
