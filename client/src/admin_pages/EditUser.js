import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

export default function EditUser() {
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('id');

  const token = localStorage.getItem('jwt');
  const decodedToken = jwtDecode(token);
  const navigate = useNavigate();

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'Doctor',
    first_name: '',
    last_name: '',
    primary_admin: false,
    dark_mode: false
  });

  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!userId) return;

    const fetchUser = async () => {
      const res = await fetch(`${API}/api/admin/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setFormData({
          email: data.email,
          role: data.role,
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          primary_admin: data.primary_admin || false,
          dark_mode: data.dark_mode || false,
          password: ''
        });
      } else {
        setMessage('Failed to load user');
      }
    };

    fetchUser();
  }, [userId, token]);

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
      const res = await fetch(`${API}/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setMessage('User updated');
      } else {
        const data = await res.json();
        setMessage(`${data.error || 'Update failed'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  // 🔒 Determine disabling logic for self
  const isEditingSelf = parseInt(userId) === decodedToken?.id;
  const selfRole = decodedToken?.role;

  // If editing self and is nurse, disable if trying to change to doctor or nurse
  const disableRoleSelect = 
    isEditingSelf && 
    (
      (selfRole === 'nurse' && formData.role !== 'Administrator') ||
      (selfRole === 'doctor' && formData.role !== 'Administrator' && formData.role !== 'Doctor') ||
      (selfRole === 'administrator' && false) // admin can still change freely
    );

  return (
    <div>
      <h2>Edit User</h2>
      {userId ? (
        <form onSubmit={handleSubmit}>
          <div>User ID: {userId}</div>
          <input 
            name="first_name" 
            placeholder="First Name" 
            value={formData.first_name} 
            onChange={handleChange} 
          /><br />
          <input 
            name="last_name" 
            placeholder="Last Name" 
            value={formData.last_name} 
            onChange={handleChange} 
          /><br />
          <input 
            name="email" 
            placeholder="Email" 
            value={formData.email} 
            onChange={handleChange} 
          /><br />
          <input 
            name="password" 
            type="password" 
            placeholder="New Password (leave blank if unchanged)" 
            value={formData.password} 
            onChange={handleChange} 
          /><br />
          <select 
            name="role" 
            onChange={handleChange} 
            value={formData.role}
            disabled={disableRoleSelect}
            title={disableRoleSelect ? "You cannot change your role to this value" : ""}
          >
            <option value="administrator">Administrator</option>
            <option value="doctor">Doctor</option>
            <option value="nurse">Nurse</option>
          </select><br />

          <label>
            <input 
              type="checkbox"
              name="primary_admin"
              checked={formData.primary_admin}
              onChange={handleChange}
            /> Primary Admin
          </label><br />

          <label>
            <input 
              type="checkbox"
              name="dark_mode"
              checked={formData.dark_mode}
              onChange={handleChange}
            /> Use Dark Mode
          </label><br />

          <button type="submit" className="button-link">Update User</button>
          {userId !== decodedToken?.id && (
            <button
              type="button"
              className="button-link"
              onClick={() => navigate(`/admin/confirm-archive?id=${userId}`)}
            >
              Archive User
            </button>
          )}
        </form>
      ) : (
        <p>No user selected.</p>
      )}
      {message && <p>{message}</p>}
    </div>
  );
}
