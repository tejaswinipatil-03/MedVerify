import React, { useRef, useState, useEffect } from 'react';
import { X, Download, Printer, CheckCircle, Tag, Calendar, ShieldCheck } from 'lucide-react';
import { api } from '../services/api.js';

interface BarcodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  barcodeValue: string;
  barcodeSvg?: string | null;
  productName: string;
  brandName?: string;
  batchNumber: string;
  expiryDate: string;
  mrp?: number | string;
}

export const BarcodeModal: React.FC<BarcodeModalProps> = ({
  isOpen,
  onClose,
  barcodeValue,
  barcodeSvg,
  productName,
  brandName,
  batchNumber,
  expiryDate,
  mrp,
}) => {
  const printRef = useRef<HTMLDivElement>(null);
  const [resolvedMrp, setResolvedMrp] = useState<number>(() => parseFloat(String(mrp || 0)));

  useEffect(() => {
    const val = parseFloat(String(mrp || 0));
    setResolvedMrp(val);

    // If mrp is 0 or missing, automatically fetch real batch mrp from backend
    if (val <= 0 && barcodeValue) {
      api.get(`/user/medicines/${barcodeValue}`)
        .then((res) => {
          const apiMrp = res.data?.data?.pricing?.mrp ?? res.data?.pricing?.mrp;
          if (apiMrp !== undefined && apiMrp !== null && !isNaN(Number(apiMrp))) {
            setResolvedMrp(parseFloat(String(apiMrp)));
          }
        })
        .catch(() => {});
    }
  }, [mrp, barcodeValue, isOpen]);

  if (!isOpen) return null;

  const handleDownloadSvg = () => {
    if (!barcodeSvg) return;
    const blob = new Blob([barcodeSvg], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Barcode_${barcodeValue}.svg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPng = async () => {
    try {
      const response = await fetch(`/api/admin/batches/0/barcode?format=png`);
      // Or convert svg to png via canvas
      const svg = barcodeSvg || '';
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const URL_ = window.URL || window.webkitURL || window;
      const blobURL = URL_.createObjectURL(svgBlob);
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = image.width || 600;
        canvas.height = image.height || 260;
        const context = canvas.getContext('2d');
        if (context) {
          context.fillStyle = '#ffffff';
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0);
          const pngUrl = canvas.toDataURL('image/png');
          const downloadLink = document.createElement('a');
          downloadLink.href = pngUrl;
          downloadLink.download = `Barcode_${barcodeValue}.png`;
          document.body.appendChild(downloadLink);
          downloadLink.click();
          document.body.removeChild(downloadLink);
        }
      };
      image.src = blobURL;
    } catch (e) {
      console.error('PNG conversion failed:', e);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      zIndex: 100,
      backgroundColor: 'rgba(0, 0, 0, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px',
    }}>
      <div className="glass-panel" style={{
        maxWidth: '560px',
        width: '100%',
        padding: '30px',
        background: '#0f172a',
        border: '1px solid rgba(16, 185, 129, 0.3)',
        borderRadius: '20px',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.6), 0 0 30px rgba(16, 185, 129, 0.15)',
        position: 'relative',
      }}>
        {/* Close Button */}
        <button
          onClick={onClose}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            background: 'rgba(255, 255, 255, 0.1)',
            borderRadius: '50%',
            width: '36px',
            height: '36px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--text-secondary)',
          }}
        >
          <X size={20} />
        </button>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '56px',
            height: '56px',
            borderRadius: '16px',
            background: 'rgba(16, 185, 129, 0.15)',
            color: '#10b981',
            marginBottom: '14px',
          }}>
            <CheckCircle size={32} />
          </div>
          <h2 style={{ fontSize: '1.5rem', marginBottom: '6px' }}>Automatic Barcode Generated</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
            Unique pharmaceutical identifier assigned and registered in database.
          </p>
        </div>

        {/* Printable Barcode Label Card */}
        <div
          ref={printRef}
          id="printable-barcode-label"
          style={{
            background: '#ffffff',
            color: '#0f172a',
            padding: '24px',
            borderRadius: '14px',
            boxShadow: 'inset 0 0 0 1px rgba(0, 0, 0, 0.1)',
            marginBottom: '24px',
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '2px', color: '#0f172a' }}>
            {productName}
          </div>
          {brandName && (
            <div style={{ fontSize: '0.85rem', color: '#64748b', fontWeight: 600, marginBottom: '12px' }}>
              Brand: {brandName}
            </div>
          )}

          {/* SVG Render Container */}
          <div
            style={{
              padding: '10px 0',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              minHeight: '120px',
            }}
            dangerouslySetInnerHTML={{ __html: barcodeSvg || '' }}
          />

          {/* Metadata badges inside label */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '8px',
            marginTop: '12px',
            paddingTop: '12px',
            borderTop: '1px dashed #cbd5e1',
            fontSize: '0.78rem',
            textAlign: 'left',
          }}>
            <div>
              <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>BATCH NO.</span>
              <strong style={{ color: '#0f172a' }}>{batchNumber}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>EXPIRY DATE</span>
              <strong style={{ color: '#0f172a' }}>{expiryDate}</strong>
            </div>
            <div>
              <span style={{ color: '#64748b', display: 'block', fontSize: '0.7rem' }}>MRP</span>
              <strong style={{ color: '#059669' }}>
                ₹{resolvedMrp > 0 ? resolvedMrp.toFixed(2) : (parseFloat(String(mrp || 0)) > 0 ? parseFloat(String(mrp)).toFixed(2) : '0.00')}
              </strong>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
          <button onClick={handleDownloadSvg} className="btn btn-secondary">
            <Download size={16} />
            SVG Vector
          </button>
          <button onClick={handleDownloadPng} className="btn btn-secondary">
            <Download size={16} />
            PNG Image
          </button>
          <button onClick={handlePrint} className="btn btn-primary">
            <Printer size={16} />
            Print Label
          </button>
        </div>
      </div>
    </div>
  );
};
