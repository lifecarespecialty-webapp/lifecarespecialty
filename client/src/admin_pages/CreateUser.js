import { useState } from 'react';

export default function CreateUser() {
  const [formData, setFormData] = useState({
    username: '',
    email: '', 
    password: '',
    role: 'nurse',
    first_name: '',
    last_name: '',
    dark_mode: false
  });

  const [message, setMessage] = useState(null);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch(`${API}/api/admin/create-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('User created successfully');
      } else {
        setMessage(`${data.error || 'Error creating user'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Create New User</h2>
      <form onSubmit={handleSubmit}>
        <input 
          name="username" 
          placeholder="Username" 
          onChange={handleChange} 
          required 
        /><br />
        <input 
          name="password" 
          type="password" 
          placeholder="Password" 
          onChange={handleChange} 
          required 
        /><br />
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
          type="email"
          placeholder="Email"
          value={formData.email}
          onChange={handleChange}
        /><br />
        <select name="role" onChange={handleChange} value={formData.role}>
          <option value="nurse">Nurse</option>
          <option value="doctor">Doctor</option>
          <option value="administrator">Administrator</option>
        </select><br />
        <label>
          <input 
            type="checkbox" 
            name="dark_mode" 
            checked={formData.dark_mode}
            onChange={handleChange}
          /> Use Dark Mode
        </label><br />
        <button type="submit" className="button-link">Create User</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
