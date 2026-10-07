import React, { useState, useEffect } from 'react';
import { api } from '../../services/api.js';
import { AuditLog } from '../../types/index.js';
import {
  ShieldCheck,
  Search,
  RotateCcw,
  Clock,
  User,
  Pill,
  Lock,
  Layers,
  ArrowRight,
  X,
  FileText,
  AlertCircle,
  Eye,
  CheckCircle,
  PlusCircle,
  Edit,
  Trash2,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);

  // Inspector Modal State
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  useEffect(() => {
    fetchAuditLogs();
  }, [page, actionFilter]);

  // Debounced search
  useEffect(() => {
    const handler = setTimeout(() => {
      setPage(1);
      fetchAuditLogs();
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const params: any = { page, limit: 15 };
      if (search.trim()) params.search = search.trim();
      if (actionFilter) params.action = actionFilter;

      const response = await api.get('/admin/audit-logs', { params });
      if (response.data.success) {
        setLogs(response.data.data || []);
        setTotalPages(response.data.pagination?.total_pages || 1);
        setTotalLogs(response.data.pagination?.total || 0);
      }
    } catch (error) {
      console.error('Failed to fetch audit logs:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'CREATE_MEDICINE':
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(16, 185, 129, 0.15)',
              color: '#34d399',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <PlusCircle size={12} />
            CREATE MEDICINE
          </span>
        );
      case 'UPDATE_MEDICINE':
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(56, 189, 248, 0.15)',
              color: '#38bdf8',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Edit size={12} />
            UPDATE MEDICINE
          </span>
        );
      case 'DEACTIVATE_MEDICINE':
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(245, 158, 11, 0.15)',
              color: '#fbbf24',
              border: '1px solid rgba(245, 158, 11, 0.35)',
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <AlertCircle size={12} />
            DEACTIVATE MEDICINE
          </span>
        );
      case 'PERMANENT_DELETE_MEDICINE':
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(244, 63, 94, 0.15)',
              color: '#fda4af',
              border: '1px solid rgba(244, 63, 94, 0.35)',
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Trash2 size={12} />
            DELETE MEDICINE
          </span>
        );
      case 'ADD_BATCH':
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(168, 85, 247, 0.15)',
              color: '#c084fc',
              border: '1px solid rgba(168, 85, 247, 0.35)',
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <Layers size={12} />
            ADD BATCH
          </span>
        );
      case 'UPDATE_BATCH_STATUS':
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(20, 184, 166, 0.15)',
              color: '#2dd4bf',
              border: '1px solid rgba(20, 184, 166, 0.35)',
              fontWeight: 700,
              fontSize: '0.75rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
            }}
          >
            <RefreshCw size={12} />
            BATCH STATUS
          </span>
        );
      default:
        return (
          <span
            className="badge"
            style={{
              background: 'rgba(148, 163, 184, 0.15)',
              color: '#cbd5e1',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              fontWeight: 700,
              fontSize: '0.75rem',
            }}
          >
            {action}
          </span>
        );
    }
  };

  const formatDateTime = (ts: string) => {
    if (!ts) return 'N/A';
    try {
      const d = new Date(ts);
      return d.toLocaleString('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'medium',
      });
    } catch {
      return ts;
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px 80px', maxWidth: '1240px' }}>
      {/* ---------------------------------------------------------------- */}
      {/* HEADER SECTION                                                  */}
      {/* ---------------------------------------------------------------- */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '20px',
          marginBottom: '28px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
            <span
              className="badge"
              style={{
                background: 'rgba(16, 185, 129, 0.15)',
                color: '#34d399',
                border: '1px solid rgba(16, 185, 129, 0.3)',
                padding: '4px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                fontWeight: 700,
              }}
            >
              <ShieldCheck size={14} />
              ADMINISTRATIVE AUDIT TRAIL
            </span>
            <span
              className="badge"
              style={{
                background: 'rgba(148, 163, 184, 0.15)',
                color: '#cbd5e1',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                padding: '4px 10px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                fontSize: '0.78rem',
              }}
            >
              <Lock size={12} />
              IMMUTABLE • READ-ONLY
            </span>
          </div>

          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.1rem',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.02em',
              margin: '0 0 8px',
            }}
          >
            System Audit Logs
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.98rem', maxWidth: '740px', margin: 0 }}>
            Audit trail capturing all administrator modifications, additions, and updates. Logs record Admin ID, action performed, medicine ID, timestamp, and previous vs. new values.
          </p>
        </div>

        {/* Security Notice Pill */}
        <div
          style={{
            padding: '12px 18px',
            borderRadius: '12px',
            background: 'rgba(15, 23, 42, 0.8)',
            border: '1px solid rgba(148, 163, 184, 0.2)',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            maxWidth: '380px',
          }}
        >
          <Lock size={20} style={{ color: '#38bdf8', flexShrink: 0 }} />
          <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            <strong style={{ color: '#ffffff' }}>Tamper-Proof Guarantee:</strong> Logs are append-only. Administrators can view all history but cannot alter or delete log entries.
          </div>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* FILTER & SEARCH BAR                                             */}
      {/* ---------------------------------------------------------------- */}
      <div
        className="card"
        style={{
          marginBottom: '24px',
          padding: '18px 20px',
          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.85) 0%, rgba(30, 41, 59, 0.7) 100%)',
          borderColor: 'rgba(148, 163, 184, 0.2)',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: '260px' }}>
          {/* Search Box */}
          <div style={{ position: 'relative', flex: 1 }}>
            <Search
              size={18}
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              className="input"
              style={{ paddingLeft: '42px', height: '42px', fontSize: '0.9rem' }}
              placeholder="Search by admin name, medicine, or action..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                }}
              >
                <X size={15} />
              </button>
            )}
          </div>

          {/* Action Filter */}
          <select
            className="input"
            style={{ height: '42px', width: '220px', fontSize: '0.85rem' }}
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All Actions</option>
            <option value="CREATE_MEDICINE">Create Medicine</option>
            <option value="UPDATE_MEDICINE">Update Medicine</option>
            <option value="DEACTIVATE_MEDICINE">Deactivate Medicine</option>
            <option value="PERMANENT_DELETE_MEDICINE">Delete Medicine</option>
            <option value="ADD_BATCH">Add Batch</option>
            <option value="UPDATE_BATCH_STATUS">Update Batch Status</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {(search || actionFilter) && (
            <button
              onClick={() => {
                setSearch('');
                setActionFilter('');
                setPage(1);
              }}
              className="btn btn-secondary"
              style={{ padding: '8px 14px', fontSize: '0.82rem', gap: '6px' }}
            >
              <RotateCcw size={14} />
              Reset
            </button>
          )}

          <button
            onClick={() => fetchAuditLogs()}
            className="btn btn-secondary"
            style={{ padding: '8px 14px', fontSize: '0.82rem', gap: '6px' }}
            title="Refresh logs"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </div>
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* AUDIT LOGS TABLE                                                */}
      {/* ---------------------------------------------------------------- */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          background: 'rgba(15, 23, 42, 0.7)',
          borderColor: 'rgba(148, 163, 184, 0.2)',
          boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr
                style={{
                  background: 'rgba(10, 15, 29, 0.8)',
                  borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
                }}
              >
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Timestamp
                </th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Admin User
                </th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Action Performed
                </th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Medicine Affected
                </th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Change Details
                </th>
                <th style={{ padding: '14px 18px', fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>
                  Inspect
                </th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} style={{ padding: '60px 0', textAlign: 'center' }}>
                    <div className="spinner" style={{ margin: '0 auto 14px' }} />
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', margin: 0 }}>
                      Loading administrator audit logs...
                    </p>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '50px 0', textAlign: 'center' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '16px',
                        background: 'rgba(148, 163, 184, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        margin: '0 auto 12px',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <FileText size={26} />
                    </div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#ffffff', marginBottom: '4px' }}>
                      No Audit Records Found
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      No administrator actions matched your search or filter criteria.
                    </div>
                  </td>
                </tr>
              ) : (
                logs.map((log) => {
                  const hasPrev = log.previous_value !== null && log.previous_value !== undefined;
                  const hasNew = log.new_value !== null && log.new_value !== undefined;

                  return (
                    <tr
                      key={log.id}
                      style={{
                        borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                        transition: 'background 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'rgba(30, 41, 59, 0.4)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
                    >
                      {/* Timestamp */}
                      <td style={{ padding: '16px 18px', verticalAlign: 'top', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem', color: '#ffffff', fontWeight: 600 }}>
                          <Clock size={14} style={{ color: '#38bdf8' }} />
                          {formatDateTime(log.created_at || log.timestamp)}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '2px' }}>
                          Log ID: #{log.id}
                        </div>
                      </td>

                      {/* Admin User */}
                      <td style={{ padding: '16px 18px', verticalAlign: 'top' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <div
                            style={{
                              width: '32px',
                              height: '32px',
                              borderRadius: '8px',
                              background: 'rgba(56, 189, 248, 0.15)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#38bdf8',
                              fontWeight: 700,
                              fontSize: '0.8rem',
                            }}
                          >
                            <User size={16} />
                          </div>
                          <div>
                            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ffffff' }}>
                              {log.admin_name}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                              {log.admin_email || `Admin ID: #${log.admin_id}`}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Action Performed */}
                      <td style={{ padding: '16px 18px', verticalAlign: 'top' }}>
                        {getActionBadge(log.action)}
                      </td>

                      {/* Medicine Affected */}
                      <td style={{ padding: '16px 18px', verticalAlign: 'top' }}>
                        {log.medicine_id ? (
                          <div>
                            <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#ffffff', display: 'flex', alignItems: 'center', gap: '6px' }}>
                              <Pill size={14} style={{ color: '#10b981' }} />
                              {log.product_name || `Medicine #${log.medicine_id}`}
                            </div>
                            {log.brand_name && (
                              <div style={{ fontSize: '0.75rem', color: '#38bdf8', marginTop: '2px' }}>
                                Brand: {log.brand_name}
                              </div>
                            )}
                            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              Medicine ID: #{log.medicine_id}
                            </div>
                          </div>
                        ) : (
                          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                            N/A
                          </span>
                        )}
                      </td>

                      {/* Changes Preview */}
                      <td style={{ padding: '16px 18px', verticalAlign: 'top', maxWidth: '280px' }}>
                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                          {hasPrev && hasNew ? (
                            <span>Modified previous values to new values</span>
                          ) : !hasPrev && hasNew ? (
                            <span style={{ color: '#34d399' }}>Created new initial values</span>
                          ) : hasPrev && !hasNew ? (
                            <span style={{ color: '#fda4af' }}>Removed / deactivated record</span>
                          ) : (
                            <span>Status or system action</span>
                          )}
                        </div>
                      </td>

                      {/* Action Button */}
                      <td style={{ padding: '16px 18px', verticalAlign: 'top', textAlign: 'right' }}>
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="btn btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.78rem', gap: '6px' }}
                        >
                          <Eye size={14} />
                          Inspect Values
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {totalPages > 1 && (
          <div
            style={{
              padding: '14px 20px',
              background: 'rgba(10, 15, 29, 0.6)',
              borderTop: '1px solid rgba(148, 163, 184, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Showing Page {page} of {totalPages} ({totalLogs} total audit logs)
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem', gap: '4px' }}
              >
                <ChevronLeft size={14} />
                Previous
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.8rem', gap: '4px' }}
              >
                Next
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ---------------------------------------------------------------- */}
      {/* INSPECT AUDIT ENTRY MODAL                                        */}
      {/* ---------------------------------------------------------------- */}
      {selectedLog && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0, 0, 0, 0.8)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
          onClick={() => setSelectedLog(null)}
        >
          <div
            style={{
              background: '#0a0f1d',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              borderRadius: '20px',
              maxWidth: '920px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '28px',
              boxShadow: '0 25px 60px rgba(0, 0, 0, 0.65)',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: '20px',
                paddingBottom: '16px',
                borderBottom: '1px solid rgba(148, 163, 184, 0.15)',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                  {getActionBadge(selectedLog.action)}
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Log #{selectedLog.id}
                  </span>
                </div>
                <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#ffffff', margin: '4px 0 2px' }}>
                  Audit Trail Inspection
                </h2>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  Recorded on: <strong>{formatDateTime(selectedLog.created_at || selectedLog.timestamp)}</strong>
                </div>
              </div>

              <button
                onClick={() => setSelectedLog(null)}
                style={{
                  background: 'rgba(148, 163, 184, 0.1)',
                  border: '1px solid rgba(148, 163, 184, 0.2)',
                  borderRadius: '10px',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  cursor: 'pointer',
                }}
              >
                <X size={18} />
              </button>
            </div>

            {/* Metadata Summary Banner */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '12px',
                padding: '14px 18px',
                background: 'rgba(15, 23, 42, 0.7)',
                borderRadius: '12px',
                border: '1px solid rgba(148, 163, 184, 0.15)',
                marginBottom: '24px',
              }}
            >
              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>ADMINISTRATOR</div>
                <div style={{ fontSize: '0.9rem', color: '#ffffff', fontWeight: 700, marginTop: '2px' }}>
                  {selectedLog.admin_name}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#38bdf8' }}>
                  Admin ID: #{selectedLog.admin_id}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>AFFECTED MEDICINE</div>
                <div style={{ fontSize: '0.9rem', color: '#ffffff', fontWeight: 700, marginTop: '2px' }}>
                  {selectedLog.product_name || 'N/A'}
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {selectedLog.medicine_id ? `Medicine ID: #${selectedLog.medicine_id}` : 'None'}
                </div>
              </div>

              <div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>ACTION TYPE</div>
                <div style={{ fontSize: '0.9rem', color: '#ffffff', fontWeight: 700, marginTop: '2px' }}>
                  {selectedLog.action}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#34d399' }}>
                  Immutable Audit Entry
                </div>
              </div>
            </div>

            {/* PREVIOUS VALUE VS NEW VALUE COMPARISON */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
                gap: '18px',
                marginBottom: '24px',
              }}
            >
              {/* Previous Value Block */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  borderRadius: '12px',
                  border: '1px solid rgba(244, 63, 94, 0.25)',
                  padding: '16px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                    paddingBottom: '8px',
                    borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#fda4af', letterSpacing: '0.04em' }}>
                    PREVIOUS VALUE (BEFORE ACTION)
                  </span>
                  <span
                    className="badge"
                    style={{
                      background: selectedLog.previous_value ? 'rgba(244, 63, 94, 0.15)' : 'rgba(148, 163, 184, 0.1)',
                      color: selectedLog.previous_value ? '#fda4af' : 'var(--text-muted)',
                      fontSize: '0.7rem',
                    }}
                  >
                    {selectedLog.previous_value ? 'Prior State' : 'None (Created)'}
                  </span>
                </div>

                <pre
                  style={{
                    background: '#070b14',
                    border: '1px solid rgba(148, 163, 184, 0.15)',
                    borderRadius: '8px',
                    padding: '14px',
                    fontSize: '0.78rem',
                    color: '#cbd5e1',
                    fontFamily: 'monospace',
                    overflowX: 'auto',
                    maxHeight: '360px',
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  {selectedLog.previous_value
                    ? JSON.stringify(selectedLog.previous_value, null, 2)
                    : '// No previous value (Initial record creation)'}
                </pre>
              </div>

              {/* New Value Block */}
              <div
                style={{
                  background: 'rgba(15, 23, 42, 0.85)',
                  borderRadius: '12px',
                  border: '1px solid rgba(16, 185, 129, 0.25)',
                  padding: '16px',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: '10px',
                    paddingBottom: '8px',
                    borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                  }}
                >
                  <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#34d399', letterSpacing: '0.04em' }}>
                    NEW VALUE (AFTER ACTION)
                  </span>
                  <span
                    className="badge"
                    style={{
                      background: selectedLog.new_value ? 'rgba(16, 185, 129, 0.15)' : 'rgba(148, 163, 184, 0.1)',
                      color: selectedLog.new_value ? '#34d399' : 'var(--text-muted)',
                      fontSize: '0.7rem',
                    }}
                  >
                    {selectedLog.new_value ? 'Applied State' : 'None (Deleted)'}
                  </span>
                </div>

                <pre
                  style={{
                    background: '#070b14',
                    border: '1px solid rgba(148, 163, 184, 0.15)',
                    borderRadius: '8px',
                    padding: '14px',
                    fontSize: '0.78rem',
                    color: '#cbd5e1',
                    fontFamily: 'monospace',
                    overflowX: 'auto',
                    maxHeight: '360px',
                    margin: 0,
                    lineHeight: 1.5,
                  }}
                >
                  {selectedLog.new_value
                    ? JSON.stringify(selectedLog.new_value, null, 2)
                    : '// No new value (Record permanently removed)'}
                </pre>
              </div>
            </div>

            {/* Modal Footer with Read-Only Notice */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                paddingTop: '16px',
                borderTop: '1px solid rgba(148, 163, 184, 0.15)',
              }}
            >
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Lock size={13} />
                <span>Audit trail entries are read-only and cannot be updated or removed.</span>
              </div>

              <button
                onClick={() => setSelectedLog(null)}
                className="btn btn-secondary"
                style={{ padding: '8px 22px' }}
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditLogsPage;
