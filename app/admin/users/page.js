'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAuth, authFetch } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

const EMPTY_FORM = { name:'', email:'', password:'', role:'seller' };

export default function AdminUsers() {
  const { token, user: me } = useAuth();
  const { show } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const fetch_ = authFetch(token);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch_('/api/users');
      const data = await res.json();
      setUsers(data.users || []);
    } catch { show('Failed to load users', 'error'); }
    finally { setLoading(false); }
  }, [token]);

  useEffect(() => { load(); }, [load]);

  async function handleCreate(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch_('/api/users', { method:'POST', body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      show('User created!', 'success');
      setShowModal(false);
      setForm(EMPTY_FORM);
      load();
    } catch (err) { show(err.message, 'error'); }
    finally { setSaving(false); }
  }

  async function handleDeactivate(id) {
    if (!confirm('Deactivate this user?')) return;
    try {
      const res = await fetch_(`/api/users/${id}`, { method:'DELETE' });
      if (!res.ok) throw new Error();
      show('User deactivated', 'success');
      load();
    } catch { show('Failed to deactivate user', 'error'); }
  }

  async function toggleActive(u) {
    try {
      const res = await fetch_(`/api/users/${u._id}`, { method:'PATCH', body: JSON.stringify({ isActive: !u.isActive }) });
      if (!res.ok) throw new Error();
      show(`User ${!u.isActive ? 'activated' : 'deactivated'}`, 'success');
      load();
    } catch { show('Failed to update user', 'error'); }
  }

  return (
    <>
      <div className="top-header">
        <div className="page-title">👥 Users</div>
        <div className="header-actions">
          <button id="create-user-btn" className="btn btn-primary" onClick={() => { setForm(EMPTY_FORM); setShowModal(true); }}>
            + New User
          </button>
        </div>
      </div>

      <div className="page-body">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6}><div className="loading-overlay"><div className="loading-spinner"/></div></td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={6}><div className="empty-state"><div className="empty-state-icon">👥</div><h3>No users</h3></div></td></tr>
              ) : users.map(u => (
                <tr key={u._id} style={{opacity: u.isActive ? 1 : 0.55}}>
                  <td>
                    <div style={{display:'flex',alignItems:'center',gap:10}}>
                      <div className="user-avatar" style={{width:30,height:30,fontSize:'0.75rem'}}>{u.name?.[0]?.toUpperCase()}</div>
                      <span style={{fontWeight:600,fontSize:'0.875rem'}}>{u.name}</span>
                      {u._id === me?._id && <span className="badge badge-confirmed" style={{fontSize:'0.65rem'}}>You</span>}
                    </div>
                  </td>
                  <td className="text-sm">{u.email}</td>
                  <td><span className={`badge badge-${u.role}`}>{u.role}</span></td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-confirmed' : 'badge-cancelled'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="text-xs text-muted">{new Date(u.createdAt).toLocaleDateString('en-IN')}</td>
                  <td>
                    {u._id !== me?._id && (
                      <button className={`btn btn-sm ${u.isActive ? 'btn-danger' : 'btn-secondary'}`}
                        onClick={() => toggleActive(u)}>
                        {u.isActive ? '🚫 Deactivate' : '✅ Activate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 className="modal-title">➕ Create User</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required placeholder="John Doe" />
                </div>
                <div className="form-group">
                  <label className="form-label">Email *</label>
                  <input className="form-control" type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required placeholder="john@example.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Password *</label>
                  <input className="form-control" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required placeholder="Min 6 characters" minLength={6} />
                </div>
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-control form-select" value={form.role} onChange={e=>setForm({...form,role:e.target.value})}>
                    <option value="seller">Seller</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><span className="loading-spinner" style={{width:14,height:14}}/> Creating…</> : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
