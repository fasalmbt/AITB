import React, { useState, useEffect } from 'react';
import { authApi } from '../api';
import { User } from '../types';
import { format } from 'date-fns';

const AdminPanel = () => {
  const [employees, setEmployees] = useState<any[]>([]);
  const [empName, setEmpName] = useState('');
  const [empEmail, setEmpEmail] = useState('');
  const [empPass, setEmpPass] = useState('');
  const [regMessage, setRegMessage] = useState('');

  const fetchEmployees = async () => {
    try {
      const res = await authApi.getEmployees();
      setEmployees(res.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchEmployees(); }, []);

  const handleRegisterEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.registerEmployee({ name: empName, email: empEmail, password: empPass });
      setRegMessage(`Successfully provisioned ${empName}`);
      setEmpName(''); setEmpEmail(''); setEmpPass('');
      fetchEmployees();
      setTimeout(() => setRegMessage(''), 3000);
    } catch (err: any) {
      setRegMessage(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="container" style={{ maxWidth: '1200px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '32px' }}>
        <div>
          <h1>Admin Control Panel</h1>
          <p style={{ color: 'var(--text-muted)' }}>Manage engineers and system access</p>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '32px', alignItems: 'flex-start' }}>

        <div className="panel" style={{ flex: 1 }}>
          <h3 style={{ marginBottom: '24px' }}>Registered Engineers</h3>

          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ borderBottom: '2px solid var(--border-color)', color: 'var(--text-muted)' }}>
                <th style={{ paddingBottom: '12px', fontWeight: 600 }}>Name</th>
                <th style={{ paddingBottom: '12px', fontWeight: 600 }}>Email Address</th>
                <th style={{ paddingBottom: '12px', fontWeight: 600 }}>Role</th>
                <th style={{ paddingBottom: '12px', fontWeight: 600 }}>Joined</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                  <td style={{ padding: '16px 0', fontWeight: 500 }}>{emp.name}</td>
                  <td style={{ padding: '16px 0', color: 'var(--text-muted)' }}>{emp.email}</td>
                  <td style={{ padding: '16px 0' }}>
                    <span style={{ background: '#e0e7ff', color: '#4f46e5', padding: '4px 10px', borderRadius: '12px', fontSize: '12px', fontWeight: 600 }}>
                      {emp.role.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ padding: '16px 0', color: 'var(--text-muted)', fontSize: '14px' }}>
                    {emp.created_at ? format(new Date(emp.created_at), 'MMM dd, yyyy') : 'N/A'}
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={4} style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)' }}>No engineers provisioned yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="panel" style={{ width: '350px', background: '#f8fafc', borderColor: 'var(--primary)' }}>
          <h3 style={{ marginBottom: '8px', color: 'var(--primary)' }}>Provision Access</h3>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '24px' }}>Create a new engineer account.</p>

          {regMessage && <div style={{ padding: '12px', borderRadius: '6px', fontSize: '13px', marginBottom: '16px', background: regMessage.includes('failed') ? '#fee2e2' : '#dcfce7', color: regMessage.includes('failed') ? '#991b1b' : '#166534' }}>{regMessage}</div>}

          <form onSubmit={handleRegisterEmployee} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>FULL NAME</label>
              <input value={empName} onChange={e=>setEmpName(e.target.value)} required placeholder="Jane Doe" style={{ background: '#fff' }} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>EMAIL ADDRESS</label>
              <input type="email" value={empEmail} onChange={e=>setEmpEmail(e.target.value)} required placeholder="jane@company.com" style={{ background: '#fff' }} />
            </div>
            <div>
              <label style={{ fontSize: '13px', fontWeight: 600, color: 'var(--text-muted)' }}>TEMPORARY PASSWORD</label>
              <input type="password" value={empPass} onChange={e=>setEmpPass(e.target.value)} required placeholder="••••••••" style={{ background: '#fff' }} />
            </div>
            <button className="btn-primary" type="submit" style={{ marginTop: '8px', padding: '12px' }}>Create Engineer</button>
          </form>
        </div>

      </div>
    </div>
  );
};

export default AdminPanel;
