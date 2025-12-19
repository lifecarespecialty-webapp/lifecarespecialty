import { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const userId = searchParams.get('id');

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [message, setMessage] = useState(null);

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirm) {
      setMessage('Passwords do not match');
      return;
    }

    const token = localStorage.getItem('jwt');

    try {
      const res = await fetch(`${API}/api/admin/users/${userId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include',
        body: JSON.stringify({ password })
      });

      const data = await res.json();

      if (res.ok) {
        setMessage('Password reset successfully');
        setTimeout(() => navigate('/admin/users'), 1000);
      } else {
        setMessage(`${data.error || 'Password reset failed'}`);
      }
    } catch (err) {
      setMessage(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Reset User Password</h2>
      <form onSubmit={handleSubmit}>
        <input 
          type="password" 
          placeholder="New Password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          required
        /><br />
        <input 
          type="password" 
          placeholder="Confirm New Password"
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          required
        /><br />
        <button type="submit" className="button-link">Reset Password</button>
      </form>
      {message && <p>{message}</p>}
    </div>
  );
}
