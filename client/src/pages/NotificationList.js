import { useEffect, useState } from 'react';
import { jwtDecode } from 'jwt-decode';

export default function NotificationList() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const token = localStorage.getItem('jwt');

  useEffect(() => {
    async function fetchNotifications() {
      try {
        const res = await fetch(`${process.env.REACT_APP_BACKEND_API_BASE}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const data = await res.json();
        setNotifications(data);
      } catch (err) {
        console.error('Error fetching notifications:', err);
        setError('Failed to load notifications.');
      } finally {
        setLoading(false);
      }
    }

    fetchNotifications();
  }, [token]);

  const markAsRead = async (id) => {
    try {
      await fetch(`${process.env.REACT_APP_BACKEND_API_BASE}/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });

      setNotifications(prev =>
        prev.map(n => n.id === id ? { ...n, read_at: new Date().toISOString() } : n)
      );
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
    }
  };

  const dismiss = async (id) => {
    try {
      await fetch(`${process.env.REACT_APP_BACKEND_API_BASE}/api/notifications/${id}/dismiss`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      });

      setNotifications(prev => prev.filter(n => n.id !== id));
    } catch (err) {
      console.error('Failed to dismiss notification:', err);
    }
  };

  if (loading) return <p>Loading notifications...</p>;
  if (error) return <p>{error}</p>;
  if (notifications.length === 0) return <p>No notifications.</p>;

  return (
    <div>
      <h2>Notifications</h2>
      <ul style={{ listStyle: 'none', padding: 0 }}>
        {notifications.map(notification => (
          <li key={notification.id} style={{
            padding: '10px',
            marginBottom: '10px',
            backgroundColor: notification.read_at ? '#f8f8f8' : '#e0f7fa',
            border: '1px solid #ccc',
            borderRadius: '4px'
          }}>
            <strong>{notification.title}</strong>
            <p>{notification.message}</p>
            <p style={{ fontSize: '0.85em', color: '#555' }}>
              {new Date(notification.created_at).toLocaleString()}
              {notification.read_at && ' (Read)'}
            </p>

            {!notification.read_at && (
              <button onClick={() => markAsRead(notification.id)} className="button-link" style={{ marginRight: '8px' }}>
                Mark as Read
              </button>
            )}

            <button onClick={() => dismiss(notification.id)} className="button-link">
              Dismiss
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
