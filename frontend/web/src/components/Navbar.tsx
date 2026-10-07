import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.js';
import {
  ShieldCheck,
  QrCode,
  PlusCircle,
  LayoutDashboard,
  LogOut,
  LogIn,
  Pill,
  ListFilter,
  History,
  Search,
  ClipboardList,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, isAdmin, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 40,
      background: 'rgba(10, 15, 29, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-subtle)',
    }}>
      <div className="container" style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        height: '70px',
      }}>
        {/* Brand Logo */}
        <Link to="/" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          textDecoration: 'none',
        }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #10b981 0%, #06b6d4 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 14px rgba(16, 185, 129, 0.3)',
          }}>
            <Pill color="#ffffff" size={24} />
          </div>
          <div>
            <div style={{
              fontFamily: 'var(--font-display)',
              fontSize: '1.25rem',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.02em',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}>
              MedVerify <span style={{ fontSize: '0.75rem', padding: '2px 6px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', borderRadius: '4px', border: '1px solid rgba(16, 185, 129, 0.4)' }}>PRO</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Barcode Authentication System
            </div>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isAdmin ? (
            <>
              <Link
                to="/admin/dashboard"
                className="btn btn-secondary"
                style={{
                  background: isActive('/admin/dashboard') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/admin/dashboard') ? 'var(--primary)' : undefined,
                  color: isActive('/admin/dashboard') ? '#34d399' : undefined,
                }}
              >
                <LayoutDashboard size={18} />
                Dashboard
              </Link>
              <Link
                to="/admin/medicines"
                className="btn btn-secondary"
                style={{
                  background: isActive('/admin/medicines') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/admin/medicines') ? 'var(--primary)' : undefined,
                  color: isActive('/admin/medicines') ? '#34d399' : undefined,
                }}
              >
                <ListFilter size={18} />
                Manage
              </Link>
              <Link
                to="/medicines"
                className="btn btn-secondary"
                style={{
                  background: isActive('/medicines') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/medicines') ? 'var(--primary)' : undefined,
                  color: isActive('/medicines') ? '#34d399' : undefined,
                }}
              >
                <Search size={17} />
                Search
              </Link>
              <Link
                to="/admin/medicines/new"
                className="btn btn-primary"
              >
                <PlusCircle size={18} />
                Add Medicine
              </Link>
              <Link
                to="/admin/audit-logs"
                className="btn btn-secondary"
                style={{
                  background: isActive('/admin/audit-logs') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/admin/audit-logs') ? 'var(--primary)' : undefined,
                  color: isActive('/admin/audit-logs') ? '#34d399' : undefined,
                }}
              >
                <ClipboardList size={17} />
                Audit Logs
              </Link>
              <Link
                to="/history"
                className="btn btn-secondary"
                style={{
                  background: isActive('/history') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/history') ? 'var(--primary)' : undefined,
                  color: isActive('/history') ? '#34d399' : undefined,
                }}
              >
                <History size={17} />
                Scan History
              </Link>
            </>
          ) : (
            <>
              <Link
                to="/scanner"
                className="btn btn-primary"
              >
                <QrCode size={18} />
                Medicine Scanner
              </Link>
              <Link
                to="/medicines"
                className="btn btn-secondary"
                style={{
                  background: isActive('/medicines') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/medicines') ? 'var(--primary)' : undefined,
                  color: isActive('/medicines') ? '#34d399' : undefined,
                }}
              >
                <Search size={17} />
                Search Medicines
              </Link>
              <Link
                to="/history"
                className="btn btn-secondary"
                style={{
                  background: isActive('/history') ? 'rgba(16, 185, 129, 0.15)' : undefined,
                  borderColor: isActive('/history') ? 'var(--primary)' : undefined,
                  color: isActive('/history') ? '#34d399' : undefined,
                }}
              >
                <History size={17} />
                Scan History
              </Link>
            </>
          )}
        </nav>

        {/* Auth / Profile Area */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          {isAuthenticated && user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {user.name}
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '2px' }}>
                  <span className={`badge ${user.role === 'ADMIN' ? 'badge-info' : 'badge-success'}`}>
                    <ShieldCheck size={12} />
                    {user.role}
                  </span>
                </div>
              </div>
              <button
                onClick={handleLogout}
                className="btn btn-secondary"
                style={{ padding: '8px 12px' }}
                title="Sign Out"
              >
                <LogOut size={16} />
                <span style={{ fontSize: '0.85rem' }}>Logout</span>
              </button>
            </div>
          ) : (
            <Link to="/login" className="btn btn-primary" style={{ padding: '8px 16px' }}>
              <LogIn size={16} />
              <span>Login</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
