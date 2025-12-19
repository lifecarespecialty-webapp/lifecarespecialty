import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';

export default function ConfirmArchive() {
  const [searchParams] = useSearchParams();
  const userId = searchParams.get('id');
  const [user, setUser] = useState(null);
  const navigate = useNavigate();

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const token = localStorage.getItem('jwt');
    const fetchUser = async () => {
      const res = await fetch(`${API}/api/admin/users/${userId}`, {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setUser(data);
      } else {
        navigate('/admin/users'); // fallback if user not found
      }
    };

    if (userId) {
      fetchUser();
    }
  }, [userId, navigate]);

  const handleArchive = async () => {
    const token = localStorage.getItem('jwt');
    const res = await fetch(`${API}/api/admin/users/${userId}/archive`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` },
      credentials: 'include'
    });

    if (res.ok) {
      navigate('/admin/users', { state: { message: 'User archived' } });
    } else {
      navigate('/admin/users', { state: { message: 'Failed to archive user' } });
    }
  };

  const handleCancel = () => {
    navigate('/admin/users', { state: { message: 'Archive cancelled' } });
  };

  if (!user) {
    return <p>Loading user info...</p>;
  }

  return (
    <div>
      <h2>Confirm Archive</h2>
      <p><b>ID:</b> {user.id}</p>
      <p><b>Username:</b> {user.username}</p>
      <p><b>Email:</b> {user.email}</p>
      <p><b>Role:</b> {user.role}</p>
      <p style={{ color: 'red' }}>Are you sure you want to archive this user?</p>
      <button className="button-link" style={{ backgroundColor: 'red', color: 'white' }} onClick={handleArchive}>
        Yes, Archive
      </button>
      <button className="button-link" onClick={handleCancel}>
        Cancel
      </button>
    </div>
  );
}
