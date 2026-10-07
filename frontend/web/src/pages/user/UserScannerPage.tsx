import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { api } from '../../services/api.js';
import { VerificationResult } from '../../types/index.js';
import { MedicineDetailsCard } from '../../components/MedicineDetailsCard.js';
import {
  Camera,
  Upload,
  ScanLine,
  RefreshCw,
  AlertCircle,
  Clock,
  CheckCircle2,
  XCircle,
  HelpCircle,
  SwitchCamera,
  X,
  Sparkles,
  History,
  ArrowRight,
  Trash2,
  Search,
} from 'lucide-react';

export const UserScannerPage: React.FC = () => {
  // Scanner Mode: 'IDLE' | 'CAMERA' | 'UPLOAD'
  const [activeMode, setActiveMode] = useState<'IDLE' | 'CAMERA' | 'UPLOAD'>('IDLE');

  // Video / Camera states
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const zxingReaderRef = useRef<BrowserMultiFormatReader | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');

  // Upload file state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedImagePreview, setSelectedImagePreview] = useState<string | null>(null);

  // Verification & feedback states
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Verifying barcode...');
  const [error, setError] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [manualBarcode, setManualBarcode] = useState('');

  // Scan History
  const [recentScans, setRecentScans] = useState<any[]>([]);
  const [recentSearchQuery, setRecentSearchQuery] = useState('');

  useEffect(() => {
    fetchRecentScans();
    return () => {
      stopCameraStream();
    };
  }, []);

  const fetchRecentScans = async () => {
    try {
      const response = await api.get('/user/recent-scans');
      if (response.data.success) {
        setRecentScans(response.data.data);
      }
    } catch (e) {
      console.error('Failed to load recent scans:', e);
    }
  };

  /**
   * Stop camera stream and ZXing video loop
   */
  const stopCameraStream = () => {
    if (zxingReaderRef.current) {
      try {
        // ZXing cleanup
      } catch {}
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  };

  /**
   * OPTION 1: START CAMERA ("Take Photo")
   */
  const handleStartCamera = async () => {
    setError(null);
    setVerificationResult(null);
    setActiveMode('CAMERA');

    try {
      stopCameraStream();

      const constraints: MediaStreamConstraints = {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      };

      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      // Initialize real-time continuous video reader
      const reader = new BrowserMultiFormatReader();
      zxingReaderRef.current = reader;

      reader.decodeFromVideoElement(videoRef.current!, (result, err) => {
        if (result) {
          const barcodeText = result.getText();
          stopCameraStream();
          setActiveMode('IDLE');
          handleVerifyBarcode(barcodeText, 'CAMERA');
        }
      });
    } catch (err: any) {
      console.error('Camera access error:', err);
      setError('Unable to access device camera. Please check camera permissions or try uploading a photo instead.');
    }
  };

  /**
   * Switch between front and back camera
   */
  const handleToggleCamera = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    setTimeout(() => {
      handleStartCamera();
    }, 200);
  };

  /**
   * Capture photo frame manually from camera stream
   */
  const handleCaptureFrame = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    stopCameraStream();
    setActiveMode('IDLE');

    canvas.toBlob(async (blob) => {
      if (blob) {
        await handleProcessImageFile(new File([blob], 'captured_photo.jpg', { type: 'image/jpeg' }));
      }
    }, 'image/jpeg', 0.95);
  };

  /**
   * OPTION 2: UPLOAD IMAGE ("Upload Image")
   */
  const handleUploadClick = () => {
    setError(null);
    setVerificationResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      await handleProcessImageFile(file);
    }
  };

  /**
   * Process uploaded/captured image file: try client decode, fallback to backend
   */
  const handleProcessImageFile = async (file: File) => {
    setLoading(true);
    setLoadingMessage('Processing image and detecting barcode...');
    setError(null);
    setVerificationResult(null);

    // Create local image preview
    const previewUrl = URL.createObjectURL(file);
    setSelectedImagePreview(previewUrl);

    try {
      // 1. Send to backend endpoint for server-side decoding with Jimp & ZXing
      const formData = new FormData();
      formData.append('image', file);

      const response = await api.post('/user/scan-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (response.data.success) {
        setVerificationResult(response.data.data);
        fetchRecentScans();
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      const msg = err.response?.data?.message || 'No recognizable barcode detected in the uploaded image. Please ensure the barcode is clear and well-lit.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Direct barcode lookup
   */
  const handleVerifyBarcode = async (barcode: string, method: 'CAMERA' | 'UPLOAD') => {
    setLoading(true);
    setLoadingMessage(`Verifying barcode ${barcode} in database...`);
    setError(null);
    setVerificationResult(null);

    try {
      const response = await api.get(`/user/medicines/${encodeURIComponent(barcode)}?method=${method}`);
      if (response.data.success) {
        setVerificationResult(response.data.data);
        fetchRecentScans();
      }
    } catch (err: any) {
      console.error('Lookup error:', err);
      const msg = err.response?.data?.message || `Barcode "${barcode}" is not registered in the system database.`;
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '36px 20px', maxWidth: '1000px' }}>
      {/* Title Header */}
      <div style={{ textAlign: 'center', marginBottom: '32px' }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(16, 185, 129, 0.12)',
          border: '1px solid rgba(16, 185, 129, 0.3)',
          color: '#34d399',
          padding: '6px 14px',
          borderRadius: '9999px',
          fontSize: '0.85rem',
          fontWeight: 600,
          marginBottom: '14px',
        }}>
          <ScanLine size={16} />
          AUTHENTICITY & EXPIRY CHECKER
        </div>
        <h1 style={{ fontSize: '2.4rem', marginBottom: '8px' }}>Medicine Barcode Scanner</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1rem', maxWidth: '580px', margin: '0 auto' }}>
          Select an option below to scan or upload a pharmaceutical barcode. The system verifies batch registration, shelf-life validity, and safety warnings in real-time.
        </p>
        <div style={{ marginTop: '16px', display: 'flex', justifyContent: 'center' }}>
          <Link
            to="/medicines"
            className="btn btn-secondary"
            style={{
              padding: '8px 18px',
              fontSize: '0.88rem',
              borderRadius: '9999px',
              background: 'rgba(15, 23, 42, 0.6)',
              borderColor: 'rgba(56, 189, 248, 0.35)',
              color: '#38bdf8',
              gap: '8px',
              boxShadow: '0 4px 12px rgba(0, 0, 0, 0.2)',
            }}
          >
            <Search size={16} />
            Search Registered Medicines Directory (By Name, Brand, Generic, Manufacturer, Batch) →
          </Link>
        </div>
      </div>

      {/* TWO INDEPENDENT OPTIONS (Per Requirement 2.B) */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '20px',
        marginBottom: '32px',
      }}>
        
        {/* OPTION 1: TAKE PHOTO */}
        <div
          className="glass-panel"
          style={{
            padding: '28px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: activeMode === 'CAMERA' ? '2px solid #10b981' : '1px solid var(--border-subtle)',
            background: activeMode === 'CAMERA' ? 'rgba(16, 185, 129, 0.05)' : undefined,
          }}
        >
          <div>
            <div style={{
              width: '68px',
              height: '68px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: '0 8px 24px rgba(16, 185, 129, 0.3)',
            }}>
              <Camera size={34} />
            </div>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>Option 1: Click a Photo</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '20px' }}>
              Open device camera, align the barcode in the viewfinder, and snap or auto-detect instantly.
            </p>
          </div>

          <button
            id="btn-take-photo"
            type="button"
            onClick={handleStartCamera}
            className="btn btn-primary"
            style={{ width: '100%', padding: '12px', fontSize: '1rem' }}
          >
            <Camera size={20} />
            <span>Take Photo</span>
          </button>
        </div>

        {/* OPTION 2: UPLOAD IMAGE */}
        <div
          className="glass-panel"
          style={{
            padding: '28px',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            border: '1px solid var(--border-subtle)',
          }}
        >
          <div>
            <div style={{
              width: '68px',
              height: '68px',
              borderRadius: '20px',
              background: 'linear-gradient(135deg, #06b6d4 0%, #0284c7 100%)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 16px',
              boxShadow: '0 8px 24px rgba(6, 182, 212, 0.3)',
            }}>
              <Upload size={34} />
            </div>
            <h2 style={{ fontSize: '1.3rem', marginBottom: '6px' }}>Option 2: Upload a Photo</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: '20px' }}>
              Select an existing medicine or packaging picture from your gallery or computer files.
            </p>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />

          <button
            id="btn-upload-image"
            type="button"
            onClick={handleUploadClick}
            className="btn btn-secondary"
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '1rem',
              borderColor: 'rgba(6, 182, 212, 0.4)',
              color: '#38bdf8',
            }}
          >
            <Upload size={20} />
            <span>Upload Image</span>
          </button>
        </div>
      </div>

      {/* DIRECT BARCODE LOOKUP & QUICK TEST PRESETS */}
      <div
        className="glass-panel"
        style={{
          padding: '20px 24px',
          marginBottom: '32px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#f1f5f9', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <ScanLine size={18} color="#10b981" />
            <span>Barcode Direct Verification / Lookup</span>
          </div>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            Enter barcode identifier or click sample presets below:
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (manualBarcode.trim()) {
              handleVerifyBarcode(manualBarcode.trim(), 'CAMERA');
            }
          }}
          style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}
        >
          <input
            id="input-manual-barcode"
            type="text"
            placeholder="Enter barcode string (e.g., MED-20261004-941600)..."
            value={manualBarcode}
            onChange={(e) => setManualBarcode(e.target.value)}
            style={{
              flex: 1,
              minWidth: '240px',
              padding: '10px 14px',
              borderRadius: '10px',
              background: 'rgba(15, 23, 42, 0.8)',
              border: '1px solid var(--border-subtle)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.95rem',
            }}
          />
          <button
            id="btn-verify-barcode"
            type="submit"
            className="btn btn-primary"
            style={{ padding: '10px 20px', whiteSpace: 'nowrap' }}
          >
            Verify Expiry & Batch
          </button>
        </form>

        {/* Quick Sample Test Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', paddingTop: '4px' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Quick Presets:</span>
          <button
            id="btn-test-valid"
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setManualBarcode('MED-20261004-905535');
              handleVerifyBarcode('MED-20261004-905535', 'CAMERA');
            }}
            style={{ padding: '5px 12px', fontSize: '0.78rem', color: '#34d399', borderColor: 'rgba(16, 185, 129, 0.4)' }}
          >
            ✓ Test VALID (AUG-24K09)
          </button>
          <button
            id="btn-test-expiring-soon"
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setManualBarcode('MED-20261004-920815');
              handleVerifyBarcode('MED-20261004-920815', 'CAMERA');
            }}
            style={{ padding: '5px 12px', fontSize: '0.78rem', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.4)' }}
          >
            ⏳ Test EXPIRING SOON (feb-2026)
          </button>
          <button
            id="btn-test-expired"
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setManualBarcode('MED-20261004-941600');
              handleVerifyBarcode('MED-20261004-941600', 'CAMERA');
            }}
            style={{ padding: '5px 12px', fontSize: '0.78rem', color: '#f43f5e', borderColor: 'rgba(244, 63, 94, 0.4)' }}
          >
            ⛔ Test EXPIRED (AUG-23H02)
          </button>
        </div>
      </div>

      {/* ACTIVE CAMERA VIEWFINDER MODAL / CONTAINER */}
      {activeMode === 'CAMERA' && (
        <div className="glass-panel" style={{
          padding: '24px',
          marginBottom: '32px',
          border: '1px solid rgba(16, 185, 129, 0.4)',
          position: 'relative',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#ef4444', animation: 'pulse 1.5s infinite' }} />
              <strong style={{ fontSize: '1rem', color: '#ffffff' }}>Live Camera Viewfinder</strong>
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                onClick={handleToggleCamera}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                title="Switch camera"
              >
                <SwitchCamera size={16} />
                Flip Camera
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCameraStream();
                  setActiveMode('IDLE');
                }}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem' }}
              >
                <X size={16} />
                Close
              </button>
            </div>
          </div>

          {/* Viewfinder Window */}
          <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '640px',
            margin: '0 auto',
            borderRadius: '16px',
            overflow: 'hidden',
            background: '#000000',
            aspectRatio: '16 / 9',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.7)',
          }}>
            <video
              ref={videoRef}
              playsInline
              muted
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />

            {/* Laser scanning beam */}
            <div className="laser-beam" />

            {/* Reticle corners */}
            <div className="viewfinder-corner viewfinder-tl" />
            <div className="viewfinder-corner viewfinder-tr" />
            <div className="viewfinder-corner viewfinder-bl" />
            <div className="viewfinder-corner viewfinder-br" />

            {/* Guidance Text */}
            <div style={{
              position: 'absolute',
              bottom: '16px',
              left: 0,
              right: 0,
              textAlign: 'center',
              color: '#ffffff',
              fontSize: '0.82rem',
              background: 'rgba(0, 0, 0, 0.6)',
              padding: '6px 12px',
              pointerEvents: 'none',
            }}>
              Align the 1D Code 128 barcode within the green frame
            </div>
          </div>

          {/* Manual Snapshot Shutter Button */}
          <div style={{ textAlign: 'center', marginTop: '16px' }}>
            <button
              type="button"
              onClick={handleCaptureFrame}
              className="btn btn-primary"
              style={{ padding: '12px 28px', fontSize: '0.95rem' }}
            >
              <Camera size={18} />
              Capture High-Res Photo & Scan
            </button>
          </div>
        </div>
      )}

      {/* LOADING INDICATOR */}
      {loading && (
        <div className="glass-panel" style={{
          padding: '40px',
          textAlign: 'center',
          marginBottom: '32px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '16px',
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid rgba(16, 185, 129, 0.2)',
            borderTopColor: '#10b981',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
          }} />
          <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          <div style={{ fontSize: '1.1rem', fontWeight: 600, color: '#ffffff' }}>
            {loadingMessage}
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            Cross-referencing database pharmaceutical records & safety indices...
          </div>
        </div>
      )}

      {/* ERROR / UNREGISTERED ALERT */}
      {error && !loading && (
        <div style={{
          background: 'rgba(244, 63, 94, 0.15)',
          border: '1px solid rgba(244, 63, 94, 0.4)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '32px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '16px',
          boxShadow: 'var(--shadow-md)',
        }}>
          <XCircle size={32} color="#f43f5e" style={{ flexShrink: 0, marginTop: '2px' }} />
          <div>
            <h3 style={{ fontSize: '1.15rem', color: '#fb7185', marginBottom: '6px' }}>
              Verification Alert
            </h3>
            <p style={{ color: '#f1f5f9', fontSize: '0.92rem', lineHeight: '1.4', marginBottom: '12px' }}>
              {error}
            </p>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
              Note: If this is genuine pharmaceutical packaging, ensure the barcode is cleanly focused without harsh glare. Unregistered codes may indicate unverified or counterfeit stock.
            </div>
          </div>
        </div>
      )}

      {/* VERIFIED MEDICINE DETAILS DISPLAY */}
      {verificationResult && !loading && (
        <div style={{ marginBottom: '40px' }}>
          <MedicineDetailsCard data={verificationResult} />
        </div>
      )}

      {/* RECENT SCAN HISTORY */}
      {recentScans.length > 0 && (
        <div className="glass-panel" style={{ padding: '24px' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#06b6d4' }}>
              <Clock size={20} />
              <h3 style={{ fontSize: '1.15rem', color: '#ffffff', margin: 0 }}>Recent Verification Scans</h3>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <Link
                to="/history"
                className="btn btn-secondary"
                style={{ padding: '6px 14px', fontSize: '0.82rem', color: '#38bdf8' }}
              >
                <History size={15} />
                <span>View Full Scan History</span>
                <ArrowRight size={14} />
              </Link>

              <button
                type="button"
                onClick={async () => {
                  if (window.confirm('Clear your recent scans list?')) {
                    await api.delete('/user/scan-history');
                    fetchRecentScans();
                  }
                }}
                className="btn btn-secondary"
                style={{ padding: '6px 12px', fontSize: '0.82rem', color: '#fb7185' }}
                title="Clear all recent scans"
              >
                <Trash2 size={14} />
                Clear
              </button>
            </div>
          </div>

          {/* Quick Search inside Recent Scans */}
          <div style={{ position: 'relative', marginBottom: '16px' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
              }}
            />
            <input
              type="text"
              placeholder="Search recent scans..."
              value={recentSearchQuery}
              onChange={(e) => setRecentSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 36px',
                borderRadius: '8px',
                background: 'rgba(15, 23, 42, 0.7)',
                border: '1px solid var(--border-subtle)',
                color: '#ffffff',
                fontSize: '0.85rem',
              }}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
            {recentScans
              .filter((scan) => {
                if (!recentSearchQuery.trim()) return true;
                const q = recentSearchQuery.toLowerCase();
                return (
                  scan.product_name?.toLowerCase().includes(q) ||
                  scan.barcode_value?.toLowerCase().includes(q) ||
                  scan.batch_number?.toLowerCase().includes(q)
                );
              })
              .map((scan) => (
                <div
                  key={scan.id}
                  style={{
                    background: 'rgba(255, 255, 255, 0.03)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '12px',
                    padding: '12px 14px',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = 'rgba(16, 185, 129, 0.4)';
                    e.currentTarget.style.background = 'rgba(16, 185, 129, 0.06)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = 'var(--border-subtle)';
                    e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                  }}
                >
                  <div
                    style={{ flex: 1 }}
                    onClick={() => handleVerifyBarcode(scan.barcode_value, scan.scan_method)}
                  >
                    <div style={{ fontWeight: 600, color: '#f1f5f9', fontSize: '0.9rem' }}>
                      {scan.product_name || 'Unregistered Product'}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                      {scan.barcode_value}
                    </div>
                    {scan.expiry_date && (
                      <div style={{ fontSize: '0.72rem', color: scan.status === 'EXPIRED' ? '#f43f5e' : '#94a3b8', marginTop: '2px' }}>
                        Exp: {scan.expiry_date}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span
                      className={`badge ${
                        scan.expiry_status === 'EXPIRED' || scan.status === 'EXPIRED'
                          ? 'badge-danger'
                          : scan.expiry_status === 'EXPIRING SOON'
                          ? 'badge-warning'
                          : 'badge-success'
                      }`}
                      style={{ fontSize: '0.72rem' }}
                    >
                      {scan.expiry_status || scan.status}
                    </span>

                    <button
                      type="button"
                      onClick={async (e) => {
                        e.stopPropagation();
                        await api.delete(`/user/scan-history/${scan.id}`);
                        fetchRecentScans();
                      }}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--text-muted)',
                        cursor: 'pointer',
                        padding: '4px',
                        display: 'flex',
                        alignItems: 'center',
                      }}
                      title="Delete from history"
                      onMouseEnter={(e) => (e.currentTarget.style.color = '#f43f5e')}
                      onMouseLeave={(e) => (e.currentTarget.style.color = 'var(--text-muted)')}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
