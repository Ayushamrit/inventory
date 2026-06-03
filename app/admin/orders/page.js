'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAuth, authFetch } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { formatINR, formatQty, UNITS } from '@/lib/units';

const STATUS_OPTIONS = ['pending','confirmed','processing','shipped','delivered','cancelled'];
const STATUS_COLORS = {
  pending:'badge-pending', confirmed:'badge-confirmed', processing:'badge-processing',
  shipped:'badge-shipped', delivered:'badge-delivered', cancelled:'badge-cancelled',
};

export default function AdminOrders() {
  const { token } = useAuth();
  const { show } = useToast();
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filterStatus, setFilterStatus] = useState('');
  const [filterType, setFilterType] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetch_ = authFetch(token);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit:15 });
      if (filterStatus) params.set('status', filterStatus);
      if (filterType) params.set('type', filterType);
      const res = await fetch_(`/api/orders?${params}`);
      const data = await res.json();
      setOrders(data.orders || []);
      setTotal(data.total || 0);
    } catch { show('Failed to load orders', 'error'); }
    finally { setLoading(false); }
  }, [token, page, filterStatus, filterType]);

  useEffect(() => { load(); }, [load]);

  async function openDetail(id) {
    setDetailLoading(true);
    setSelected(null);
    try {
      const res = await fetch_(`/api/orders/${id}`);
      const data = await res.json();
      setSelected(data.order);
    } catch { show('Failed to load order detail', 'error'); }
    finally { setDetailLoading(false); }
  }

  async function updateStatus(id, status) {
    try {
      const res = await fetch_(`/api/orders/${id}`, { method:'PATCH', body: JSON.stringify({ status }) });
      if (!res.ok) throw new Error();
      show('Status updated!', 'success');
      load();
      if (selected?._id === id) setSelected(s => ({ ...s, status }));
    } catch { show('Failed to update status', 'error'); }
  }

  const pages = Math.ceil(total / 15);

  return (
    <>
      <div className="top-header">
        <div className="page-title">🛒 Orders & Quotations</div>
        <div className="header-actions">
          <span className="text-sm text-muted">{total} total</span>
        </div>
      </div>

      <div className="page-body">
        <div className="filter-bar">
          <select className="filter-select" value={filterType} onChange={e=>{setFilterType(e.target.value);setPage(1);}}>
            <option value="">All Types</option>
            <option value="order">Orders</option>
            <option value="quotation">Quotations</option>
          </select>
          <select className="filter-select" value={filterStatus} onChange={e=>{setFilterStatus(e.target.value);setPage(1);}}>
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s}</option>)}
          </select>
        </div>

        <div style={{display:'grid', gridTemplateColumns: selected ? '1fr 380px' : '1fr', gap:20}}>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Type</th>
                  <th>Placed By</th>
                  <th>Items</th>
                  <th>Total (INR)</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={8}><div className="loading-overlay"><div className="loading-spinner"/></div></td></tr>
                ) : orders.length === 0 ? (
                  <tr><td colSpan={8}><div className="empty-state"><div className="empty-state-icon">📋</div><h3>No orders found</h3></div></td></tr>
                ) : orders.map(o => (
                  <tr key={o._id} style={{cursor:'pointer',background: selected?._id===o._id ? 'var(--bg-card-hover)':''}}
                      onClick={() => openDetail(o._id)}>
                    <td><span className="mono text-sm font-bold">{o.orderNumber}</span></td>
                    <td><span className={`badge badge-${o.type}`}>{o.type}</span></td>
                    <td className="text-sm">{o.placedBy?.name}</td>
                    <td className="text-sm">{o.items?.length}</td>
                    <td className="text-sm font-bold text-primary-color">{formatINR(o.subtotal)}</td>
                    <td>
                      <select className="status-select" value={o.status}
                        onClick={e => e.stopPropagation()}
                        onChange={e => updateStatus(o._id, e.target.value)}>
                        {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td className="text-xs text-muted">{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={e=>{e.stopPropagation();openDetail(o._id);}}>👁️</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Detail Panel */}
          {(selected || detailLoading) && (
            <div className="card" style={{height:'fit-content',position:'sticky',top:'calc(var(--header-h) + 16px)'}}>
              <div className="card-header">
                <h4>Order Detail</h4>
                <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
              </div>
              {detailLoading ? <div className="loading-overlay"><div className="loading-spinner"/></div> : selected && (
                <div className="card-body">
                  <div style={{marginBottom:14}}>
                    <div className="order-number">{selected.orderNumber}</div>
                    <div style={{display:'flex',gap:8,marginTop:6}}>
                      <span className={`badge badge-${selected.type}`}>{selected.type}</span>
                      <span className={`badge ${STATUS_COLORS[selected.status]}`}>{selected.status}</span>
                    </div>
                  </div>
                  <div style={{fontSize:'0.8rem',color:'var(--text-secondary)',marginBottom:14}}>
                    <div>👤 <strong>{selected.placedBy?.name}</strong> ({selected.placedBy?.email})</div>
                    <div className="mt-1">📅 {new Date(selected.createdAt).toLocaleString('en-IN')}</div>
                    {selected.notes && <div className="mt-1">📝 {selected.notes}</div>}
                  </div>

                  <div style={{borderTop:'1px solid var(--border)', paddingTop:12}}>
                    <div className="text-xs text-muted font-bold" style={{marginBottom:8}}>ORDER ITEMS</div>
                    {selected.items?.map((item, i) => (
                      <div key={i} style={{
                        background:'var(--bg-input)', borderRadius:'var(--radius-sm)',
                        padding:'10px 12px', marginBottom:8
                      }}>
                        <div style={{fontWeight:600,fontSize:'0.82rem'}}>{item.productSnapshot?.name}</div>
                        <div className="mono text-xs text-muted mt-1">{item.productSnapshot?.sku}</div>
                        <div style={{display:'flex',justifyContent:'space-between',marginTop:6,fontSize:'0.8rem'}}>
                          <div>
                            <span className="text-secondary">Qty: </span>
                            <strong>{formatQty(item.orderedQty, item.orderedUnit)}</strong>
                          </div>
                          <div>
                            <span className="text-secondary">Base: </span>
                            <span className="mono">{parseFloat(item.baseQty).toFixed(2)} {item.productSnapshot?.baseUnit}</span>
                          </div>
                        </div>
                        <div style={{display:'flex',justifyContent:'space-between',marginTop:4,fontSize:'0.8rem'}}>
                          <div>
                            <span className="text-secondary">Rate: </span>
                            <strong>{formatINR(item.unitPrice)}/{item.orderedUnit}</strong>
                          </div>
                          <div className="text-primary-color font-bold">{formatINR(item.lineTotal)}</div>
                        </div>
                      </div>
                    ))}
                    <div style={{
                      display:'flex',justifyContent:'space-between',
                      padding:'10px 0',borderTop:'1px solid var(--border)',
                      fontWeight:800,fontSize:'0.95rem'
                    }}>
                      <span>Total</span>
                      <span style={{color:'var(--primary-light)'}}>{formatINR(selected.subtotal)}</span>
                    </div>
                  </div>

                  <div style={{marginTop:12}}>
                    <label className="form-label">Update Status</label>
                    <select className="form-control form-select" value={selected.status}
                      onChange={e => updateStatus(selected._id, e.target.value)}>
                      {STATUS_OPTIONS.map(s=><option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {pages > 1 && (
          <div className="pagination">
            <button className="page-btn" onClick={() => setPage(p => Math.max(1,p-1))} disabled={page===1}>←</button>
            {Array.from({length:pages},(_,i)=>i+1).map(p => (
              <button key={p} className={`page-btn ${p===page?'active':''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" onClick={() => setPage(p => Math.min(pages,p+1))} disabled={page===pages}>→</button>
          </div>
        )}
      </div>
    </>
  );
}
