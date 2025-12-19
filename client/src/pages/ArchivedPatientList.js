import { useEffect, useState } from 'react';

export default function ArchivedPatientList() {
  const [archivedPatients, setArchivedPatients] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    fetchArchived();
  }, [token]);

  const fetchArchived = async () => {
    try {
      const res = await fetch(`${API}/api/patients/archived`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include'
      });
      const data = await res.json();
      setArchivedPatients(data);
      setFiltered(data);
    } catch (err) {
      console.error('Error fetching archived patients:', err);
    }
  };

  const handleSearch = () => {
    document.activeElement.blur();
    const s = search.toLowerCase();
    setFiltered(archivedPatients.filter(p =>
      p.name.toLowerCase().includes(s) ||
      (p.address && p.address.toLowerCase().includes(s)) ||
      (p.birthdate && p.birthdate.toLowerCase().includes(s)) ||
      (p.preferred_pharmacy && p.preferred_pharmacy.toLowerCase().includes(s)) ||
      (p.preferred_doctor && p.preferred_doctor.toString().toLowerCase().includes(s))
    ));
  };

  const handleUnarchive = async (patientId) => {
    try {
      const res = await fetch(`${API}/api/patients/${patientId}/unarchive`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include'
      });

      if (res.ok) {
        // Refresh full data, clear search input, and show all results
        await fetchArchived();
        setSearch('');
      } else {
        const data = await res.json();
        alert(`Failed to unarchive: ${data.error || 'Unknown error'}`);
      }
    } catch (err) {
      alert(`Network error: ${err.message}`);
    }
  };

  return (
    <div>
      <h2>Archived Patients</h2>
      <div style={{ marginBottom: '10px' }}>
        <input 
          type="text"
          placeholder="Search archived patients"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            const s = e.target.value.toLowerCase();
            setFiltered(archivedPatients.filter(p =>
              p.name.toLowerCase().includes(s) ||
              (p.address && p.address.toLowerCase().includes(s)) ||
              (p.birthdate && p.birthdate.toLowerCase().includes(s)) ||
              (p.preferred_pharmacy && p.preferred_pharmacy.toLowerCase().includes(s)) ||
              (p.preferred_doctor && p.preferred_doctor.toString().toLowerCase().includes(s))
            ));
          }}
        />
        <button onClick={handleSearch} className="button-link" style={{ marginLeft: '5px' }}>
          Search
        </button>
      </div>

      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Birthdate</th>
            <th>Address</th>
            <th>Preferred Pharmacy</th>
            <th>Preferred Doctor</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {filtered.map(patient => (
            <tr key={patient.id}>
              <td>{patient.name}</td>
              <td>{patient.birthdate ? patient.birthdate.slice(0, 10) : '—'}</td>
              <td>{patient.address}</td>
              <td>{patient.preferred_pharmacy}</td>
              <td>{patient.preferred_doctor || '—'}</td>
              <td>
                <button 
                  onClick={() => handleUnarchive(patient.id)}
                  className="button-link"
                >
                  Unarchive
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
