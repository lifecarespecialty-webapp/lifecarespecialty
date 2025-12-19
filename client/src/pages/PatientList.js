import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';

export default function PatientList() {
  const [patients, setPatients] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  useEffect(() => {
    const fetchPatients = async () => {
      try {
        const res = await fetch(`${API}/api/patients`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setPatients(data);
        setFiltered(data);
      } catch (err) {
        console.error('Error fetching patients:', err);
      }
    };
    fetchPatients();
  }, [token]);

  const handleSearch = () => {
    document.activeElement.blur();
    const s = search.toLowerCase();
    setFiltered(patients.filter(p =>
      p.name.toLowerCase().includes(s) ||
      (p.address && p.address.toLowerCase().includes(s)) ||
      (p.birthdate && p.birthdate.toLowerCase().includes(s)) ||
      (p.preferred_pharmacy && p.preferred_pharmacy.toLowerCase().includes(s)) ||
      (p.preferred_doctor && p.preferred_doctor.toString().toLowerCase().includes(s))
    ));
  };

  return (
    <div>
      <div style={{ marginBottom: '10px' }}>
        <input 
          type="text"
          placeholder="Search patients"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            const s = e.target.value.toLowerCase();
            setFiltered(patients.filter(p =>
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
                <ButtonLink to={`/patients/${patient.id}/edit`} className="mr-2">
                  Edit
                </ButtonLink>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
