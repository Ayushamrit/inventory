'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const ADMIN_NAV = [
  { href: '/admin/dashboard', icon: '📊', label: 'Dashboard' },
  { href: '/admin/products',  icon: '📦', label: 'Products' },
  { href: '/admin/orders',    icon: '🛒', label: 'Orders & Quotations' },
  { href: '/admin/users',     icon: '👥', label: 'Users' },
];

const SELLER_NAV = [
  { href: '/seller/browse',   icon: '🔍', label: 'Browse Products' },
  { href: '/seller/orders',   icon: '📋', label: 'My Orders' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const pathname = usePathname();

  if (!user) return null;

  const nav = user.role === 'admin' ? ADMIN_NAV : SELLER_NAV;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="brand">
          <div className="brand-icon">⚗️</div>
          <div>
            <div className="brand-name">AasaMedChem</div>
            <div className="brand-sub">Inventory System</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-label">
          {user.role === 'admin' ? 'Administration' : 'Seller Portal'}
        </div>
        {nav.map(item => (
          <Link
            key={item.href}
            href={item.href}
            className={`nav-link ${pathname.startsWith(item.href) ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="user-chip">
          <div className="user-avatar">{user.name?.[0]?.toUpperCase()}</div>
          <div className="user-info">
            <div className="user-name">{user.name}</div>
            <div className="user-role">{user.role}</div>
          </div>
          <button className="logout-btn" onClick={logout} title="Logout">⏻</button>
        </div>
      </div>
    </aside>
  );
}
