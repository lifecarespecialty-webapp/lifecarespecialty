import { useState, useEffect } from 'react';

export default function ArchivedUsers() {
  const [users, setUsers] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const token = localStorage.getItem('jwt');

    const fetchArchivedUsers = async () => {
      const res = await fetch(`${API}/api/admin/archived-users`, {
        headers: { 'Authorization': `Bearer ${token}` },
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setUsers(data);
        setFiltered(data);
      } else {
        console.error('Failed to fetch archived users');
      }
    };

    fetchArchivedUsers();
  }, []);

  const handleSearch = () => {
    document.activeElement.blur();
    const s = search.toLowerCase();
    setFiltered(users.filter(u =>
      u.username.toLowerCase().includes(s) ||
      u.first_name.toLowerCase().includes(s) ||
      u.last_name.toLowerCase().includes(s)
    ));
  };

  const handleUnarchive = async (userId) => {
    const token = localStorage.getItem('jwt');
    const res = await fetch(`${API}/api/admin/users/${userId}/unarchive`, {
      method: 'PUT',
      headers: { 'Authorization': `Bearer ${token}` },
      credentials: 'include'
    });

    if (res.ok) {
      // Remove user from the full list
      const updatedUsers = users.filter(u => u.id !== userId);
      setUsers(updatedUsers);

      // Clear search and show all remaining users
      setSearch('');
      setFiltered(updatedUsers);
    } else {
      alert('Failed to unarchive user');
    }
  };

  return (
    <div>
      <h2>Archived Users</h2>

      <div style={{ marginBottom: '10px' }}>
        <input 
          type="text" 
          placeholder="Search archived users"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            const s = e.target.value.toLowerCase();
            setFiltered(users.filter(u =>
              u.username.toLowerCase().includes(s) ||
              u.first_name.toLowerCase().includes(s) ||
              u.last_name.toLowerCase().includes(s)
            ));
          }}
        />
        <button onClick={handleSearch} className="button-link" style={{ marginLeft: '5px' }}>
          Search
        </button>
      </div>

      {filtered.length === 0 && <p>No archived users.</p>}
      {filtered.map(u => (
        <div key={u.id} style={{
          border: '1px solid gray',
          marginBottom: '10px',
          padding: '10px',
          display: 'flex',
          alignItems: 'center'
        }}>
          <div>
            <button 
              onClick={() => handleUnarchive(u.id)}
              className="button-link"
              style={{ backgroundColor: 'green', color: 'white', marginRight: '15px' }}
            >
              Unarchive
            </button>
          </div>
          <div>
            <div><b>{u.username}</b></div>
            <div>{u.first_name} {u.last_name}</div>
          </div>
        </div>
      ))}
    </div>
  );
}
