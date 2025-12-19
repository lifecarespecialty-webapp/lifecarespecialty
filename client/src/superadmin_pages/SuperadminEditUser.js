import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Select from 'react-select';

export default function SuperadminEditUser() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const userId = searchParams.get('id');
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: '',
    first_name: '',
    last_name: '',
    practice_id: '',
    primary_admin: false
  });
  const [practices, setPractices] = useState([]);
  const [selectedPractice, setSelectedPractice] = useState(null);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/users/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setFormData({
            email: data.email || '',
            role: data.role?.toLowerCase() || '',
            first_name: data.first_name || '',
            last_name: data.last_name || '',
            practice_id: data.practice_id || '',
            primary_admin: !!data.primary_admin,
            password: ''
          });
        } else {
          setMessage('Failed to load user');
        }
      } catch (err) {
        setMessage(`Network error: ${err.message}`);
      }
    };

    if (userId) fetchUser();
  }, [userId, token]);

  useEffect(() => {
    const fetchPractices = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/practices`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setPractices(data);

        // Set selected practice if one is already assigned
        if (formData.practice_id && data.length > 0) {
          const found = data.find(p => p.id === formData.practice_id);
          if (found) {
            setSelectedPractice({
              value: found.id,
              label: `${found.practice_name} (${found.address})`
            });
          }
        }
      } catch (err) {
        console.error('Error fetching practices:', err);
      }
    };

    fetchPractices();
  }, [token, formData.practice_id]);

  const practiceOptions = practices.map(p => ({
    value: p.id,
    label: `${p.practice_name} (${p.address})`
  }));

  const handlePracticeSelect = (selectedOption) => {
    setSelectedPractice(selectedOption);
    setFormData(prev => ({
      ...prev,
      practice_id: selectedOption ? selectedOption.value : '',
      primary_admin: false // Deselect primary admin when practice changes
    }));
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/superadmin/users/${userId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setMessage('✅ User updated');
        setTimeout(() => navigate('/superadmin/users'), 1000);
      } else {
        const data = await res.json();
        setMessage(`${data.error || 'Update failed'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Edit User (Superadmin)</h2>
      <form onSubmit={handleSubmit}>
        <input 
          name="email" 
          value={formData.email} 
          onChange={handleChange} 
          placeholder="Email" 
        /><br />
        <input 
          name="first_name" 
          value={formData.first_name} 
          onChange={handleChange} 
          placeholder="First Name" 
        /><br />
        <input 
          name="last_name" 
          value={formData.last_name} 
          onChange={handleChange} 
          placeholder="Last Name" 
        /><br />

        <Select
          options={practiceOptions}
          value={selectedPractice}
          onChange={handlePracticeSelect}
          placeholder="Select Practice..."
          isClearable
          isSearchable
          filterOption={(option, inputValue) =>
            option.label.toLowerCase().includes(inputValue.toLowerCase())
          }
        /><br />

        <select 
          name="role" 
          onChange={handleChange} 
          value={formData.role}
        >
          <option value="administrator">Administrator</option>
          <option value="doctor">Doctor</option>
          <option value="nurse">Nurse</option>
          <option value="superadmin">Superadmin</option>
        </select><br />

        <label>
          <input 
            type="checkbox" 
            name="primary_admin"
            checked={formData.primary_admin}
            onChange={handleChange}
          /> Primary Admin
        </label><br />

        <input 
          name="password" 
          type="password" 
          placeholder="New Password (leave blank if unchanged)" 
          onChange={handleChange} 
        /><br />

        <button type="submit" className="button-link">Update User</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
