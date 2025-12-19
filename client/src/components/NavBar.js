import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiBell } from 'react-icons/fi';
import ButtonLink from './ButtonLink';

function NavBar({ user, handleLogout }) {
  const [hasUnread, setHasUnread] = useState(false);

  useEffect(() => {
    if (!user) return;

    const token = localStorage.getItem('jwt');
    const fetchUnread = async () => {
      try {
        const res = await fetch(`${process.env.REACT_APP_BACKEND_API_BASE}/api/notifications?unread=true`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        const data = await res.json();
        setHasUnread(data.length > 0);
      } catch (err) {
        console.error('Failed to fetch notifications:', err);
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 60000 * 30); // poll every 30 minutes
    return () => clearInterval(interval);
  }, [user]);

  return (
    <nav style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      {user ? (
        <>
          {(user.role === 'doctor' || user.role === 'nurse' || user.role === 'administrator') && (
            <>
              <ButtonLink to="/prescriptions">Prescriptions</ButtonLink>
              {" | "}
            </>
          )}

          {(user.role === 'administrator') && (
            <>
              <ButtonLink to="/patients">Patients</ButtonLink>
              {" | "}
              <ButtonLink to="/admin">Admin</ButtonLink>
              {" | "}
            </>
          )}

          {(user.role === 'doctor' || user.role === 'nurse') && (
            <>
              <ButtonLink to="/patients">Patients</ButtonLink>
              {" | "}
            </>
          )}

          {user.role === 'superadmin' && (
            <>
              <ButtonLink to="/superadmin">Superadmin</ButtonLink>
              {" | "}
            </>
          )}

          {/* 🔔 Notification Bell */}
          <Link to="/notifications" style={{ position: 'relative', marginRight: '0.5rem' }}>
            <FiBell size={20} />
            {hasUnread && (
              <span style={{
                position: 'absolute',
                top: 0,
                right: 0,
                height: 10,
                width: 10,
                borderRadius: '50%',
                background: 'red'
              }} />
            )}
          </Link>
          {" | "}

          <ButtonLink to="/profile">My Profile</ButtonLink>
          {" | "}
          <button className="button-link" onClick={handleLogout}>Logout</button>
        </>
      ) : (
        <>
          <ButtonLink to="/login">Login</ButtonLink>
        </>
      )}
    </nav>
  );
}

export default NavBar;
