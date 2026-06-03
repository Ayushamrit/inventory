'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAuth, authFetch } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { formatINR, formatQty } from '@/lib/units';

const STATUS_COLORS = {
  pending:'badge-pending', confirmed:'badge-confirmed', processing:'badge-processing',
  shipped:'badge-shipped', delivered:'badge-delivered', cancelled:'badge-cancelled',
};

export default function SellerOrders() {
  const { token } = useAuth();
  const { show } = useToast();
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const fetch_ = authFetch(token);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 15 });
      if (filterType) params.set('type', filterType);
      if (filterStatus) params.set('status', filterStatus);
      const res = await fetch_(`/api/orders?${params}`);
      const data = await res.json();
      setOrders(data.orders || []);
      setTotal(data.total || 0);
    } catch { show('Failed to load orders', 'error'); }
    finally { setLoading(false); }
  }, [token, page, filterType, filterStatus]);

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

  const pages = Math.ceil(total / 15);

  return (
    <>
      <div className="top-header">
        <div className="page-title">📋 My Orders & Quotations</div>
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
            {['pending','confirmed','processing','shipped','delivered','cancelled'].map(s=>(
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        <div style={{ display:'grid', gridTemplateColumns: selected ? '1fr 400px' : '1fr', gap:20 }}>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Type</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={7}><div className="loading-overlay"><div className="loading-spinner"/></div></td></tr>
                ) : orders.length === 0 ? (
                  <tr><td colSpan={7}>
                    <div className="empty-state">
                      <div className="empty-state-icon">📋</div>
                      <h3>No orders yet</h3>
                      <p>Browse products and place your first order!</p>
                    </div>
                  </td></tr>
                ) : orders.map(o => (
                  <tr key={o._id}
                    style={{ cursor:'pointer', background: selected?._id===o._id ? 'var(--bg-card-hover)':'' }}
                    onClick={() => openDetail(o._id)}>
                    <td><span className="mono font-bold text-sm">{o.orderNumber}</span></td>
                    <td><span className={`badge badge-${o.type}`}>{o.type}</span></td>
                    <td className="text-sm">{o.items?.length} item{o.items?.length!==1?'s':''}</td>
                    <td className="text-sm font-bold text-primary-color">{formatINR(o.subtotal)}</td>
                    <td><span className={`badge ${STATUS_COLORS[o.status]}`}>{o.status}</span></td>
                    <td className="text-xs text-muted">{new Date(o.createdAt).toLocaleDateString('en-IN')}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={e=>{e.stopPropagation();openDetail(o._id);}}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Order Detail Panel */}
          {(selected || detailLoading) && (
            <div className="card" style={{ height:'fit-content', position:'sticky', top:'calc(var(--header-h) + 16px)' }}>
              <div className="card-header">
                <h4>Order Detail</h4>
                <button className="modal-close" onClick={() => setSelected(null)}>✕</button>
              </div>
              {detailLoading ? (
                <div className="loading-overlay"><div className="loading-spinner"/></div>
              ) : selected && (
                <div className="card-body">
                  {/* Header */}
                  <div style={{ marginBottom:16 }}>
                    <div className="order-number">{selected.orderNumber}</div>
                    <div style={{ display:'flex', gap:8, marginTop:8, flexWrap:'wrap' }}>
                      <span className={`badge badge-${selected.type}`}>{selected.type}</span>
                      <span className={`badge ${STATUS_COLORS[selected.status]}`}>{selected.status}</span>
                    </div>
                    <div className="text-xs text-muted" style={{ marginTop:8 }}>
                      📅 {new Date(selected.createdAt).toLocaleString('en-IN')}
                    </div>
                    {selected.notes && (
                      <div style={{ marginTop:8, padding:'8px 12px', background:'var(--bg-input)', borderRadius:'var(--radius-sm)', fontSize:'0.8rem', color:'var(--text-secondary)' }}>
                        📝 {selected.notes}
                      </div>
                    )}
                  </div>

                  {/* Items */}
                  <div style={{ borderTop:'1px solid var(--border)', paddingTop:14 }}>
                    <div className="text-xs text-muted font-bold" style={{ marginBottom:10, letterSpacing:'0.07em' }}>
                      ORDER ITEMS ({selected.items?.length})
                    </div>
                    {selected.items?.map((item, i) => (
                      <div key={i} style={{
                        background:'var(--bg-input)', borderRadius:'var(--radius)',
                        padding:'12px 14px', marginBottom:10, border:'1px solid var(--border)'
                      }}>
                        <div style={{ fontWeight:700, fontSize:'0.875rem' }}>{item.productSnapshot?.name}</div>
                        <div className="mono text-xs text-muted" style={{ marginBottom:8 }}>{item.productSnapshot?.sku} · {item.productSnapshot?.category}</div>

                        {/* Quantity conversion display */}
                        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6, fontSize:'0.78rem', marginBottom:8 }}>
                          <div style={{ background:'var(--bg-card)', borderRadius:6, padding:'6px 8px' }}>
                            <div className="text-muted">Ordered</div>
                            <div style={{ fontWeight:700, color:'var(--text-primary)' }}>
                              {formatQty(item.orderedQty, item.orderedUnit)}
                            </div>
                          </div>
                          <div style={{ background:'var(--bg-card)', borderRadius:6, padding:'6px 8px' }}>
                            <div className="text-muted">Base qty</div>
                            <div style={{ fontWeight:700, fontFamily:'monospace', color:'var(--accent)' }}>
                              {parseFloat(item.baseQty).toFixed(4)} {item.productSnapshot?.baseUnit}
                            </div>
                          </div>
                        </div>

                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:'0.8rem' }}>
                          <span className="text-muted">
                            {formatINR(item.unitPrice)}/{item.orderedUnit}
                          </span>
                          <span style={{ fontWeight:800, color:'var(--primary-light)' }}>
                            {formatINR(item.lineTotal)}
                          </span>
                        </div>
                      </div>
                    ))}

                    {/* Total */}
                    <div style={{
                      display:'flex', justifyContent:'space-between', alignItems:'center',
                      padding:'12px 0', borderTop:'1px solid var(--border)',
                      fontWeight:800, fontSize:'1rem'
                    }}>
                      <span>Total</span>
                      <span style={{ color:'var(--primary-light)', fontSize:'1.15rem' }}>
                        {formatINR(selected.subtotal)}
                      </span>
                    </div>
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
