import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function SuperadminUserList() {
  const [users, setUsers] = useState([]);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  const inputRef = useRef(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/users`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
          setFilteredUsers(data);
        } else {
          setError('Failed to fetch users');
        }
      } catch (err) {
        setError(`Network error: ${err.message}`);
      }
    };
    fetchUsers();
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
      (u.role && u.role.toLowerCase().includes(lower)) ||
      (u.practice_name && u.practice_name.toLowerCase().includes(lower))
    );
    setFilteredUsers(filtered);
  }, [searchTerm, users]);

  const handleSearchButton = () => {
    if (inputRef.current) {
      inputRef.current.blur(); // dismiss keyboard
    }
  };

  return (
    <div>
      <h2>All Users (Across All Practices)</h2>

      <div style={{ marginBottom: '1em' }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search by name, role, practice..."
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
            <th>Role</th>
            <th>Practice</th>
            <th>Edit</th>
            <th>Archive</th>
          </tr>
        </thead>
        <tbody>
          {filteredUsers.map(u => (
            <tr key={u.id}>
              <td>
                {u.username}
                {u.primary_admin && <span style={{ color: 'gold', marginLeft: '5px' }}>⭐</span>}
              </td>
              <td>{u.first_name}</td>
              <td>{u.last_name}</td>
              <td>{u.role}</td>
              <td>{u.practice_name}</td>
              <td>
                <Link className="button-link" to={`/superadmin/edit-user?id=${u.id}`}>Edit</Link>
              </td>
              <td>
                <Link className="button-link" to={`/superadmin/archive-user?id=${u.id}`}>Archive</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
