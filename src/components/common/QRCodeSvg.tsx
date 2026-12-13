import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Download } from 'lucide-react';

export function QRCodeCard({
  value,
  size = 200,
  fileName = 'aquarium-passport-qr.png',
  showDownload = true,
}: {
  value: string;
  size?: number;
  fileName?: string;
  showDownload?: boolean;
}) {
  const [dataUrl, setDataUrl] = useState<string>('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(value, {
      width: size * 2,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#061B2B',
        light: '#F3FAFA',
      },
    })
      .then((url) => {
        if (active) {
          setDataUrl(url);
          setError(null);
        }
      })
      .catch(() => {
        if (active) setError('Unable to encode QR code.');
      });
    return () => {
      active = false;
    };
  }, [value, size]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="inline-flex flex-col items-center gap-3">
      <div
        className="rounded-2xl bg-[#F3FAFA] p-3 shadow-lg border border-[#27D6C5]/40 flex items-center justify-center"
        style={{ width: size + 24, height: size + 24 }}
      >
        {error ? (
          <p className="text-xs text-[#061B2B] text-center px-2">{error}</p>
        ) : dataUrl ? (
          <img
            src={dataUrl}
            alt="Aquarium Passport QR Code"
            width={size}
            height={size}
            className="w-full h-full object-contain rounded-lg"
          />
        ) : (
          <div className="w-8 h-8 rounded-full border-2 border-[#087F8C]/30 border-t-[#087F8C] animate-spin" />
        )}
      </div>

      {showDownload && dataUrl && (
        <button
          type="button"
          onClick={handleDownload}
          className="px-3.5 py-2 rounded-lg bg-[#092D42] border border-[#75E6DA]/25 text-xs font-medium text-[#75E6DA] hover:text-[#F3FAFA] hover:border-[#27D6C5]/50 transition-colors inline-flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5" />
          Download QR PNG
        </button>
      )}
    </div>
  );
}
