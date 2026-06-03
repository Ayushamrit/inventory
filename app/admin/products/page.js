'use client';
import { useEffect, useState, useCallback } from 'react';
import { useAuth, authFetch } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { UNITS, BASE_UNITS, formatINR, fromBaseQty } from '@/lib/units';

const DIMENSIONS = ['weight', 'volume', 'count'];
const CATEGORIES = ['APIs', 'Excipients', 'Solvents', 'Finished Goods', 'Packaging', 'General'];

const EMPTY_FORM = {
  name:'', sku:'', category:'General', description:'',
  dimension:'weight', basePrice:'', stockQuantity:'', minOrderQty:'1',
};

export default function AdminProducts() {
  const { token } = useAuth();
  const { show } = useToast();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterDim, setFilterDim] = useState('');
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [showInactive, setShowInactive] = useState(false);

  const fetch_ = useCallback(authFetch(token), [token]);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit:15, search, showInactive });
      if (filterDim) params.set('dimension', filterDim);
      const res = await fetch_(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch { show('Failed to load products', 'error'); }
    finally { setLoading(false); }
  }, [token, page, search, filterDim, showInactive]);

  useEffect(() => { load(); }, [load]);

  function openCreate() { setEditProduct(null); setForm(EMPTY_FORM); setShowModal(true); }
  function openEdit(p) {
    setEditProduct(p);
    setForm({
      name: p.name, sku: p.sku, category: p.category, description: p.description,
      dimension: p.dimension, basePrice: String(p.basePrice),
      stockQuantity: String(p.stockQuantity), minOrderQty: String(p.minOrderQty),
    });
    setShowModal(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const body = { ...form, basePrice: parseFloat(form.basePrice), stockQuantity: parseFloat(form.stockQuantity||0), minOrderQty: parseFloat(form.minOrderQty||1) };
      const url = editProduct ? `/api/products/${editProduct._id}` : '/api/products';
      const method = editProduct ? 'PUT' : 'POST';
      const res = await fetch_(url, { method, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      show(editProduct ? 'Product updated!' : 'Product created!', 'success');
      setShowModal(false);
      load();
    } catch (err) { show(err.message, 'error'); }
    finally { setSaving(false); }
  }

  async function handleDelete(id) {
    if (!confirm('Deactivate this product?')) return;
    try {
      const res = await fetch_(`/api/products/${id}`, { method:'DELETE' });
      if (!res.ok) throw new Error('Failed');
      show('Product deactivated', 'success');
      load();
    } catch { show('Failed to deactivate product', 'error'); }
  }

  const pages = Math.ceil(total / 15);

  // Display stock in a human-friendly unit
  function displayStock(p) {
    const dim = p.dimension;
    const largeUnit = dim === 'weight' ? 'kg' : dim === 'volume' ? 'L' : 'unit';
    const qty = fromBaseQty(p.stockQuantity, largeUnit);
    return `${qty.toLocaleString('en-IN', {maximumFractionDigits:3})} ${largeUnit}`;
  }

  return (
    <>
      <div className="top-header">
        <div className="page-title">📦 Products</div>
        <div className="header-actions">
          <span className="text-sm text-muted">{total} total</span>
          <button id="create-product-btn" className="btn btn-primary" onClick={openCreate}>+ New Product</button>
        </div>
      </div>

      <div className="page-body">
        <div className="filter-bar">
          <div className="search-box">
            <span className="search-icon">🔍</span>
            <input id="product-search" placeholder="Search by name, SKU, category…" value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <select className="filter-select" value={filterDim} onChange={e => { setFilterDim(e.target.value); setPage(1); }}>
            <option value="">All Dimensions</option>
            {DIMENSIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <label style={{display:'flex',alignItems:'center',gap:6,fontSize:'0.82rem',color:'var(--text-secondary)',cursor:'pointer'}}>
            <input type="checkbox" checked={showInactive} onChange={e => setShowInactive(e.target.checked)} />
            Show inactive
          </label>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Product</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Dimension</th>
                <th>Base Price</th>
                <th>Stock</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8}><div className="loading-overlay"><div className="loading-spinner" /></div></td></tr>
              ) : products.length === 0 ? (
                <tr><td colSpan={8}><div className="empty-state"><div className="empty-state-icon">📦</div><h3>No products found</h3></div></td></tr>
              ) : products.map(p => (
                <tr key={p._id} style={{opacity: p.isActive ? 1 : 0.5}}>
                  <td>
                    <div style={{fontWeight:600}}>{p.name}</div>
                    <div className="text-xs text-muted mt-1">{p.description?.slice(0,60)}</div>
                  </td>
                  <td><span className="mono text-sm">{p.sku}</span></td>
                  <td><span className="text-sm">{p.category}</span></td>
                  <td><span className={`badge badge-${p.dimension}`}>{p.dimension}</span></td>
                  <td>
                    <div className="text-sm font-bold text-primary-color">{formatINR(p.basePrice)}/{p.baseUnit}</div>
                  </td>
                  <td className="text-sm">{displayStock(p)}</td>
                  <td>
                    <span className={`badge ${p.isActive ? 'badge-confirmed' : 'badge-cancelled'}`}>
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{display:'flex',gap:6}}>
                      <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>✏️ Edit</button>
                      {p.isActive && <button className="btn btn-danger btn-sm" onClick={() => handleDelete(p._id)}>🗑️</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pages > 1 && (
          <div className="pagination">
            <button className="page-btn" onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1}>←</button>
            {Array.from({length:pages},(_,i)=>i+1).map(p => (
              <button key={p} className={`page-btn ${p===page?'active':''}`} onClick={() => setPage(p)}>{p}</button>
            ))}
            <button className="page-btn" onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page===pages}>→</button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target===e.currentTarget && setShowModal(false)}>
          <div className="modal modal-lg">
            <div className="modal-header">
              <h3 className="modal-title">{editProduct ? '✏️ Edit Product' : '➕ New Product'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSave}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Product Name *</label>
                    <input className="form-control" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} required placeholder="e.g. Paracetamol API" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SKU *</label>
                    <input className="form-control mono" value={form.sku} onChange={e=>setForm({...form,sku:e.target.value.toUpperCase()})} required placeholder="PARA-API-001" />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-control form-select" value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Dimension *</label>
                    <select className="form-control form-select" value={form.dimension} onChange={e=>setForm({...form,dimension:e.target.value})} disabled={!!editProduct}>
                      {DIMENSIONS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" rows={2} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Product details…" />
                </div>
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Base Price (INR/{BASE_UNITS[form.dimension]}) *</label>
                    <input className="form-control" type="number" step="any" min="0" value={form.basePrice} onChange={e=>setForm({...form,basePrice:e.target.value})} required placeholder="e.g. 2.5" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Stock ({BASE_UNITS[form.dimension]})</label>
                    <input className="form-control" type="number" step="any" min="0" value={form.stockQuantity} onChange={e=>setForm({...form,stockQuantity:e.target.value})} placeholder="0" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min Order ({BASE_UNITS[form.dimension]})</label>
                    <input className="form-control" type="number" step="any" min="0" value={form.minOrderQty} onChange={e=>setForm({...form,minOrderQty:e.target.value})} placeholder="1" />
                  </div>
                </div>
                <div className="unit-info-box">
                  <span>📐 Internal storage unit: <strong>{BASE_UNITS[form.dimension]}</strong> — all quantities stored in this base unit</span>
                  {form.basePrice && form.dimension === 'weight' && (
                    <span>💡 {formatINR(parseFloat(form.basePrice||0))}/g = <strong>{formatINR(parseFloat(form.basePrice||0)*1000)}/kg</strong></span>
                  )}
                  {form.basePrice && form.dimension === 'volume' && (
                    <span>💡 {formatINR(parseFloat(form.basePrice||0))}/mL = <strong>{formatINR(parseFloat(form.basePrice||0)*1000)}/L</strong></span>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? <><span className="loading-spinner" style={{width:14,height:14}} /> Saving…</> : (editProduct ? 'Update Product' : 'Create Product')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
