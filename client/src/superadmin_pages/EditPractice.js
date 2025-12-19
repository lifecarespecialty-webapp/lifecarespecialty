import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Select from 'react-select';

export default function EditPractice() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const practiceId = searchParams.get('id');
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [formData, setFormData] = useState({
    practice_name: '',
    address: '',
    phone_number: '',
    preferred_pharmacy: ''
  });

  const [pharmacies, setPharmacies] = useState([]);
  const [selectedPharmacy, setSelectedPharmacy] = useState(null);
  const [message, setMessage] = useState(null);

  // Fetch pharmacies on load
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

  // Fetch practice details
  useEffect(() => {
    const fetchPractice = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/practices/${practiceId}`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setFormData(data);

          // If practice already has preferred pharmacy, set selected option
          if (data.preferred_pharmacy) {
            setSelectedPharmacy({
              value: data.preferred_pharmacy,
              label: `Loading...` // will be replaced when pharmacies load
            });
          }
        } else {
          setMessage('Failed to load practice');
        }
      } catch (err) {
        setMessage(`Network error: ${err.message}`);
      }
    };
    fetchPractice();
  }, [practiceId, token]);

  // Once pharmacies load, sync the selectedPharmacy label properly
  useEffect(() => {
    if (!formData.preferred_pharmacy) return;

    const match = pharmacies.find(p => p.id === formData.preferred_pharmacy);
    if (match) {
      setSelectedPharmacy({
        value: match.id,
        label: `${match.name} - ${match.address} (${match.phone_number})`
      });
    }
  }, [pharmacies, formData.preferred_pharmacy]);

  const pharmacyOptions = pharmacies.map(p => ({
    value: p.id,
    label: `${p.name} - ${p.address} (${p.phone_number})`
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
      const res = await fetch(`${API}/api/superadmin/practices/${practiceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setMessage('Practice updated');
        setTimeout(() => navigate('/superadmin/practices'), 1000);
      } else {
        const data = await res.json();
        setMessage(data.error || 'Update failed');
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Edit Practice</h2>
      <form onSubmit={handleSubmit}>
        <input 
          name="practice_name" 
          value={formData.practice_name} 
          onChange={handleChange} 
          placeholder="Practice Name" 
          required 
        /><br />

        <input 
          name="address" 
          value={formData.address} 
          onChange={handleChange} 
          placeholder="Address" 
        /><br />

        <input 
          name="phone_number" 
          value={formData.phone_number} 
          onChange={handleChange} 
          placeholder="Phone" 
        /><br />

        <Select
          options={pharmacyOptions}
          value={selectedPharmacy}
          onChange={handlePharmacySelect}
          placeholder="Select Preferred Pharmacy..."
          isClearable
        /><br />

        <button type="submit" className="button-link">Update Practice</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
