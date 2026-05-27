import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import { incidentsApi, authApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../hooks/useSocket';
import { Incident, TimelineEvent, User } from '../types';
import { format } from 'date-fns';

const IncidentView = () => {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();

  const [loading, setLoading] = useState(true);

  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [incident, setIncident] = useState<Incident | null>(null);
  const [employees, setEmployees] = useState<User[]>([]);
  const [taggedUserId, setTaggedUserId] = useState('');

  const [newContent, setNewContent] = useState('');
  const [newType, setNewType] = useState('manual');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');

  const handleTimelineUpdate = useCallback(
    (payload: { action: string; event: TimelineEvent }) => {
      setEvents((prev) => {
        if (payload.action === 'add') {

          if (prev.find((e) => String(e.id) === String(payload.event.id))) {
            return prev;
          }

          const updated = [...prev, payload.event];

          return updated.sort(
            (a, b) =>
              new Date(a.timestamp).getTime() -
              new Date(b.timestamp).getTime()
          );
        }

        if (payload.action === 'edit') {
          return prev.map((e) =>
            String(e.id) === String(payload.event.id)
              ? { ...e, content: payload.event.content }
              : e
          );
        }

        return prev;
      });
    },
    []
  );

  useSocket(id, handleTimelineUpdate, user?.id);

  useEffect(() => {
    if (!token || !id) {
      setLoading(false);
      return;
    }

    const fetchData = async () => {
      try {
        const [incRes, timeRes, empRes] = await Promise.all([
          incidentsApi.getById(id).catch(() => ({ data: null })),
          incidentsApi.getTimeline(id),
          (user?.role === 'admin' ? authApi.getEmployees() : Promise.resolve({ data: [] })).catch(() => ({ data: [] })),
        ]);

        setIncident(incRes.data);
        setEvents(timeRes.data || []);
        setEmployees(empRes.data || []);
      } catch (err) {
        console.error('Failed loading incident data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, token]);

  const handleAddEvent = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!id || !newContent.trim()) return;

    try {
      await incidentsApi.addTimelineEvent(id, {
        content: newContent,
        type: newType,
        tagged_user_id: taggedUserId || null,
      });

      setNewContent('');
      setTaggedUserId('');
    } catch (err) {
      console.error('Failed adding event:', err);
    }
  };

  const saveEdit = async (eventId: string) => {
    if (!editContent.trim()) return;

    try {
      await incidentsApi.editTimelineEvent(eventId, {
        content: editContent,
      });

      setEditingId(null);
    } catch (err) {
      console.error('Failed editing event:', err);
    }
  };

  const exportPDF = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="container">
        <h2>Loading incident...</h2>
      </div>
    );
  }

  if (!incident) {
    return (
      <div className="container">
        <h2>Incident not found</h2>
        <p>Please check the URL or backend response.</p>
      </div>
    );
  }

  return (
    <div className="container">

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '32px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
            <h1 style={{ margin: 0 }}>
              AITB: {incident.title}
            </h1>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: '16px',
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'uppercase',
                backgroundColor:
                  incident.status === 'open' || !incident.status
                    ? '#e0e7ff'
                    : incident.status === 'investigating'
                    ? '#fef3c7'
                    : '#d1fae5',
                color:
                  incident.status === 'open' || !incident.status
                    ? '#4338ca'
                    : incident.status === 'investigating'
                    ? '#b45309'
                    : '#047857',
              }}
            >
              {incident.status || 'open'}
            </span>
            <span
              style={{
                padding: '4px 12px',
                borderRadius: '16px',
                fontSize: '12px',
                fontWeight: 600,
                textTransform: 'uppercase',
                backgroundColor:
                  incident.priority === 'Critical' ? '#fee2e2' :
                  incident.priority === 'High' ? '#ffedd5' :
                  incident.priority === 'Medium' ? '#fef3c7' : '#f1f5f9',
                color:
                  incident.priority === 'Critical' ? '#991b1b' :
                  incident.priority === 'High' ? '#9a3412' :
                  incident.priority === 'Medium' ? '#b45309' : '#475569',
              }}
            >
              {incident.priority || 'Low'} PRIORITY
            </span>
          </div>

          <p style={{ color: 'var(--text-muted)' }}>
            {incident.description}
          </p>
        </div>

        <button className="btn-primary no-print" onClick={exportPDF}>
          Export PDF
        </button>
      </div>

      <div
        className="panel add-event-form no-print"
        style={{ marginBottom: '40px' }}
      >
        <h3 style={{ marginBottom: '16px' }}>
          Append Note / Instruction
        </h3>

        <form
          onSubmit={handleAddEvent}
          style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'flex-start',
          }}
        >
          {user?.role === 'admin' && (
            <select
              style={{
                padding: '10px',
                borderRadius: '6px',
                border: '1px solid var(--border-color)',
              }}
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
            >
              <option value="manual">Manual Log</option>
              <option value="instruction">
                Admin Instruction
              </option>
            </select>
          )}

          <select
            style={{
              padding: '10px',
              borderRadius: '6px',
              border: '1px solid var(--border-color)',
              maxWidth: '160px',
            }}
            value={taggedUserId}
            onChange={(e) => setTaggedUserId(e.target.value)}
          >
            <option value="">Tag Nobody</option>

            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                @{emp.name}
              </option>
            ))}
          </select>

          <textarea
            style={{ flex: 1, margin: 0 }}
            rows={2}
            value={newContent}
            onChange={(e) => setNewContent(e.target.value)}
            required
            placeholder="Type notes or commands here..."
          />

          <button
            type="submit"
            className="btn-primary"
            style={{ padding: '12px 24px' }}
          >
            Add
          </button>
        </form>
      </div>

      <h2>Incident Timeline</h2>

      <div className="timeline-container">
        {events.length === 0 && (
          <p style={{ color: 'var(--text-muted)' }}>
            No logs captured yet.
          </p>
        )}

        {events.map((ev) => (
          <div key={ev.id} className="timeline-event">
            <div className={`timeline-dot ${ev.type}`}></div>

            <div className="timeline-content">

              <div className="event-meta">
                <div>
                  <span
                    className="event-type"
                    style={{
                      color: `var(--${
                        ev.type === 'log'
                          ? 'danger'
                          : ev.type === 'chat'
                          ? 'warning'
                          : ev.type === 'instruction'
                          ? 'success'
                          : 'primary'
                      })`,
                    }}
                  >
                    {ev.type}
                  </span>

                  <span style={{ margin: '0 8px' }}>•</span>

                  <span>
                    {format(
                      new Date(ev.timestamp),
                      'MMM dd, HH:mm:ss'
                    )}
                  </span>

                  {ev.user_name ? (
                    <span style={{ marginLeft: '8px' }}>
                      by {ev.user_name}
                    </span>
                  ) : (
                    <span
                      style={{
                        marginLeft: '8px',
                        fontStyle: 'italic',
                      }}
                    >
                      (Automated)
                    </span>
                  )}
                </div>

                <button
                  className="edit-btn"
                  onClick={() => {
                    setEditingId(ev.id);
                    setEditContent(ev.content);
                  }}
                >
                  Edit
                </button>
              </div>

              {editingId === ev.id ? (
                <div style={{ marginTop: '8px' }}>
                  <textarea
                    value={editContent}
                    onChange={(e) =>
                      setEditContent(e.target.value)
                    }
                    rows={3}
                    style={{ marginBottom: '8px' }}
                  />

                  <div
                    style={{
                      display: 'flex',
                      gap: '8px',
                    }}
                  >
                    <button
                      className="btn-primary"
                      onClick={() => saveEdit(ev.id)}
                    >
                      Save
                    </button>

                    <button
                      className="btn-primary"
                      style={{
                        background: 'var(--border-color)',
                        color: 'var(--text-main)',
                      }}
                      onClick={() => setEditingId(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="event-text">
                  <ReactMarkdown>{ev.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default IncidentView;