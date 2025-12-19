import { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';

export default function SuperadminUnarchiveUser() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const userId = searchParams.get('id');
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/users/${userId}`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else {
          setError('Failed to load user');
        }
      } catch (err) {
        setError(`Network error: ${err.message}`);
      }
    };
    fetchUser();
  }, [userId, token]);

  const handleUnarchive = async () => {
    try {
      const res = await fetch(`${API}/api/superadmin/users/${userId}/unarchive`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include'
      });

      if (res.ok) {
        navigate('/superadmin/archived-users?unarchive=success');
      } else {
        alert('Failed to unarchive user');
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    }
  };

  if (error) return <p>{error}</p>;
  if (!user) return <p>Loading user info...</p>;

  return (
    <div>
      <h2>Unarchive User Confirmation</h2>
      <p>Username: {user.username}</p>
      <p>First Name: {user.first_name}</p>
      <p>Last Name: {user.last_name}</p>
      <p>Practice: {user.practice_name}</p>
      <p>Are you sure you want to unarchive this user?</p>
      <button className="button-link" onClick={handleUnarchive}>Confirm Unarchive</button>
      <button className="button-link" onClick={() => navigate('/superadmin/archived-users')}>Cancel</button>
    </div>
  );
}
