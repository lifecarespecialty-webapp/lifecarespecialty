import { useEffect, useState } from 'react';
import ButtonLink from '../components/ButtonLink';
import { jwtDecode } from 'jwt-decode';

export default function PrescriptionList() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [filtered, setFiltered] = useState([]);
  const [search, setSearch] = useState('');
  const token = localStorage.getItem('jwt');

  const API = process.env.REACT_APP_BACKEND_API_BASE;

  let user = null;
  if (token) {
    user = jwtDecode(token);
  }
  const showActions = user?.role === 'doctor' || user?.role === 'nurse';

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        const res = await fetch(`${API}/api/prescriptions`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include'
        });

        const data = await res.json();

        if (Array.isArray(data)) {
          setPrescriptions(data);
          setFiltered(data);
        } else {
          console.error('Unexpected prescriptions data:', data);
          setPrescriptions([]);
          setFiltered([]);
        }
      } catch (err) {
        console.error('Error fetching prescriptions:', err);
        setPrescriptions([]);
        setFiltered([]);
      }
    };

    fetchPrescriptions();
  }, [token]);

  const handleSearch = () => {
    document.activeElement.blur();
    const s = search.toLowerCase();
    setFiltered(prescriptions.filter(p =>
      p.drug_name.toLowerCase().includes(s) ||
      (p.patient_id && p.patient_id.toString().toLowerCase().includes(s)) ||
      (p.prepared_by && p.prepared_by.toString().toLowerCase().includes(s)) ||
      (p.prepared_at && p.prepared_at.toLowerCase().includes(s))
    ));
  };

  return (
    <div>
      <h2>Prescriptions</h2>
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
              (p.patient_id && p.patient_id.toString().toLowerCase().includes(s)) ||
              (p.prepared_by && p.prepared_by.toString().toLowerCase().includes(s)) ||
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
            {showActions && <th>Actions</th>}
            <th></th>
          </tr>
        </thead>
        <tbody>
          {Array.isArray(filtered) && filtered.length > 0 ? (
            filtered.map(prescription => (
              <tr key={prescription.id}>
                <td>{prescription.drug_name}</td>
                <td>{prescription.patient_id}</td>
                <td>{prescription.prepared_by}</td>
                <td>{prescription.prepared_at}</td>
                {showActions && (
                  <td>
                    {user?.role === 'doctor' && (
                      <ButtonLink to={`/prescriptions/${prescription.id}/approve`}>Approve</ButtonLink>
                    )}
                    {(user?.role === 'doctor' || user?.role === 'nurse') && (
                      <ButtonLink to={`/prescriptions/${prescription.id}/deny`}>Deny</ButtonLink>
                    )}
                  </td>
                )}
                <td><ButtonLink to={`/prescriptions/${prescription.id}`}>Details</ButtonLink></td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={showActions ? "5" : "4"}>No prescriptions found or failed to load.</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
