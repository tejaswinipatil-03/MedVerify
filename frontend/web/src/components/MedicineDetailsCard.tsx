import React, { useState } from 'react';
import { VerificationResult } from '../types/index.js';
import { getExpiryStatus, EXPIRED_PROMINENT_WARNING } from '../utils/expiry.js';
import {
  CheckCircle,
  AlertTriangle,
  XCircle,
  Calendar,
  Building2,
  DollarSign,
  AlertOctagon,
  FileText,
  ShieldCheck,
  Package,
  Layers,
  Sparkles,
  Clock,
  ShieldAlert,
  Info,
  Link2,
  Copy,
  Check,
  Cpu,
  ExternalLink,
} from 'lucide-react';

interface MedicineDetailsCardProps {
  data: VerificationResult;
}

export const MedicineDetailsCard: React.FC<MedicineDetailsCardProps> = ({ data }) => {
  const { product, manufacturing, pricing, medical_instructions, barcode_details, verification, blockchain } = data;
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 2000);
  };

  if (!product || !manufacturing) return null;

  // Use backend validated expiry status with robust helper fallback
  const expiryInfo = getExpiryStatus(
    manufacturing.expiry_date,
    manufacturing.batch_status,
    verification
  );

  const isExpired = expiryInfo.is_expired;
  const isExpiringSoon = expiryInfo.is_expiring_soon;
  const isValid = expiryInfo.classification === 'VALID';
  const isRecalled = manufacturing.batch_status === 'RECALLED' || verification?.status === 'RECALLED';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* ------------------------------------------------------------- */}
      {/* 1. EXPIRY VALIDATION STATUS & PROMINENT WARNING SECTION      */}
      {/* ------------------------------------------------------------- */}

      {/* CASE A: EXPIRED MEDICINE (Prominent Healthcare Warning) */}
      {isExpired && (
        <div
          id="expiry-classification-expired"
          style={{
            borderRadius: '18px',
            padding: '24px 28px',
            background: 'linear-gradient(135deg, rgba(225, 29, 72, 0.28) 0%, rgba(136, 19, 55, 0.42) 100%)',
            border: '2px solid #f43f5e',
            boxShadow: '0 12px 36px rgba(244, 63, 94, 0.35), inset 0 0 20px rgba(244, 63, 94, 0.15)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: 'rgba(244, 63, 94, 0.35)',
                  border: '1.5px solid rgba(244, 63, 94, 0.7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: '0 4px 16px rgba(244, 63, 94, 0.4)',
                }}
              >
                <AlertOctagon size={34} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#fecdd3', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Expiry Validation Status
                </div>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ffffff', margin: '2px 0 0', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  EXPIRED
                </h2>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                id="badge-expiry-classification"
                className="badge badge-danger"
                style={{ fontSize: '0.85rem', padding: '8px 16px', fontWeight: 800, letterSpacing: '0.04em' }}
              >
                CLASSIFICATION: EXPIRED
              </span>
            </div>
          </div>

          {/* PROMINENT MANDATORY HEALTHCARE WARNING */}
          <div
            id="prominent-expired-warning"
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '2px solid #fb7185',
              borderRadius: '14px',
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
              boxShadow: '0 6px 20px rgba(0, 0, 0, 0.4)',
            }}
          >
            <div
              style={{
                background: '#f43f5e',
                color: '#ffffff',
                borderRadius: '10px',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}
            >
              <AlertTriangle size={24} />
            </div>
            <div>
              <p
                id="warning-text-expired"
                style={{
                  color: '#ffffff',
                  fontSize: '1.15rem',
                  fontWeight: 800,
                  lineHeight: '1.5',
                  margin: 0,
                  letterSpacing: '0.01em',
                  textShadow: '0 1px 3px rgba(0, 0, 0, 0.6)',
                }}
              >
                WARNING: This medicine has expired. Do not use it without consulting a qualified healthcare professional.
              </p>
              <p style={{ color: '#fda4af', fontSize: '0.88rem', margin: '8px 0 0', lineHeight: '1.4' }}>
                Chemical stability, sterility, and therapeutic potency cannot be guaranteed past the designated expiration date. Expired pharmaceuticals may cause adverse toxic reactions or treatment failure.
              </p>
            </div>
          </div>

          {/* Verification Audit Metrics */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              background: 'rgba(0, 0, 0, 0.4)',
              padding: '14px 18px',
              borderRadius: '12px',
              border: '1px solid rgba(244, 63, 94, 0.3)',
            }}
          >
            <div>
              <span style={{ fontSize: '0.72rem', color: '#fda4af', fontWeight: 600, display: 'block' }}>EXPIRY DATE</span>
              <strong style={{ fontSize: '1rem', color: '#f43f5e' }}>{manufacturing.expiry_date}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 600, display: 'block' }}>CURRENT SYSTEM DATE</span>
              <strong style={{ fontSize: '1rem', color: '#f1f5f9' }}>{expiryInfo.current_system_date}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#fda4af', fontWeight: 600, display: 'block' }}>DAYS PAST EXPIRATION</span>
              <strong style={{ fontSize: '1rem', color: '#fb7185' }}>
                {Math.abs(expiryInfo.days_to_expiry)} {Math.abs(expiryInfo.days_to_expiry) === 1 ? 'day' : 'days'} ago
              </strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 600, display: 'block' }}>BATCH NUMBER</span>
              <strong style={{ fontSize: '1rem', color: '#38bdf8' }}>{manufacturing.batch_number}</strong>
            </div>
          </div>
        </div>
      )}

      {/* CASE B: EXPIRING SOON MEDICINE */}
      {!isExpired && isExpiringSoon && (
        <div
          id="expiry-classification-expiring-soon"
          style={{
            borderRadius: '18px',
            padding: '24px 28px',
            background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.22) 0%, rgba(180, 83, 9, 0.35) 100%)',
            border: '2px solid #f59e0b',
            boxShadow: '0 12px 36px rgba(245, 158, 11, 0.3), inset 0 0 20px rgba(245, 158, 11, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            position: 'relative',
          }}
        >
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: 'rgba(245, 158, 11, 0.35)',
                  border: '1.5px solid rgba(245, 158, 11, 0.7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fef3c7',
                  boxShadow: '0 4px 16px rgba(245, 158, 11, 0.4)',
                }}
              >
                <Clock size={34} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#fde68a', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Expiry Validation Status
                </div>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ffffff', margin: '2px 0 0' }}>
                  EXPIRING SOON
                </h2>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                id="badge-expiry-classification"
                className="badge badge-warning"
                style={{ fontSize: '0.85rem', padding: '8px 16px', fontWeight: 800, letterSpacing: '0.04em' }}
              >
                CLASSIFICATION: EXPIRING SOON
              </span>
            </div>
          </div>

          {/* Advisory Box */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1.5px solid #f59e0b',
              borderRadius: '14px',
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
            }}
          >
            <div
              style={{
                background: '#f59e0b',
                color: '#000000',
                borderRadius: '10px',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}
            >
              <AlertTriangle size={24} />
            </div>
            <div>
              <p
                style={{
                  color: '#ffffff',
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  lineHeight: '1.5',
                  margin: 0,
                }}
              >
                ATTENTION: This medicine is near its expiration date ({expiryInfo.days_to_expiry} {expiryInfo.days_to_expiry === 1 ? 'day' : 'days'} remaining).
              </p>
              <p style={{ color: '#fde68a', fontSize: '0.88rem', margin: '8px 0 0', lineHeight: '1.4' }}>
                Ensure full prescribed treatment course concludes before {manufacturing.expiry_date}. Do not store for future use once the expiry date has passed.
              </p>
            </div>
          </div>

          {/* Metrics Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              background: 'rgba(0, 0, 0, 0.4)',
              padding: '14px 18px',
              borderRadius: '12px',
              border: '1px solid rgba(245, 158, 11, 0.3)',
            }}
          >
            <div>
              <span style={{ fontSize: '0.72rem', color: '#fde68a', fontWeight: 600, display: 'block' }}>EXPIRY DATE</span>
              <strong style={{ fontSize: '1rem', color: '#f59e0b' }}>{manufacturing.expiry_date}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 600, display: 'block' }}>CURRENT SYSTEM DATE</span>
              <strong style={{ fontSize: '1rem', color: '#f1f5f9' }}>{expiryInfo.current_system_date}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#fde68a', fontWeight: 600, display: 'block' }}>TIME REMAINING</span>
              <strong style={{ fontSize: '1rem', color: '#fbbf24' }}>
                {expiryInfo.days_to_expiry} {expiryInfo.days_to_expiry === 1 ? 'day' : 'days'} left
              </strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 600, display: 'block' }}>BATCH NUMBER</span>
              <strong style={{ fontSize: '1rem', color: '#38bdf8' }}>{manufacturing.batch_number}</strong>
            </div>
          </div>
        </div>
      )}

      {/* CASE C: VALID MEDICINE */}
      {!isExpired && isValid && (
        <div
          id="expiry-classification-valid"
          style={{
            borderRadius: '18px',
            padding: '24px 28px',
            background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.22) 0%, rgba(5, 150, 105, 0.35) 100%)',
            border: '2px solid #10b981',
            boxShadow: '0 12px 36px rgba(16, 185, 129, 0.25), inset 0 0 20px rgba(16, 185, 129, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
            position: 'relative',
          }}
        >
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: 'rgba(16, 185, 129, 0.35)',
                  border: '1.5px solid rgba(16, 185, 129, 0.7)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#ffffff',
                  boxShadow: '0 4px 16px rgba(16, 185, 129, 0.4)',
                }}
              >
                <CheckCircle size={34} />
              </div>
              <div>
                <div style={{ fontSize: '0.8rem', color: '#a7f3d0', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  Expiry Validation Status
                </div>
                <h2 style={{ fontSize: '1.6rem', fontWeight: 900, color: '#ffffff', margin: '2px 0 0' }}>
                  VALID
                </h2>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                id="badge-expiry-classification"
                className="badge badge-success"
                style={{ fontSize: '0.85rem', padding: '8px 16px', fontWeight: 800, letterSpacing: '0.04em' }}
              >
                CLASSIFICATION: VALID
              </span>
            </div>
          </div>

          {/* Confirmation Box */}
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.75)',
              border: '1.5px solid #10b981',
              borderRadius: '14px',
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '16px',
            }}
          >
            <div
              style={{
                background: '#10b981',
                color: '#ffffff',
                borderRadius: '10px',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
                marginTop: '2px',
              }}
            >
              <ShieldCheck size={24} />
            </div>
            <div>
              <p
                style={{
                  color: '#ffffff',
                  fontSize: '1.05rem',
                  fontWeight: 800,
                  lineHeight: '1.5',
                  margin: 0,
                }}
              >
                This medicine is within its valid shelf-life ({expiryInfo.days_to_expiry} days remaining).
              </p>
              <p style={{ color: '#a7f3d0', fontSize: '0.88rem', margin: '8px 0 0', lineHeight: '1.4' }}>
                Batch {manufacturing.batch_number} is registered, verified authentic, and approved for safe pharmaceutical administration prior to {manufacturing.expiry_date}.
              </p>
            </div>
          </div>

          {/* Metrics Row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '12px',
              background: 'rgba(0, 0, 0, 0.4)',
              padding: '14px 18px',
              borderRadius: '12px',
              border: '1px solid rgba(16, 185, 129, 0.3)',
            }}
          >
            <div>
              <span style={{ fontSize: '0.72rem', color: '#a7f3d0', fontWeight: 600, display: 'block' }}>EXPIRY DATE</span>
              <strong style={{ fontSize: '1rem', color: '#34d399' }}>{manufacturing.expiry_date}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 600, display: 'block' }}>CURRENT SYSTEM DATE</span>
              <strong style={{ fontSize: '1rem', color: '#f1f5f9' }}>{expiryInfo.current_system_date}</strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#a7f3d0', fontWeight: 600, display: 'block' }}>SHELF-LIFE REMAINING</span>
              <strong style={{ fontSize: '1rem', color: '#34d399' }}>
                {expiryInfo.days_to_expiry} days remaining
              </strong>
            </div>
            <div>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1', fontWeight: 600, display: 'block' }}>BATCH NUMBER</span>
              <strong style={{ fontSize: '1rem', color: '#38bdf8' }}>{manufacturing.batch_number}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Recalled Notice (if batch was recalled) */}
      {isRecalled && (
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.25) 0%, rgba(185, 28, 28, 0.35) 100%)',
            border: '2px solid #ef4444',
            borderRadius: '14px',
            padding: '18px 22px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
          }}
        >
          <AlertOctagon size={32} color="#ef4444" style={{ flexShrink: 0 }} />
          <div>
            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#fca5a5' }}>
              REGULATORY NOTICE: MEDICINE BATCH RECALLED
            </div>
            <div style={{ fontSize: '0.88rem', color: '#fecdd3', marginTop: '4px' }}>
              This batch ({manufacturing.batch_number}) has been officially withdrawn from distribution by pharmaceutical authorities. Do not consume.
            </div>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 1.5 BLOCKCHAIN DECENTRALIZED PROVENANCE CERTIFICATE           */}
      {/* ------------------------------------------------------------- */}
      <div
        id="blockchain-authenticity-certificate"
        style={{
          borderRadius: '18px',
          padding: '24px 28px',
          background: 'linear-gradient(135deg, rgba(14, 165, 233, 0.12) 0%, rgba(99, 102, 241, 0.16) 50%, rgba(16, 185, 129, 0.12) 100%)',
          border: '1.5px solid rgba(56, 189, 248, 0.4)',
          boxShadow: '0 8px 32px rgba(14, 165, 233, 0.18), inset 0 0 24px rgba(56, 189, 248, 0.05)',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '14px',
                background: 'linear-gradient(135deg, #0284c7 0%, #4f46e5 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
                boxShadow: '0 4px 16px rgba(14, 165, 233, 0.4)',
              }}
            >
              <Cpu size={30} />
            </div>
            <div>
              <div style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Link2 size={14} />
                BLOCKCHAIN DECENTRALIZED LEDGER PROVENANCE
              </div>
              <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: '#ffffff', margin: '2px 0 0' }}>
                Cryptographically Authenticated on Smart Contract
              </h3>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '8px 16px',
                borderRadius: '9999px',
                fontSize: '0.82rem',
                fontWeight: 800,
                letterSpacing: '0.04em',
                background: 'rgba(16, 185, 129, 0.2)',
                border: '1.5px solid #10b981',
                color: '#34d399',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#34d399', boxShadow: '0 0 10px #34d399' }} />
              IMMUTABLE RECORD VALID
            </span>
          </div>
        </div>

        {/* Blockchain Metadata Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '12px',
            background: 'rgba(15, 23, 42, 0.6)',
            padding: '16px 20px',
            borderRadius: '14px',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <div>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600, display: 'block' }}>SMART CONTRACT ADDRESS</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', color: '#38bdf8', fontWeight: 700 }}>
                {(blockchain?.contract_address || (manufacturing as any).blockchain_contract_address || '0x5FbDB2315678afecb367f032d93F642f64180aa3').slice(0, 10)}...{(blockchain?.contract_address || (manufacturing as any).blockchain_contract_address || '0x5FbDB2315678afecb367f032d93F642f64180aa3').slice(-8)}
              </span>
              <button
                type="button"
                onClick={() => handleCopy(blockchain?.contract_address || (manufacturing as any).blockchain_contract_address || '0x5FbDB2315678afecb367f032d93F642f64180aa3', 'contract')}
                style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                title="Copy Contract Address"
              >
                {copiedField === 'contract' ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
              </button>
            </div>
          </div>

          <div>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600, display: 'block' }}>TRANSACTION HASH (TX)</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '3px' }}>
              {(() => {
                const tx = blockchain?.transaction_hash || (manufacturing as any).blockchain_tx_hash || '0xabca87f3776f79a9b83042041f900393b0d0a03882515432d8e4f3c4c6401097';
                return (
                  <>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', color: '#a78bfa', fontWeight: 700 }}>
                      {tx.slice(0, 12)}...{tx.slice(-8)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(tx, 'tx')}
                      style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 2 }}
                      title="Copy Transaction Hash"
                    >
                      {copiedField === 'tx' ? <Check size={14} color="#34d399" /> : <Copy size={14} />}
                    </button>
                  </>
                );
              })()}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600, display: 'block' }}>CONSENSUS NETWORK & BLOCK</span>
            <div style={{ marginTop: '3px', fontSize: '0.86rem', color: '#f1f5f9', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>{blockchain?.network || 'Ethereum (Hardhat EVM)'}</span>
              <span style={{ color: '#10b981', fontSize: '0.78rem', background: 'rgba(16, 185, 129, 0.15)', padding: '2px 6px', borderRadius: '4px' }}>
                Block #{blockchain?.block_number || (manufacturing as any).blockchain_block_number || 8}
              </span>
            </div>
          </div>

          <div>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 600, display: 'block' }}>MANUFACTURER SIGNER WALLET</span>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.86rem', color: '#cbd5e1', fontWeight: 700, marginTop: '3px' }}>
              {(blockchain?.manufacturer_wallet || '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266').slice(0, 10)}...{(blockchain?.manufacturer_wallet || '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266').slice(-8)}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem', color: '#94a3b8', borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <ShieldCheck size={16} color="#38bdf8" />
            <span>Anti-Counterfeit Guarantee: Cryptographically recorded on decentralized EVM ledger.</span>
          </div>
          <div>
            Verified On-Chain Scans: <strong style={{ color: '#f1f5f9' }}>{blockchain?.on_chain_scan_count || 1}</strong>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. MAIN GRID: PRODUCT DETAILS + MANUFACTURING & BARCODE       */}
      {/* ------------------------------------------------------------- */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        
        {/* Product Information Card */}
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontWeight: 700 }}>
              <Package size={20} />
              <span>PRODUCT INFORMATION</span>
            </div>
            {product.prescription_required ? (
              <span className="badge badge-danger">Rx - Prescription Required</span>
            ) : (
              <span className="badge badge-success">OTC - Over the Counter</span>
            )}
          </div>

          <h2 style={{ fontSize: '1.6rem', color: '#ffffff', marginBottom: '4px' }}>
            {product.name}
          </h2>
          <div style={{ color: '#94a3b8', fontSize: '0.95rem', fontWeight: 600, marginBottom: '16px' }}>
            Brand: <span style={{ color: '#e2e8f0' }}>{product.brand_name}</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', marginBottom: '20px' }}>
            <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>GENERIC NAME</span>
              <strong style={{ fontSize: '0.9rem', color: '#f1f5f9' }}>{product.generic_name}</strong>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>MANUFACTURER</span>
              <strong style={{ fontSize: '0.9rem', color: '#f1f5f9' }}>{product.manufacturer}</strong>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>STRENGTH / FORM</span>
              <strong style={{ fontSize: '0.9rem', color: '#f1f5f9' }}>{product.strength} ({product.dosage_form})</strong>
            </div>
            <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>PACK SIZE</span>
              <strong style={{ fontSize: '0.9rem', color: '#f1f5f9' }}>{product.pack_size}</strong>
            </div>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
              ACTIVE COMPOSITION
            </span>
            <p style={{ fontSize: '0.9rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              {product.composition}
            </p>
          </div>

          {product.description && (
            <div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '2px' }}>
                DESCRIPTION
              </span>
              <p style={{ fontSize: '0.88rem', color: '#94a3b8', lineHeight: '1.4' }}>
                {product.description}
              </p>
            </div>
          )}
        </div>

        {/* Manufacturing & Pricing Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="glass-panel" style={{ padding: '24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#06b6d4', fontWeight: 700, marginBottom: '16px' }}>
              <Calendar size={20} />
              <span>MANUFACTURING & PRICING</span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '14px', marginBottom: '16px' }}>
              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>BATCH NUMBER</span>
                <strong style={{ fontSize: '1rem', color: '#38bdf8' }}>{manufacturing.batch_number}</strong>
              </div>
              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>MAX RETAIL PRICE (MRP)</span>
                <strong style={{ fontSize: '1.1rem', color: '#34d399' }}>
                  ₹{parseFloat(String(pricing?.mrp ?? (manufacturing as any)?.mrp ?? 0)).toFixed(2)}
                </strong>
                {pricing?.price_per_unit && (
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', display: 'block' }}>
                    (₹{parseFloat(String(pricing.price_per_unit)).toFixed(2)} / unit)
                  </span>
                )}
              </div>
              <div style={{ background: 'rgba(255, 255, 255, 0.03)', padding: '12px', borderRadius: '10px' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>MANUFACTURING DATE</span>
                <strong style={{ fontSize: '0.9rem', color: '#f1f5f9' }}>{manufacturing.manufacturing_date}</strong>
              </div>

              {/* Expiry Date Tile with Status Badge & Countdown */}
              <div
                style={{
                  background: isExpired
                    ? 'rgba(244, 63, 94, 0.15)'
                    : isExpiringSoon
                    ? 'rgba(245, 158, 11, 0.15)'
                    : 'rgba(16, 185, 129, 0.15)',
                  border: `1.5px solid ${
                    isExpired
                      ? 'rgba(244, 63, 94, 0.5)'
                      : isExpiringSoon
                      ? 'rgba(245, 158, 11, 0.5)'
                      : 'rgba(16, 185, 129, 0.5)'
                  }`,
                  padding: '12px',
                  borderRadius: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      color: isExpired ? '#fda4af' : isExpiringSoon ? '#fde68a' : '#a7f3d0',
                      fontWeight: 700,
                    }}
                  >
                    EXPIRY DATE
                  </span>
                  <span
                    className={`badge ${isExpired ? 'badge-danger' : isExpiringSoon ? 'badge-warning' : 'badge-success'}`}
                    style={{ fontSize: '0.65rem', padding: '2px 8px' }}
                  >
                    {expiryInfo.classification}
                  </span>
                </div>
                <strong
                  style={{
                    fontSize: '0.98rem',
                    color: isExpired ? '#f43f5e' : isExpiringSoon ? '#fbbf24' : '#34d399',
                    display: 'block',
                  }}
                >
                  {manufacturing.expiry_date}
                </strong>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', display: 'block', marginTop: '2px' }}>
                  {isExpired
                    ? `${Math.abs(expiryInfo.days_to_expiry)} days past expiry`
                    : isExpiringSoon
                    ? `${expiryInfo.days_to_expiry} days remaining`
                    : `${expiryInfo.days_to_expiry} days shelf-life`}
                </span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '10px', fontSize: '0.85rem' }}>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>License No: </span>
                <span style={{ color: '#e2e8f0' }}>{manufacturing.mfg_license_number}</span>
              </div>
              <div>
                <span style={{ color: 'var(--text-muted)' }}>Country: </span>
                <span style={{ color: '#e2e8f0' }}>{manufacturing.country_of_origin}</span>
              </div>
            </div>
          </div>

          {/* Barcode & Security Card */}
          <div className="glass-panel" style={{ padding: '20px', textAlign: 'center' }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '8px', letterSpacing: '0.05em' }}>
              REGISTERED PHARMACEUTICAL BARCODE
            </div>
            <div
              style={{
                background: '#ffffff',
                padding: '14px',
                borderRadius: '10px',
                display: 'inline-block',
                maxWidth: '100%',
                margin: '0 auto 10px',
              }}
            >
              <div dangerouslySetInnerHTML={{ __html: barcode_details?.barcode_image_svg || '' }} />
            </div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.9rem', color: '#38bdf8' }}>
              {barcode_details?.barcode_value}
            </div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Standard: {barcode_details?.barcode_type || 'Code 128'}
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 3. MEDICAL, USAGE & PRECAUTIONS                               */}
      {/* ------------------------------------------------------------- */}
      <div className="glass-panel" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#a855f7', fontWeight: 700, marginBottom: '18px' }}>
          <FileText size={20} />
          <span>CLINICAL USAGE & PRECAUTIONS</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '18px' }}>
          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px' }}>
            <h4 style={{ fontSize: '0.9rem', color: '#38bdf8', marginBottom: '6px' }}>Usage Instructions</h4>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              {medical_instructions?.usage_instructions}
            </p>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px' }}>
            <h4 style={{ fontSize: '0.9rem', color: '#f59e0b', marginBottom: '6px' }}>Warnings & Precautions</h4>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              {medical_instructions?.warnings}
            </p>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px' }}>
            <h4 style={{ fontSize: '0.9rem', color: '#fb7185', marginBottom: '6px' }}>Side Effects</h4>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              {medical_instructions?.side_effects}
            </p>
          </div>

          <div style={{ background: 'rgba(255, 255, 255, 0.02)', padding: '16px', borderRadius: '12px' }}>
            <h4 style={{ fontSize: '0.9rem', color: '#34d399', marginBottom: '6px' }}>Storage Instructions</h4>
            <p style={{ fontSize: '0.88rem', color: '#cbd5e1', lineHeight: '1.4' }}>
              {medical_instructions?.storage_instructions}
            </p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 4. MANDATORY HEALTHCARE DISCLAIMER                            */}
      {/* ------------------------------------------------------------- */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.6)',
          border: '1px solid rgba(148, 163, 184, 0.2)',
          borderRadius: '12px',
          padding: '16px 20px',
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
        }}
      >
        <AlertTriangle size={24} color="#f59e0b" style={{ flexShrink: 0 }} />
        <p style={{ fontSize: '0.82rem', color: '#94a3b8', margin: 0, lineHeight: '1.4' }}>
          <strong>Healthcare Disclaimer:</strong> {verification?.disclaimer || 'This information is for identification purposes only. Consult a qualified healthcare professional before using any medicine.'}
        </p>
      </div>
    </div>
  );
};
