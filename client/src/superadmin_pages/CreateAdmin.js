import { useState, useEffect } from 'react';
import Select from 'react-select';

export default function CreateAdmin() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    practice_id: ''
  });

  const [practices, setPractices] = useState([]);
  const [selectedPractice, setSelectedPractice] = useState(null);
  const [message, setMessage] = useState(null);

  const token = localStorage.getItem('jwt');
  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchPractices = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/practices`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setPractices(data);
      } catch (err) {
        console.error('Error fetching practices:', err);
      }
    };
    fetchPractices();
  }, [token]);

  const practiceOptions = practices.map(p => ({
    value: p.id,
    label: `${p.practice_name} (${p.address})`
  }));

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handlePracticeSelect = (selectedOption) => {
    setSelectedPractice(selectedOption);
    setFormData(prev => ({
      ...prev,
      practice_id: selectedOption ? selectedOption.value : ''
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const res = await fetch(`${API}/api/superadmin/create-admin`, {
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
        setMessage('Admin created');
      } else {
        setMessage(`${data.error || 'Error creating admin'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Create Administrator</h2>
      <form onSubmit={handleSubmit}>
        <input name="username" placeholder="Username" onChange={handleChange} required /><br />
        <input name="email" placeholder="Email" onChange={handleChange} /><br />
        <input name="password" type="password" placeholder="Password" onChange={handleChange} required /><br />

        <Select
          options={practiceOptions}
          value={selectedPractice}
          onChange={handlePracticeSelect}
          placeholder="Select Practice..."
          isClearable
        /><br />

        <button className='button-link' type="submit">Create Admin</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
