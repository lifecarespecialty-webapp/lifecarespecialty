import { useState, useEffect } from 'react';
import ButtonLink from '../components/ButtonLink';

export default function EditProfile() {
  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    dark_mode: false
  });

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [message, setMessage] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('jwt');

    const fetchProfile = async () => {
      const res = await fetch(`${API}/api/profile`, {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setFormData({
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          email: data.email || '',
          dark_mode: data.dark_mode || false
        });

        // also apply immediately on load
        applyDarkModeInline(data.dark_mode);
      } else {
        setMessage('Failed to load profile');
      }
    };

    fetchProfile();
  }, []);

  const handleChange = (e) => {
    const { name, type, checked, value } = e.target;
    const val = type === 'checkbox' ? checked : value;
    setFormData(prev => ({ ...prev, [name]: val }));

    if (name === 'dark_mode') {
      applyDarkModeInline(checked);
    }
  };

  const applyDarkModeInline = (enabled) => {
    if (enabled) {
      document.body.style.backgroundColor = '#121212';
      document.body.style.color = '#e0e0e0';
    } else {
      document.body.style.backgroundColor = 'white';
      document.body.style.color = 'black';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('jwt');

    try {
      const res = await fetch(`${API}/api/update-profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('Profile updated successfully');
      } else {
        setMessage(`${data.error || 'Profile update failed'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Edit My Profile</h2>
      <form onSubmit={handleSubmit}>
        <input 
          name="first_name" 
          placeholder="First Name" 
          value={formData.first_name}
          onChange={handleChange}
          required
        /><br />
        <input 
          name="last_name" 
          placeholder="Last Name" 
          value={formData.last_name}
          onChange={handleChange}
          required
        /><br />
        <input 
          name="email" 
          placeholder="Email" 
          value={formData.email}
          onChange={handleChange}
        /><br />

        <label>
          <input 
            type="checkbox"
            name="dark_mode"
            checked={formData.dark_mode}
            onChange={handleChange}
          />
          Enable Dark Mode
        </label><br />

        <button type="submit" className="button-link">Update Profile</button>
        <ButtonLink to="/change-password">Change Password</ButtonLink>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
