import { useState } from 'react';

export default function ChangePassword() {
  const [formData, setFormData] = useState({
    current_password: '',
    new_password: '',
    confirm_new_password: ''
  });

  const [message, setMessage] = useState(null);

  const handleChange = (e) => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.new_password !== formData.confirm_new_password) {
      setMessage('New passwords do not match');
      return;
    }

    const token = localStorage.getItem('jwt');

    const API = process.env.REACT_APP_BACKEND_API_BASE;

    try {
      const res = await fetch(`${API}/api/change-password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify({
          current_password: formData.current_password,
          new_password: formData.new_password
        })
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('Password changed successfully');
        setFormData({ current_password: '', new_password: '', confirm_new_password: '' });
      } else {
        setMessage(`${data.error || 'Password change failed'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Change Password</h2>
      <form onSubmit={handleSubmit}>
        <input 
          name="current_password" 
          type="password" 
          placeholder="Current Password" 
          value={formData.current_password} 
          onChange={handleChange}
          required
        /><br />
        <input 
          name="new_password" 
          type="password" 
          placeholder="New Password" 
          value={formData.new_password} 
          onChange={handleChange}
          required
        /><br />
        <input 
          name="confirm_new_password" 
          type="password" 
          placeholder="Confirm New Password" 
          value={formData.confirm_new_password} 
          onChange={handleChange}
          required
        /><br />
        <button type="submit" className="button-link">Change Password</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
