import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function SuperadminArchivedUserList() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const token = localStorage.getItem('jwt');
  const inputRef = useRef(null);

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchArchived = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/archived-users`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
          setFilteredUsers(data);
        } else {
          setError('Failed to fetch archived users');
        }
      } catch (err) {
        setError(`Network error: ${err.message}`);
      }
    };
    fetchArchived();
  }, [token]);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredUsers(users);
      return;
    }

    const lower = searchTerm.toLowerCase();
    const filtered = users.filter(u =>
      (u.username && u.username.toLowerCase().includes(lower)) ||
      (u.first_name && u.first_name.toLowerCase().includes(lower)) ||
      (u.last_name && u.last_name.toLowerCase().includes(lower)) ||
      (u.practice_name && u.practice_name.toLowerCase().includes(lower))
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  const handleSearchButton = () => {
    if (inputRef.current) inputRef.current.blur();
  };

  return (
    <div>
      <h2>Archived Users (All Practices)</h2>

      <div style={{ marginBottom: '1em' }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search username, first, last, practice..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <button className="button-link" onClick={handleSearchButton}>
          Search
        </button>
      </div>

      {error && <p>{error}</p>}

      <table border="1">
        <thead>
          <tr>
            <th>Username</th>
            <th>First Name</th>
            <th>Last Name</th>
            <th>Practice</th>
            <th>Archived At</th>
            <th>Unarchive</th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map(u => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{u.first_name}</td>
              <td>{u.last_name}</td>
              <td>{u.practice_name}</td>
              <td>{new Date(u.archived_at).toLocaleString()}</td>
              <td>
                <Link className="button-link" to={`/superadmin/unarchive-user?id=${u.id}`}>
                  Unarchive
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
