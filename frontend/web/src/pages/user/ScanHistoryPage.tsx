import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../services/api.js';
import { ScanHistoryItem, VerificationResult } from '../../types/index.js';
import { MedicineDetailsCard } from '../../components/MedicineDetailsCard.js';
import {
  History,
  Search,
  Trash2,
  RefreshCw,
  Calendar,
  Clock,
  AlertTriangle,
  AlertOctagon,
  CheckCircle,
  QrCode,
  ArrowRight,
  ShieldCheck,
  Package,
  Layers,
  Filter,
  X,
  FileText,
} from 'lucide-react';

export const ScanHistoryPage: React.FC = () => {
  const navigate = useNavigate();

  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [expiryFilter, setExpiryFilter] = useState<'ALL' | 'VALID' | 'EXPIRING SOON' | 'EXPIRED'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'VERIFIED' | 'EXPIRED' | 'RECALLED' | 'NOT_FOUND'>('ALL');

  // Deletion modal & state
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Details Modal
  const [selectedScanDetail, setSelectedScanDetail] = useState<VerificationResult | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetchScanHistory();
  }, []);

  const fetchScanHistory = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.get('/user/scan-history?limit=100');
      if (response.data.success) {
        setHistory(response.data.data);
      }
    } catch (err: any) {
      console.error('Failed to load scan history:', err);
      setError('Unable to load scan history. Please check connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Delete single scan record
   */
  const handleDeleteItem = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this scan entry from your history?')) {
      return;
    }
    setDeletingId(id);
    try {
      const response = await api.delete(`/user/scan-history/${id}`);
      if (response.data.success) {
        setHistory((prev) => prev.filter((item) => item.id !== id));
      }
    } catch (err: any) {
      console.error('Delete failed:', err);
      alert(err.response?.data?.message || 'Failed to delete scan record.');
    } finally {
      setDeletingId(null);
    }
  };

  /**
   * Clear all scan history
   */
  const handleClearAllHistory = async () => {
    setActionLoading(true);
    try {
      const response = await api.delete('/user/scan-history');
      if (response.data.success) {
        setHistory([]);
        setShowClearConfirm(false);
      }
    } catch (err: any) {
      console.error('Clear failed:', err);
      alert(err.response?.data?.message || 'Failed to clear scan history.');
    } finally {
      setActionLoading(false);
    }
  };

  /**
   * View full medicine details for a past scan
   */
  const handleInspectDetails = async (barcode: string) => {
    setDetailLoading(true);
    try {
      const response = await api.get(`/user/medicines/${encodeURIComponent(barcode)}`);
      if (response.data.success) {
        setSelectedScanDetail(response.data.data);
      }
    } catch (err: any) {
      console.error('Failed to inspect details:', err);
      alert(`Could not retrieve full details for barcode "${barcode}".`);
    } finally {
      setDetailLoading(false);
    }
  };

  /**
   * Filter history items based on search and selected filter pills
   */
  const filteredHistory = useMemo(() => {
    return history.filter((item) => {
      // 1. Text Search Filter
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        item.product_name?.toLowerCase().includes(q) ||
        item.brand_name?.toLowerCase().includes(q) ||
        item.generic_name?.toLowerCase().includes(q) ||
        item.barcode?.toLowerCase().includes(q) ||
        item.batch_number?.toLowerCase().includes(q);

      // 2. Expiry Status Filter
      const itemExpiry = String(item.expiry_status || '').toUpperCase();
      const matchesExpiry =
        expiryFilter === 'ALL' ||
        (expiryFilter === 'EXPIRED' && (itemExpiry === 'EXPIRED' || item.is_expired || item.status === 'EXPIRED')) ||
        (expiryFilter === 'EXPIRING SOON' && (itemExpiry === 'EXPIRING SOON' || item.is_expiring_soon)) ||
        (expiryFilter === 'VALID' && itemExpiry === 'VALID' && !item.is_expired);

      // 3. Scan Status Filter
      const matchesStatus =
        statusFilter === 'ALL' || item.status === statusFilter;

      return matchesSearch && matchesExpiry && matchesStatus;
    });
  }, [history, searchQuery, expiryFilter, statusFilter]);

  // Aggregate stats
  const stats = useMemo(() => {
    const total = history.length;
    const expiredCount = history.filter(
      (h) => h.expiry_status === 'EXPIRED' || h.is_expired || h.status === 'EXPIRED'
    ).length;
    const expiringSoonCount = history.filter(
      (h) => (h.expiry_status === 'EXPIRING SOON' || h.is_expiring_soon) && !h.is_expired
    ).length;
    const validCount = history.filter(
      (h) => h.expiry_status === 'VALID' && !h.is_expired
    ).length;

    return { total, expiredCount, expiringSoonCount, validCount };
  }, [history]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: '1100px' }}>
      
      {/* ------------------------------------------------------------- */}
      {/* 1. PAGE HEADER                                                */}
      {/* ------------------------------------------------------------- */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px',
        marginBottom: '28px',
      }}>
        <div>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(6, 182, 212, 0.12)',
            border: '1px solid rgba(6, 182, 212, 0.3)',
            color: '#38bdf8',
            padding: '4px 12px',
            borderRadius: '9999px',
            fontSize: '0.82rem',
            fontWeight: 600,
            marginBottom: '10px',
          }}>
            <History size={15} />
            SCAN HISTORY & AUDIT LOG
          </div>
          <h1 style={{ fontSize: '2.2rem', margin: 0, fontWeight: 800 }}>Medicine Scan History</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', margin: '6px 0 0' }}>
            View previous scans, inspect batch shelf-life validation, search past records, and manage your audit history.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <button
            id="btn-scan-medicine"
            type="button"
            onClick={() => navigate('/scanner')}
            className="btn btn-primary"
            style={{ padding: '10px 18px', fontSize: '0.92rem' }}
          >
            <QrCode size={18} />
            Scan Medicine
          </button>

          <button
            id="btn-refresh-history"
            type="button"
            onClick={fetchScanHistory}
            className="btn btn-secondary"
            style={{ padding: '10px 14px' }}
            title="Refresh Scan History"
          >
            <RefreshCw size={17} className={loading ? 'animate-spin' : ''} />
          </button>

          {history.length > 0 && (
            <button
              id="btn-clear-all-history"
              type="button"
              onClick={() => setShowClearConfirm(true)}
              className="btn btn-danger"
              style={{ padding: '10px 16px', fontSize: '0.92rem' }}
            >
              <Trash2 size={16} />
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. STATS OVERVIEW CARDS                                       */}
      {/* ------------------------------------------------------------- */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '16px',
        marginBottom: '28px',
      }}>
        {/* Total Scans */}
        <div className="glass-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(56, 189, 248, 0.15)',
            border: '1px solid rgba(56, 189, 248, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#38bdf8',
          }}>
            <History size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>TOTAL SCANS</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#ffffff' }}>{stats.total}</div>
          </div>
        </div>

        {/* Valid */}
        <div className="glass-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(16, 185, 129, 0.15)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#34d399',
          }}>
            <CheckCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>VALID MEDICINES</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#34d399' }}>{stats.validCount}</div>
          </div>
        </div>

        {/* Expiring Soon */}
        <div className="glass-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(245, 158, 11, 0.15)',
            border: '1px solid rgba(245, 158, 11, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fbbf24',
          }}>
            <Clock size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>EXPIRING SOON</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#fbbf24' }}>{stats.expiringSoonCount}</div>
          </div>
        </div>

        {/* Expired */}
        <div className="glass-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'rgba(244, 63, 94, 0.15)',
            border: '1px solid rgba(244, 63, 94, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#f43f5e',
          }}>
            <AlertOctagon size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>EXPIRED MEDICINES</div>
            <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#f43f5e' }}>{stats.expiredCount}</div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. SEARCH & FILTER CONTROLS                                   */}
      {/* ------------------------------------------------------------- */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 24px',
          marginBottom: '28px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        {/* Search Input */}
        <div style={{ position: 'relative', width: '100%' }}>
          <Search
            size={18}
            style={{
              position: 'absolute',
              left: '16px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-muted)',
            }}
          />
          <input
            id="input-search-history"
            type="text"
            placeholder="Search scans by medicine name, brand, generic formulation, or barcode..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: '100%',
              padding: '12px 16px 12px 46px',
              borderRadius: '12px',
              background: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid var(--border-subtle)',
              color: '#ffffff',
              fontSize: '0.95rem',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              style={{
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                background: 'transparent',
                border: 'none',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                padding: '4px',
              }}
            >
              <X size={16} />
            </button>
          )}
        </div>

        {/* Filter Pills Row */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          paddingTop: '4px',
          borderTop: '1px solid rgba(148, 163, 184, 0.1)',
        }}>
          {/* Expiry Status Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <Filter size={13} />
              EXPIRY STATUS:
            </span>
            {(['ALL', 'VALID', 'EXPIRING SOON', 'EXPIRED'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                id={`filter-expiry-${cat.toLowerCase().replace(' ', '-')}`}
                onClick={() => setExpiryFilter(cat)}
                style={{
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: '1px solid',
                  background:
                    expiryFilter === cat
                      ? cat === 'EXPIRED'
                        ? '#f43f5e'
                        : cat === 'EXPIRING SOON'
                        ? '#f59e0b'
                        : cat === 'VALID'
                        ? '#10b981'
                        : '#38bdf8'
                      : 'rgba(255, 255, 255, 0.04)',
                  borderColor:
                    expiryFilter === cat
                      ? 'transparent'
                      : 'var(--border-subtle)',
                  color:
                    expiryFilter === cat
                      ? cat === 'EXPIRING SOON'
                        ? '#000000'
                        : '#ffffff'
                      : 'var(--text-secondary)',
                  transition: 'all 0.15s ease',
                }}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Result Count and Clear Filters */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Showing <strong>{filteredHistory.length}</strong> of {history.length} scans
            </span>
            {(searchQuery || expiryFilter !== 'ALL' || statusFilter !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setExpiryFilter('ALL');
                  setStatusFilter('ALL');
                }}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#38bdf8',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: 0,
                  textDecoration: 'underline',
                }}
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. SCAN HISTORY LIST / CARDS                                  */}
      {/* ------------------------------------------------------------- */}
      {loading ? (
        <div className="glass-panel" style={{ padding: '60px', textAlign: 'center' }}>
          <div style={{
            width: '40px',
            height: '40px',
            border: '4px solid rgba(16, 185, 129, 0.2)',
            borderTopColor: '#10b981',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 16px',
          }} />
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <div style={{ color: 'var(--text-primary)', fontSize: '1.1rem', fontWeight: 600 }}>
            Loading scan history...
          </div>
        </div>
      ) : error ? (
        <div style={{
          background: 'rgba(244, 63, 94, 0.15)',
          border: '1px solid rgba(244, 63, 94, 0.4)',
          borderRadius: '16px',
          padding: '24px',
          textAlign: 'center',
          color: '#fb7185',
        }}>
          {error}
        </div>
      ) : filteredHistory.length === 0 ? (
        <div
          className="glass-panel"
          style={{
            padding: '60px 24px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
          }}
        >
          <div style={{
            width: '64px',
            height: '64px',
            borderRadius: '20px',
            background: 'rgba(255, 255, 255, 0.04)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-muted)',
            marginBottom: '16px',
          }}>
            <History size={32} />
          </div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '8px' }}>
            {history.length === 0 ? 'No Scans Recorded Yet' : 'No Matching Scans Found'}
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', maxWidth: '440px', margin: '0 0 20px' }}>
            {history.length === 0
              ? 'Whenever you scan or upload a medicine barcode, the full verification audit and expiry status will appear here.'
              : 'Try clearing your search query or relaxing your filter selection.'}
          </p>
          {history.length === 0 ? (
            <button
              onClick={() => navigate('/scanner')}
              className="btn btn-primary"
              style={{ padding: '10px 22px' }}
            >
              <QrCode size={18} />
              Scan a Medicine Now
            </button>
          ) : (
            <button
              onClick={() => {
                setSearchQuery('');
                setExpiryFilter('ALL');
                setStatusFilter('ALL');
              }}
              className="btn btn-secondary"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {filteredHistory.map((item) => {
            const isItemExpired =
              item.expiry_status === 'EXPIRED' || item.is_expired || item.status === 'EXPIRED';
            const isItemExpiringSoon =
              !isItemExpired &&
              (item.expiry_status === 'EXPIRING SOON' || item.is_expiring_soon);

            return (
              <div
                key={item.id}
                className="glass-panel"
                style={{
                  padding: '20px 24px',
                  borderRadius: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                  borderLeft: `4px solid ${
                    isItemExpired
                      ? '#f43f5e'
                      : isItemExpiringSoon
                      ? '#f59e0b'
                      : '#10b981'
                  }`,
                  transition: 'transform 0.15s ease, border-color 0.15s ease',
                }}
              >
                {/* Header Row: Product Name + Badges + Delete */}
                <div style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '14px',
                  flexWrap: 'wrap',
                }}>
                  <div style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#ffffff', margin: 0 }}>
                        {item.product_name}
                      </h3>
                      {item.brand_name && (
                        <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                          Brand: <strong style={{ color: '#e2e8f0' }}>{item.brand_name}</strong>
                        </span>
                      )}
                    </div>

                    <div style={{
                      fontSize: '0.82rem',
                      color: 'var(--text-muted)',
                      marginTop: '4px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      flexWrap: 'wrap',
                    }}>
                      {item.generic_name && <span>{item.generic_name}</span>}
                      {item.strength && <span>• {item.strength}</span>}
                      {item.dosage_form && <span>• {item.dosage_form}</span>}
                      {item.manufacturer && <span>• Mfg: {item.manufacturer}</span>}
                    </div>
                  </div>

                  {/* Badges & Actions */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {/* Expiry Status Badge */}
                    <span
                      className={`badge ${
                        isItemExpired
                          ? 'badge-danger'
                          : isItemExpiringSoon
                          ? 'badge-warning'
                          : 'badge-success'
                      }`}
                      style={{ fontSize: '0.78rem', padding: '4px 10px', fontWeight: 700 }}
                    >
                      {item.expiry_status || (isItemExpired ? 'EXPIRED' : isItemExpiringSoon ? 'EXPIRING SOON' : 'VALID')}
                    </span>

                    {/* Result Status Badge */}
                    <span
                      className={`badge ${
                        item.status === 'VERIFIED'
                          ? 'badge-info'
                          : item.status === 'EXPIRED'
                          ? 'badge-danger'
                          : 'badge-warning'
                      }`}
                      style={{ fontSize: '0.75rem', padding: '4px 8px' }}
                    >
                      {item.status}
                    </span>

                    {/* Inspect Button */}
                    <button
                      type="button"
                      onClick={() => handleInspectDetails(item.barcode)}
                      className="btn btn-secondary"
                      style={{ padding: '6px 10px', fontSize: '0.8rem', color: '#38bdf8' }}
                      title="Inspect full medicine details"
                    >
                      <FileText size={14} />
                      Details
                    </button>

                    {/* Individual Delete Button */}
                    <button
                      type="button"
                      id={`btn-delete-scan-${item.id}`}
                      disabled={deletingId === item.id}
                      onClick={() => handleDeleteItem(item.id)}
                      className="btn btn-secondary"
                      style={{
                        padding: '6px 10px',
                        fontSize: '0.8rem',
                        color: '#fb7185',
                        borderColor: 'rgba(244, 63, 94, 0.3)',
                      }}
                      title="Delete this scan from history"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* PROMINENT WARNING BANNER (When Expired) */}
                {isItemExpired && (
                  <div
                    style={{
                      background: 'rgba(244, 63, 94, 0.12)',
                      border: '1.5px solid rgba(244, 63, 94, 0.5)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <AlertTriangle size={18} color="#f43f5e" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#fecdd3' }}>
                      WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.
                    </span>
                  </div>
                )}

                {/* ADVISORY BANNER (When Expiring Soon) */}
                {isItemExpiringSoon && (
                  <div
                    style={{
                      background: 'rgba(245, 158, 11, 0.12)',
                      border: '1.5px solid rgba(245, 158, 11, 0.4)',
                      borderRadius: '10px',
                      padding: '10px 14px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <Clock size={18} color="#fbbf24" style={{ flexShrink: 0 }} />
                    <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#fde68a' }}>
                      Expiring Soon: This medicine expires in {item.days_to_expiry ?? ''} days on {item.expiry_date}. Complete treatment before expiry.
                    </span>
                  </div>
                )}

                {/* Footer Details: Barcode, Batch, Dates */}
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '12px',
                  fontSize: '0.82rem',
                  color: 'var(--text-secondary)',
                  paddingTop: '8px',
                  borderTop: '1px solid rgba(255, 255, 255, 0.04)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <div>
                      <span style={{ color: 'var(--text-muted)' }}>Barcode: </span>
                      <strong style={{ fontFamily: 'var(--font-mono)', color: '#38bdf8' }}>
                        {item.barcode}
                      </strong>
                    </div>

                    {item.batch_number && (
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Batch: </span>
                        <strong style={{ color: '#e2e8f0' }}>{item.batch_number}</strong>
                      </div>
                    )}

                    {item.expiry_date && (
                      <div>
                        <span style={{ color: 'var(--text-muted)' }}>Expiry Date: </span>
                        <strong style={{ color: isItemExpired ? '#f43f5e' : isItemExpiringSoon ? '#fbbf24' : '#34d399' }}>
                          {item.expiry_date}
                        </strong>
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)' }}>
                    <Calendar size={13} />
                    <span>Scanned on: {formatDate(item.scan_date || item.scanned_at)}</span>
                    <span style={{ fontSize: '0.75rem', padding: '2px 6px', background: 'rgba(255, 255, 255, 0.05)', borderRadius: '4px' }}>
                      {item.scan_method}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. CONFIRM CLEAR ALL MODAL                                    */}
      {/* ------------------------------------------------------------- */}
      {showClearConfirm && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
        }}>
          <div className="glass-panel" style={{
            maxWidth: '460px',
            width: '100%',
            padding: '28px',
            borderRadius: '20px',
            border: '1px solid rgba(244, 63, 94, 0.4)',
            textAlign: 'center',
          }}>
            <div style={{
              width: '56px',
              height: '56px',
              borderRadius: '16px',
              background: 'rgba(244, 63, 94, 0.2)',
              color: '#f43f5e',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
            }}>
              <AlertTriangle size={30} />
            </div>

            <h3 style={{ fontSize: '1.3rem', color: '#ffffff', marginBottom: '8px' }}>
              Clear Entire Scan History?
            </h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '24px' }}>
              This will permanently delete all {history.length} records from your verification audit history. This action cannot be undone.
            </p>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={() => setShowClearConfirm(false)}
                className="btn btn-secondary"
                disabled={actionLoading}
                style={{ flex: 1, padding: '10px' }}
              >
                Cancel
              </button>
              <button
                id="btn-confirm-clear-history"
                type="button"
                onClick={handleClearAllHistory}
                disabled={actionLoading}
                className="btn btn-danger"
                style={{ flex: 1, padding: '10px' }}
              >
                {actionLoading ? 'Clearing...' : 'Yes, Delete All'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. FULL MEDICINE DETAILS MODAL                                */}
      {/* ------------------------------------------------------------- */}
      {selectedScanDetail && (
        <div style={{
          position: 'fixed',
          inset: 0,
          zIndex: 100,
          backgroundColor: 'rgba(0, 0, 0, 0.85)',
          backdropFilter: 'blur(10px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          overflowY: 'auto',
        }}>
          <div style={{
            maxWidth: '900px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            background: '#0a0f1d',
            border: '1px solid var(--border-subtle)',
            borderRadius: '24px',
            padding: '28px',
            position: 'relative',
          }}>
            <button
              type="button"
              onClick={() => setSelectedScanDetail(null)}
              style={{
                position: 'absolute',
                top: '20px',
                right: '20px',
                background: 'rgba(255, 255, 255, 0.08)',
                border: 'none',
                color: '#ffffff',
                borderRadius: '50%',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <X size={20} />
            </button>

            <MedicineDetailsCard data={selectedScanDetail} />
          </div>
        </div>
      )}
    </div>
  );
};
