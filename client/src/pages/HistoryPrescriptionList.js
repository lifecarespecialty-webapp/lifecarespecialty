import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ButtonLink from '../components/ButtonLink';
import { jwtDecode } from 'jwt-decode'; 


export default function HistoryPrescriptionList() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  let user = null;
  if (token) {
    user = jwtDecode(token);
  }

  const canRePrescribe = user?.role === 'doctor' || user?.role === 'nurse';

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await fetch(`${API}/api/prescriptions/history`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });
        const data = await res.json();
        setPrescriptions(data);
        setFiltered(data);
      } catch (err) {
        console.error('Error fetching prescription history:', err);
      }
    };

    fetchHistory();
  }, [token]);

  const handleSearch = () => {
    document.activeElement.blur();
    const s = search.toLowerCase();
    setFiltered(prescriptions.filter(p =>
      p.drug_name.toLowerCase().includes(s) ||
      (p.patient_name && p.patient_name.toLowerCase().includes(s)) ||
      (p.preparer_first_name && `${p.preparer_first_name} ${p.preparer_last_name}`.toLowerCase().includes(s)) ||
      (p.prepared_at && p.prepared_at.toLowerCase().includes(s))
    ));
  };

  return (
    <div>
      <h3>Prescription History</h3>
      <div style={{ marginBottom: '10px' }}>
        <input 
          type="text"
          placeholder="Search prescriptions"
          value={search}
          onChange={e => {
            setSearch(e.target.value);
            const s = e.target.value.toLowerCase();
            setFiltered(prescriptions.filter(p =>
              p.drug_name.toLowerCase().includes(s) ||
              (p.patient_name && p.patient_name.toLowerCase().includes(s)) ||
              (p.preparer_first_name && `${p.preparer_first_name} ${p.preparer_last_name}`.toLowerCase().includes(s)) ||
              (p.prepared_at && p.prepared_at.toLowerCase().includes(s))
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
            <th>Drug Name</th>
            <th>Patient</th>
            <th>Prepared By</th>
            <th>Prepared At</th>
            <th>Status</th>
            {canRePrescribe && <th>Re-Prescribe</th>}
          </tr>
        </thead>
        <tbody>
          {filtered.map(prescription => (
            <tr key={prescription.id}>
              <td>{prescription.drug_name}</td>
              <td>{prescription.patient_name || `#${prescription.patient_id}`}</td>
              <td>
                {prescription.preparer_first_name
                  ? `${prescription.preparer_first_name} ${prescription.preparer_last_name}`
                  : `#${prescription.prepared_by}`}
              </td>
              <td>{prescription.prepared_at}</td>
              <td>
                {prescription.approved_at && 'Approved'}
                {prescription.denied_at && 'Denied'}
                {prescription.archived_at && 'Archived'}
              </td>
              {canRePrescribe && (
                <td>
                  <ButtonLink to={`/prescriptions/${prescription.id}/re-prescribe`}>
                    Re-Prescribe
                  </ButtonLink>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
