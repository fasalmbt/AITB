import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { incidentsApi } from '../api';
import { Incident } from '../types';
import { format } from 'date-fns';

const Dashboard = () => {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [priority, setPriority] = useState('Low');
  const [isReporting, setIsReporting] = useState(false);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);
  const navigate = useNavigate();

  const fetchIncidents = async () => {
    try {
      const res = await incidentsApi.getAll();
      setIncidents(res.data);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchIncidents(); }, []);

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await incidentsApi.create({ title, description: desc, priority });
      setTitle(''); setDesc(''); setPriority('Low'); setIsReporting(false);
      fetchIncidents();
    } catch (err) { console.error(err); }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggingId(id);
    e.dataTransfer.setData('incidentId', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, column: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== column) setDragOverColumn(column);
  };

  const handleDragLeave = () => {
    setDragOverColumn(null);
  };

  const handleDrop = async (e: React.DragEvent, newStatus: string) => {
    e.preventDefault();
    setDragOverColumn(null);
    setDraggingId(null);

    const id = e.dataTransfer.getData('incidentId');
    if (!id) return;

    setIncidents(prev => prev.map(inc => inc.id === id ? { ...inc, status: newStatus } : inc));

    try {
      await incidentsApi.updateStatus(id, newStatus);
    } catch (err) {
      console.error('Failed to update status', err);
      fetchIncidents();
    }
  };

  const openIncidents = incidents.filter(i => i.status === 'open' || !i.status);
  const investigatingIncidents = incidents.filter(i => i.status === 'investigating');
  const resolvedIncidents = incidents.filter(i => i.status === 'resolved');

  const renderCard = (inc: Incident) => (
    <div
      key={inc.id}
      className={`board-card ${draggingId === inc.id ? 'dragging' : ''}`}
      draggable
      onDragStart={(e) => handleDragStart(e, inc.id)}
      onDragEnd={() => setDraggingId(null)}
      onClick={() => navigate(`/incident/${inc.id}`)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'center' }}>
        <h4 style={{ fontSize: '15px', color: 'var(--text-main)', margin: 0 }}>{inc.title}</h4>
        <span style={{
          fontSize: '11px',
          fontWeight: 600,
          padding: '2px 6px',
          borderRadius: '12px',
          backgroundColor:
            inc.priority === 'Critical' ? '#fee2e2' :
            inc.priority === 'High' ? '#ffedd5' :
            inc.priority === 'Medium' ? '#fef3c7' : '#f1f5f9',
          color:
            inc.priority === 'Critical' ? '#991b1b' :
            inc.priority === 'High' ? '#9a3412' :
            inc.priority === 'Medium' ? '#b45309' : '#475569'
        }}>
          {inc.priority || 'Low'}
        </span>
      </div>
      <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{inc.description}</p>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
        <span>{inc.reporter_name}</span>
        <span>{format(new Date(inc.created_at), 'MMM dd')}</span>
      </div>
    </div>
  );

  return (
    <div className="container" style={{ maxWidth: '1400px', padding: '24px 5%' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <h2>Incident Board</h2>
        <button className="btn-primary" onClick={() => setIsReporting(!isReporting)}>
          {isReporting ? 'Cancel Report' : '+ Report Incident'}
        </button>
      </div>

      {isReporting && (
        <div className="panel" style={{ marginBottom: '32px', background: '#f8fafc', borderColor: 'var(--primary)' }}>
          <h3 style={{ marginBottom: '16px', color: 'var(--primary)' }}>Report New Incident</h3>
          <form onSubmit={handleReport} style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
            <input style={{ flex: 1 }} value={title} onChange={e=>setTitle(e.target.value)} required placeholder="Incident Title (e.g. DB Outage)" />
            <select style={{ flex: 0.5, padding: '10px 12px', marginTop: '6px', border: '1px solid var(--border-color)', borderRadius: '6px', fontFamily: 'var(--font-body)' }} value={priority} onChange={e=>setPriority(e.target.value)}>
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
            <input style={{ flex: 2 }} value={desc} onChange={e=>setDesc(e.target.value)} required placeholder="Initial Description..." />
            <button className="btn-primary" type="submit" style={{ padding: '12px 24px', marginTop: '6px' }}>Submit</button>
          </form>
        </div>
      )}

      <div style={{ display: 'flex', gap: '24px', overflowX: 'auto', paddingBottom: '16px' }}>

        <div
          className={`board-column ${dragOverColumn === 'open' ? 'drag-over' : ''}`}
          onDragOver={(e) => handleDragOver(e, 'open')}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, 'open')}
        >
          <div className="board-header">
            <h3>Open</h3>
            <span className="badge">{openIncidents.length}</span>
          </div>
          <div className="board-content">
            {openIncidents.map(renderCard)}
          </div>
        </div>

        <div
          className={`board-column ${dragOverColumn === 'investigating' ? 'drag-over' : ''}`}
          onDragOver={(e) => handleDragOver(e, 'investigating')}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, 'investigating')}
        >
          <div className="board-header">
            <h3>Investigating</h3>
            <span className="badge">{investigatingIncidents.length}</span>
          </div>
          <div className="board-content">
            {investigatingIncidents.map(renderCard)}
          </div>
        </div>

        <div
          className={`board-column ${dragOverColumn === 'resolved' ? 'drag-over' : ''}`}
          onDragOver={(e) => handleDragOver(e, 'resolved')}
          onDragLeave={handleDragLeave}
          onDrop={(e) => handleDrop(e, 'resolved')}
        >
          <div className="board-header">
            <h3>Resolved</h3>
            <span className="badge">{resolvedIncidents.length}</span>
          </div>
          <div className="board-content">
            {resolvedIncidents.map(renderCard)}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
