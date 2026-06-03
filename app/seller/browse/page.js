'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useAuth, authFetch } from '@/context/AuthContext';
import { useCart } from '@/context/CartContext';
import { useToast } from '@/components/Toast';
import { UNITS, getUnitsForDimension, formatINR, pricePerUnit, toBaseQty, fromBaseQty, formatQty } from '@/lib/units';

const DIMENSIONS = ['weight', 'volume', 'count'];
const CATEGORIES = ['APIs', 'Excipients', 'Solvents', 'Finished Goods', 'Packaging', 'General'];

function ProductCard({ product, onAddToCart, inCart }) {
  const [hovered, setHovered] = useState(false);
  const units = getUnitsForDimension(product.dimension);
  const basePrice = parseFloat(product.basePrice);

  return (
    <div
      className="product-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="product-card-header">
        <div>
          <div className="product-category">{product.category}</div>
          <div className="product-name">{product.name}</div>
          <div className="product-sku">{product.sku}</div>
        </div>
        <span className={`badge badge-${product.dimension}`}>{product.dimension}</span>
      </div>

      {product.description && (
        <div className="product-desc">{product.description.slice(0, 80)}{product.description.length > 80 ? '…' : ''}</div>
      )}

      <div className="product-price-block">
        <div className="product-price">{formatINR(basePrice)}</div>
        <div className="product-price-unit">per {product.baseUnit}</div>
        {/* Show conversion for convenience */}
        {units.filter(u => u.key !== product.baseUnit).map(u => (
          <div key={u.key} className="text-xs text-muted mt-1">
            = {formatINR(pricePerUnit(basePrice, u.key))} / {u.symbol}
          </div>
        ))}
      </div>

      <div className="product-stock">
        Stock: <strong>{fromBaseQty(product.stockQuantity, units.find(u=>u.toBase >= 1000)?.key || product.baseUnit).toLocaleString('en-IN', {maximumFractionDigits:3})} {units.find(u=>u.toBase >= 1000)?.symbol || product.baseUnit}</strong>
      </div>

      <button
        id={`add-cart-${product._id}`}
        className={`btn w-full ${inCart ? 'btn-secondary' : 'btn-primary'}`}
        onClick={() => onAddToCart(product)}
        disabled={inCart}
      >
        {inCart ? '✓ In Cart' : '+ Add to Cart'}
      </button>
    </div>
  );
}

function CartSidebar({ open, onClose }) {
  const { items, removeItem, updateItem, clearCart, cartTotal } = useCart();
  const { token } = useAuth();
  const { show } = useToast();
  const [placing, setPlacing] = useState(false);
  const [orderType, setOrderType] = useState('order');
  const [notes, setNotes] = useState('');

  async function placeOrder() {
    if (items.length === 0) return;
    setPlacing(true);
    try {
      const body = {
        type: orderType,
        notes,
        items: items.map(i => ({
          productId: i.product._id,
          orderedUnit: i.unit,
          orderedQty: parseFloat(i.qty),
        })),
      };
      const res = await authFetch(token)('/api/orders', { method: 'POST', body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      show(`${orderType === 'quotation' ? 'Quotation' : 'Order'} ${data.order.orderNumber} placed!`, 'success');
      clearCart();
      onClose();
    } catch (err) {
      show(err.message || 'Failed to place order', 'error');
    } finally {
      setPlacing(false);
    }
  }

  return (
    <>
      {open && <div onClick={onClose} style={{ position:'fixed',inset:0,background:'rgba(0,0,0,0.5)',zIndex:199,backdropFilter:'blur(2px)' }} />}
      <div className={`cart-sidebar ${open ? 'open' : ''}`}>
        <div className="cart-header">
          <h3 style={{ fontSize:'1rem', fontWeight:700 }}>🛒 Cart <span style={{ color:'var(--primary-light)' }}>({items.length})</span></h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        {items.length === 0 ? (
          <div className="empty-state" style={{ flex:1 }}>
            <div className="empty-state-icon">🛒</div>
            <p>Your cart is empty</p>
          </div>
        ) : (
          <div className="cart-items">
            {items.map(item => {
              const units = getUnitsForDimension(item.product.dimension);
              const baseQ = toBaseQty(item.qty, item.unit);
              const total = baseQ * parseFloat(item.product.basePrice);
              const unitP = pricePerUnit(parseFloat(item.product.basePrice), item.unit);

              return (
                <div key={item.product._id} className="cart-item">
                  <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:8 }}>
                    <div className="cart-item-name" style={{ flex:1 }}>{item.product.name}</div>
                    <button className="cart-item-remove" onClick={() => removeItem(item.product._id)}>✕</button>
                  </div>

                  <div className="cart-item-controls">
                    <input
                      type="number" min="0.001" step="any"
                      className="form-control qty-input"
                      value={item.qty}
                      onChange={e => updateItem(item.product._id, { qty: e.target.value })}
                    />
                    <select
                      className="form-control form-select unit-select"
                      value={item.unit}
                      onChange={e => updateItem(item.product._id, { unit: e.target.value })}
                    >
                      {units.map(u => <option key={u.key} value={u.key}>{u.symbol}</option>)}
                    </select>
                  </div>

                  <div className="cart-item-price">
                    <div className="text-xs text-muted">{formatINR(unitP)}/{item.unit} × {item.qty} {item.unit}</div>
                    <div style={{ fontSize:'0.95rem', fontWeight:800, color:'var(--primary-light)' }}>{formatINR(isNaN(total) ? 0 : total)}</div>
                    <div className="text-xs text-muted mono">≡ {parseFloat(baseQ).toFixed(4)} {item.product.baseUnit} (base)</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="cart-footer">
          {items.length > 0 && (
            <>
              <div className="cart-total">
                <span className="cart-total-label">Subtotal</span>
                <span className="cart-total-value">{formatINR(cartTotal)}</span>
              </div>

              <div style={{ marginBottom:12 }}>
                <label className="form-label">Order Type</label>
                <div style={{ display:'flex', gap:8 }}>
                  {['order','quotation'].map(t => (
                    <button key={t} onClick={() => setOrderType(t)}
                      className={`btn btn-sm w-full ${orderType===t ? 'btn-primary' : 'btn-secondary'}`}>
                      {t === 'order' ? '📦 Order' : '📄 Quotation'}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom:12 }}>
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-control" rows={2} value={notes}
                  onChange={e => setNotes(e.target.value)} placeholder="Any special instructions…" style={{ fontSize:'0.8rem' }} />
              </div>

              <button id="place-order-btn" className="btn btn-primary w-full btn-lg" onClick={placeOrder} disabled={placing}>
                {placing
                  ? <><span className="loading-spinner" style={{width:16,height:16}} /> Placing…</>
                  : `🚀 Place ${orderType === 'quotation' ? 'Quotation' : 'Order'}`}
              </button>

              <button className="btn btn-secondary w-full btn-sm" style={{marginTop:8}} onClick={clearCart}>
                Clear Cart
              </button>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default function SellerBrowse() {
  const { token } = useAuth();
  const { addItem, cartCount, items } = useCart();
  const { show } = useToast();
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [filterDim, setFilterDim] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [loading, setLoading] = useState(true);
  const [cartOpen, setCartOpen] = useState(false);
  const searchRef = useRef(null);

  const load = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 12, search });
      if (filterDim) params.set('dimension', filterDim);
      if (filterCat) params.set('category', filterCat);
      const res = await authFetch(token)(`/api/products?${params}`);
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.total || 0);
    } catch { show('Failed to load products', 'error'); }
    finally { setLoading(false); }
  }, [token, page, search, filterDim, filterCat]);

  useEffect(() => { load(); }, [load]);

  // debounce search
  const searchTimeout = useRef(null);
  function handleSearch(val) {
    clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => { setSearch(val); setPage(1); }, 400);
  }

  const cartIds = new Set(items.map(i => i.product._id));
  const pages = Math.ceil(total / 12);

  return (
    <>
      <div className="top-header">
        <div className="page-title">🔍 Browse Products</div>
        <div className="header-actions">
          <span className="text-sm text-muted">{total} products</span>
          <div className="cart-btn-wrap">
            <button id="cart-toggle-btn" className="btn btn-secondary" onClick={() => setCartOpen(o => !o)}>
              🛒 Cart
            </button>
            {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
          </div>
        </div>
      </div>

      <div className="page-body">
        <div className="filter-bar">
          <div className="search-box" style={{ flex:2 }}>
            <span className="search-icon">🔍</span>
            <input
              id="product-search"
              ref={searchRef}
              placeholder="Search products, SKU, category…"
              onChange={e => handleSearch(e.target.value)}
            />
          </div>
          <select className="filter-select" value={filterDim} onChange={e => { setFilterDim(e.target.value); setPage(1); }}>
            <option value="">All Dimensions</option>
            {DIMENSIONS.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
          <select className="filter-select" value={filterCat} onChange={e => { setFilterCat(e.target.value); setPage(1); }}>
            <option value="">All Categories</option>
            {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="loading-overlay"><div className="loading-spinner" /></div>
        ) : products.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📦</div>
            <h3>No products found</h3>
            <p>Try adjusting your search or filters</p>
          </div>
        ) : (
          <div className="products-grid">
            {products.map(p => (
              <ProductCard
                key={p._id}
                product={p}
                inCart={cartIds.has(p._id)}
                onAddToCart={prod => { addItem(prod); show(`${prod.name} added to cart`, 'success'); }}
              />
            ))}
          </div>
        )}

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

      <CartSidebar open={cartOpen} onClose={() => setCartOpen(false)} />
    </>
  );
}
