import { useState } from 'react';
import {
  QrCode,
  Copy,
  Check,
  Upload,
  ZoomIn,
  Download,
  RefreshCw,
  AlertCircle,
  IndianRupee,
} from 'lucide-react';
import Modal from '../common/Modal';
import { ACCEPTED_IMAGE_TYPES, MAX_IMAGE_SIZE_BYTES } from '../../lib/constants';
import { formatINR } from '../../lib/formatters';

export default function PaymentSection({
  fee = 1000,
  upiId = '',
  qrCodeUrl = '',
  transactionId,
  onTransactionIdChange,
  screenshotPreview,
  onScreenshotSelect,
  error,
}) {
  const [copied, setCopied] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [fileError, setFileError] = useState('');

  function handleCopyUpi() {
    if (!upiId) return;
    navigator.clipboard.writeText(upiId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleFileChange(e) {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
      setFileError('Unsupported file format. Please upload JPG, JPEG, PNG, or WEBP.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFileError('Screenshot size must be under 5 MB.');
      return;
    }
    onScreenshotSelect(file);
  }

  return (
    <div className="rounded-2xl bg-[#111827] border border-[#D4AF37]/40 p-6 sm:p-8 space-y-6 shadow-gold">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/10">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#D4AF37]">
            Mandatory Registration Fee
          </span>
          <h3 className="font-heading text-2xl font-bold text-white mt-1">
            Payment & Verification Upload
          </h3>
        </div>
        <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40">
          <IndianRupee className="h-5 w-5 text-[#F3D778]" />
          <span className="font-display text-3xl font-bold text-[#F3D778] leading-none">
            {formatINR(fee)}
          </span>
        </div>
      </div>

      <div className="rounded-xl bg-[#080B14] border border-white/10 p-4 text-sm text-gray-300 leading-relaxed">
        Pay {formatINR(fee)} registration fees using the QR code or UPI ID below. After completing
        your payment, upload a screenshot of the successful transaction and enter your transaction
        reference number.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: QR Code & UPI */}
        <div className="rounded-xl bg-[#080B14] border border-white/10 p-5 flex flex-col items-center text-center space-y-4">
          <div className="text-xs uppercase tracking-widest text-gray-400 font-semibold">
            Official Tournament Payment QR
          </div>

          {qrCodeUrl ? (
            <div className="relative group">
              <img
                src={qrCodeUrl}
                alt="Tournament Payment QR Code"
                className="w-52 h-52 object-contain rounded-xl bg-white p-2 border border-[#D4AF37]/40"
              />
              <div className="flex items-center justify-center gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-200 border border-white/10 transition"
                >
                  <ZoomIn className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Enlarge
                </button>
                <a
                  href={qrCodeUrl}
                  download="tournament-payment-qr.png"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-gray-200 border border-white/10 transition"
                >
                  <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Download
                </a>
              </div>
            </div>
          ) : (
            <div className="w-52 h-52 rounded-xl border border-dashed border-white/20 flex flex-col items-center justify-center p-4 text-gray-500">
              <QrCode className="h-12 w-12 mb-2 text-[#D4AF37]/60" />
              <span className="text-xs">
                QR code can be uploaded by Admin in Website Settings. Use the UPI ID below to pay.
              </span>
            </div>
          )}

          {/* UPI ID Copy Box */}
          <div className="w-full pt-2">
            <label className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">
              Official UPI ID
            </label>
            <div className="flex items-center gap-2 bg-[#111827] border border-white/15 rounded-xl px-3 py-2.5">
              <span className="flex-1 text-left font-mono text-sm text-[#F3D778] truncate">
                {upiId || 'Not configured'}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                disabled={!upiId}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#080B14] font-semibold text-xs hover:brightness-110 disabled:opacity-50 transition"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy UPI'}
              </button>
            </div>
          </div>
        </div>

        {/* Right: Screenshot Upload & UTR */}
        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-200 mb-2">
              Upload Payment Screenshot <span className="text-red-400">*</span>
            </label>
            {screenshotPreview ? (
              <div className="relative rounded-xl border border-[#D4AF37]/40 bg-[#080B14] p-3">
                <img
                  src={screenshotPreview}
                  alt="Payment screenshot preview"
                  className="w-full h-48 object-contain rounded-lg"
                />
                <label className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer transition">
                  <RefreshCw className="h-3.5 w-3.5 text-[#D4AF37]" />
                  Replace Screenshot
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center h-48 rounded-xl border-2 border-dashed border-white/20 hover:border-[#D4AF37]/60 bg-[#080B14] cursor-pointer transition p-4 text-center">
                <Upload className="h-8 w-8 text-[#D4AF37] mb-2" />
                <span className="text-sm font-medium text-white">
                  Click to upload payment screenshot
                </span>
                <span className="text-xs text-gray-400 mt-1">
                  Supported: JPG, JPEG, PNG, WEBP (Max 5 MB)
                </span>
                <input
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            )}
            {fileError && (
              <p className="mt-2 text-xs text-red-400 flex items-center gap-1">
                <AlertCircle className="h-3.5 w-3.5" /> {fileError}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-200 mb-2">
              UPI Transaction ID / UTR Number <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={transactionId}
              onChange={(e) => onTransactionIdChange(e.target.value)}
              placeholder="e.g. 432819048123"
              className="w-full px-4 py-3 rounded-xl bg-[#080B14] border border-white/15 focus:border-[#D4AF37] focus:outline-none text-white placeholder-gray-500 font-mono text-sm"
            />
            <p className="text-xs text-gray-400 mt-1.5">
              Uploading a screenshot does not auto-verify payment. Tournament administration verifies
              every UTR manually.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      <Modal open={qrModalOpen} onClose={() => setQrModalOpen(false)} title="Scan Official QR Code" maxWidth="max-w-md">
        <div className="flex flex-col items-center space-y-4">
          <img
            src={qrCodeUrl}
            alt="Enlarged Tournament Payment QR"
            className="w-80 h-80 object-contain rounded-xl bg-white p-3"
          />
          <p className="text-sm text-gray-300 text-center">
            Pay <span className="text-[#F3D778] font-bold">{formatINR(fee)}</span> to{' '}
            <span className="font-mono text-white">{upiId}</span>
          </p>
        </div>
      </Modal>
    </div>
  );
}
