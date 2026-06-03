'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function LoginPage() {
  const { login, register } = useAuth();
  const router = useRouter();
  
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('seller'); // Default role for signup
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      let user;
      if (isLogin) {
        user = await login(email, password);
      } else {
        user = await register(name, email, password, role);
      }
      
      if (user.role === 'admin') router.push('/admin/dashboard');
      else router.push('/seller/browse');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function fillCredentials(roleToFill) {
    setIsLogin(true);
    if (roleToFill === 'admin') { setEmail('admin@aasamed.com'); setPassword('admin123'); }
    else { setEmail('seller@aasamed.com'); setPassword('seller123'); }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="brand-icon">⚗️</div>
          <div className="auth-title">AasaMedChem</div>
          <div className="auth-subtitle">Inventory & Order Management</div>
        </div>

        {/* Toggle Sign In / Sign Up */}
        <div style={{ display: 'flex', marginBottom: '24px', background: 'var(--bg-input)', borderRadius: 'var(--radius)', padding: '4px' }}>
          <button 
            type="button"
            className={`btn w-full ${isLogin ? 'btn-primary' : ''}`} 
            style={{ background: isLogin ? '' : 'transparent', border: 'none', color: isLogin ? '#fff' : 'var(--text-muted)' }}
            onClick={() => { setIsLogin(true); setError(''); setName(''); setEmail(''); setPassword(''); }}
          >
            Sign In
          </button>
          <button 
            type="button"
            className={`btn w-full ${!isLogin ? 'btn-primary' : ''}`} 
            style={{ background: !isLogin ? '' : 'transparent', border: 'none', color: !isLogin ? '#fff' : 'var(--text-muted)' }}
            onClick={() => { setIsLogin(false); setError(''); setName(''); setEmail(''); setPassword(''); }}
          >
            Sign Up
          </button>
        </div>

        {error && <div className="auth-error">⚠️ {error}</div>}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                id="name"
                type="text"
                className="form-control"
                placeholder="John Doe"
                value={name}
                onChange={e => setName(e.target.value)}
                required={!isLogin}
              />
            </div>
          )}

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input
              id="email"
              type="email"
              className="form-control"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              id="password"
              type="password"
              className="form-control"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              minLength={isLogin ? undefined : 6}
              autoComplete={isLogin ? "current-password" : "new-password"}
            />
          </div>

          {!isLogin && (
            <div className="form-group">
              <label className="form-label">Select Role</label>
              <select 
                className="form-control form-select" 
                value={role} 
                onChange={e => setRole(e.target.value)}
              >
                <option value="seller">Seller / User</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          )}

          <button id="auth-submit-btn" type="submit" className="btn btn-primary w-full btn-lg" disabled={loading} style={{ marginTop: '10px' }}>
            {loading ? (
              <><span className="loading-spinner" style={{width:16,height:16}} /> {isLogin ? 'Signing in…' : 'Creating account…'}</>
            ) : (
              isLogin ? '🔐 Sign In' : '✨ Create Account'
            )}
          </button>
        </form>

        {isLogin && (
          <div style={{ marginTop: 28, borderTop: '1px solid var(--border)', paddingTop: 20 }}>
            <p className="text-xs text-muted" style={{ textAlign:'center', marginBottom:12 }}>Quick fill demo credentials:</p>
            <div style={{ display:'flex', gap:8 }}>
              <button id="fill-admin" onClick={() => fillCredentials('admin')} className="btn btn-secondary w-full btn-sm">
                👑 Admin
              </button>
              <button id="fill-seller" onClick={() => fillCredentials('seller')} className="btn btn-secondary w-full btn-sm">
                🛍️ Seller
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
