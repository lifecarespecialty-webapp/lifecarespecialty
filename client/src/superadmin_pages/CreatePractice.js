import { useState, useEffect } from 'react';
import Select from 'react-select';

export default function CreatePractice() {
  const [formData, setFormData] = useState({
    practice_name: '',
    address: '',
    phone_number: '',
    preferred_pharmacy: ''
  });

  const [pharmacies, setPharmacies] = useState([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);
  const [message, setMessage] = useState(null);
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchPharmacies = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/pharmacies`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setPharmacies(data);
      } catch (err) {
        console.error('Error fetching pharmacies:', err);
      }
    };
    fetchPharmacies();
  }, [token]);

  const pharmacyOptions = pharmacies.map(p => ({
    value: p.id,
    label: `${p.pharmacy_name} - ${p.address} (${p.phone_number})`
  }));

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePharmacySelect = (selectedOption) => {
    setSelectedPharmacy(selectedOption);
    setFormData(prev => ({
      ...prev,
      preferred_pharmacy: selectedOption ? selectedOption.value : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const payload = {
      ...formData,
      preferred_pharmacy: formData.preferred_pharmacy === '' ? null : parseInt(formData.preferred_pharmacy)
    };

    try {
      const res = await fetch(`${API}/api/superadmin/create-practice`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(`Practice created (ID: ${data.practiceId})`);
      } else {
        setMessage(`${data.error || 'Error creating practice'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Create New Practice</h2>
      <form onSubmit={handleSubmit}>
        <input 
          name="practice_name" 
          placeholder="Practice Name" 
          onChange={handleChange} 
          required 
        /><br />

        <input 
          name="address" 
          placeholder="Address" 
          onChange={handleChange} 
        /><br />

        <input 
          name="phone_number" 
          placeholder="Phone Number" 
          onChange={handleChange} 
        /><br />

        <Select
          options={pharmacyOptions}
          value={selectedPharmacy}
          onChange={handlePharmacySelect}
          placeholder="Select Preferred Pharmacy..."
          isClearable
        /><br />

        <button type="submit" className="button-link">Create Practice</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
