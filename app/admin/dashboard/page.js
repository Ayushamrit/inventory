'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth, authFetch } from '@/context/AuthContext';

function StatCard({ icon, label, value, color }) {
  return (
    <div className={`stat-card ${color}`}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value ?? <span className="loading-spinner" style={{width:20,height:20}} />}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

const STATUS_COLORS = {
  pending:'badge-pending', confirmed:'badge-confirmed', processing:'badge-processing',
  shipped:'badge-shipped', delivered:'badge-delivered', cancelled:'badge-cancelled',
};

export default function AdminDashboard() {
  const { token } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    authFetch(token)('/api/dashboard')
      .then(r => r.json())
      .then(d => setStats(d))
      .catch(() => setError('Failed to load dashboard'));
  }, [token]);

  return (
    <>
      <div className="top-header">
        <div className="page-title">📊 Dashboard</div>
        <div className="header-actions">
          <span className="text-sm text-muted">Welcome back, Admin</span>
        </div>
      </div>
      <div className="page-body">
        {error && <div className="auth-error">{error}</div>}

        <div className="stats-grid">
          <StatCard icon="📦" label="Active Products"  value={stats?.totalProducts}  color="primary" />
          <StatCard icon="👥" label="Total Users"      value={stats?.totalUsers}     color="accent"  />
          <StatCard icon="🛒" label="Total Orders"     value={stats?.totalOrders}    color="success" />
          <StatCard icon="⏳" label="Pending Orders"   value={stats?.pendingOrders}  color="warning" />
        </div>

        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20 }}>
          {/* Recent Orders */}
          <div className="card">
            <div className="card-header">
              <h3>Recent Orders</h3>
              <Link href="/admin/orders" className="btn btn-secondary btn-sm">View All →</Link>
            </div>
            <div style={{ overflowX:'auto' }}>
              {!stats ? (
                <div className="loading-overlay"><div className="loading-spinner" /></div>
              ) : stats.recentOrders?.length === 0 ? (
                <div className="empty-state" style={{padding:32}}>
                  <div className="empty-state-icon">📋</div>
                  <p>No orders yet</p>
                </div>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Order #</th>
                      <th>Type</th>
                      <th>Placed By</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.recentOrders?.map(o => (
                      <tr key={o._id}>
                        <td><span className="mono text-sm">{o.orderNumber}</span></td>
                        <td><span className={`badge badge-${o.type}`}>{o.type}</span></td>
                        <td className="text-sm">{o.placedBy?.name || 'N/A'}</td>
                        <td><span className={`badge ${STATUS_COLORS[o.status]}`}>{o.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div className="card">
            <div className="card-header"><h3>Quick Actions</h3></div>
            <div className="card-body" style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {[
                { href:'/admin/products', icon:'➕', label:'Add New Product', desc:'Create a product with pricing & stock' },
                { href:'/admin/orders',   icon:'📋', label:'Review Orders',   desc:'View and update order statuses' },
                { href:'/admin/users',    icon:'👤', label:'Manage Users',    desc:'Create or deactivate seller accounts' },
              ].map(a => (
                <Link key={a.href} href={a.href} style={{
                  display:'flex', alignItems:'center', gap:14,
                  padding:'14px 16px', background:'var(--bg-input)',
                  borderRadius:'var(--radius)', border:'1px solid var(--border)',
                  transition:'all var(--transition)'
                }}
                onMouseEnter={e => e.currentTarget.style.borderColor='var(--primary)'}
                onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
                >
                  <span style={{fontSize:'1.5rem'}}>{a.icon}</span>
                  <div>
                    <div style={{fontWeight:600, fontSize:'0.875rem'}}>{a.label}</div>
                    <div className="text-xs text-muted mt-1">{a.desc}</div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
