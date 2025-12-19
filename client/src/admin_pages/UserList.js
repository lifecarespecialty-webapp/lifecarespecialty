import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';

export default function UserList() {
  const [users, setUsers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const message = location.state?.message;

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const token = localStorage.getItem('jwt');

    const fetchUsers = async () => {
      const res = await fetch(`${API}/api/admin/users`, {
        headers: {
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setUsers(data);
        setFiltered(data);
      } else {
        console.error('Failed to fetch users');
      }
    };

    fetchUsers();
  }, []);

  const handleSearch = () => {
    document.activeElement.blur();
    const s = search.toLowerCase();
    setFiltered(users.filter(u =>
      u.username.toLowerCase().includes(s) ||
      u.email.toLowerCase().includes(s) ||
      u.role.toLowerCase().includes(s)
    ));
  };

  return (
    <div>
      <h2>User List</h2>
      {message && <p>{message}</p>}

      <div style={{ marginBottom: '10px' }}>
        <input 
          type="text" 
          placeholder="Search by username, email, or role"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            setFiltered(users.filter(u =>
              u.username.toLowerCase().includes(e.target.value.toLowerCase()) ||
              u.email.toLowerCase().includes(e.target.value.toLowerCase()) ||
              u.role.toLowerCase().includes(e.target.value.toLowerCase())
            ));
          }}
        />
        <button onClick={handleSearch} className="button-link" style={{ marginLeft: '5px' }}>
          Search
        </button>
      </div>

      <table border="1">
        <thead>
          <tr>
            <th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(u => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>
                {u.username} {u.primary_admin ? '⭐' : ''}
              </td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>
                <ButtonLink to={`/admin/edit?id=${u.id}`}>Edit</ButtonLink>
                <ButtonLink to={`/admin/reset-password?id=${u.id}`}>Reset Password</ButtonLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
