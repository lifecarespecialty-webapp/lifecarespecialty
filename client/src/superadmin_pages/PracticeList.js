import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export default function PracticeList() {
  const [practices, setPractices] = useState([]);
  const [filteredPractices, setFilteredPractices] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [error, setError] = useState(null);
  const token = localStorage.getItem('jwt');
  const inputRef = useRef(null);

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchPractices = async () => {
      try {
        const res = await fetch(`${API}/api/superadmin/practices`, {
          headers: { 'Authorization': `Bearer ${token}` },
          credentials: 'include'
        });
        if (res.ok) {
          const data = await res.json();
          setPractices(data);
          setFilteredPractices(data);
        } else {
          setError('Failed to fetch practices');
        }
      } catch (err) {
        setError(`Network error: ${err.message}`);
      }
    };
    fetchPractices();
  }, [token]);

  useEffect(() => {
    if (!searchTerm.trim()) {
      setFilteredPractices(practices);
      return;
    }

    const lower = searchTerm.toLowerCase();
    const filtered = practices.filter(p =>
      (p.practice_name && p.practice_name.toLowerCase().includes(lower)) ||
      (p.address && p.address.toLowerCase().includes(lower)) ||
      (p.phone_number && p.phone_number.toLowerCase().includes(lower))
    );
    setFilteredPractices(filtered);
  }, [searchTerm, practices]);

  const handleSearchButton = () => {
    if (inputRef.current) {
      inputRef.current.blur();
    }
  };

  return (
    <div>
      <h2>Practice List</h2>

      <div style={{ marginBottom: '1em' }}>
        <input
          ref={inputRef}
          type="text"
          placeholder="Search by name, address, phone..."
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
            <th>ID</th>
            <th>Practice Name</th>
            <th>Address</th>
            <th>Phone</th>
            <th>Edit</th>
            <th>Primary Admin</th> {/* <-- new column */}
          </tr>
        </thead>
        <tbody>
          {filteredPractices.map(p => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>{p.practice_name}</td>
              <td>{p.address}</td>
              <td>{p.phone_number}</td>
              <td>
                <Link className="button-link" to={`/superadmin/edit-practice?id=${p.id}`}>
                  Edit
                </Link>
              </td>
              <td>
                {p.primary_admin_id ? (
                  <Link 
                    className="button-link" 
                    to={`/superadmin/edit-user?id=${p.primary_admin_id}`}
                  >
                    Edit Admin
                  </Link>
                ) : (
                  <span style={{ color: '#888' }}>No admin</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
