import { useState } from 'react';
import CreatePatient from './CreatePatient';
import PatientList from './PatientList';
import ArchivedPatientList from './ArchivedPatientList';
import ButtonLink from '../components/ButtonLink';

export default function PatientsHome() {
  const [view, setView] = useState('list'); // 'list' | 'create' | 'archived'

  return (
    <div>
      <h2>Patient Management</h2>

      <div style={{ marginBottom: '1rem' }}>
        <button className="button-link" onClick={() => setView('create')}>Create Patient</button>
        <button className="button-link" onClick={() => setView('list')}>View All Patients</button>
        <button className="button-link" onClick={() => setView('archived')}>View Archived Patients</button>
      </div>

      {/* Conditional rendering */}
      {view === 'create' && <CreatePatient />}
      {view === 'list' && <PatientList />}
      {view === 'archived' && <ArchivedPatientList />}
    </div>
  );
}
