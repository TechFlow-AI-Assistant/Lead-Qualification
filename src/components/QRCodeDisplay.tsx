import React, { useState } from 'react';
import { QrCode, Smartphone, Copy, Check, ExternalLink } from 'lucide-react';
import confetti from 'canvas-confetti';

interface QRCodeDisplayProps {
  url: string;
  title?: string;
  subtitle?: string;
  size?: number;
}

export const QRCodeDisplay: React.FC<QRCodeDisplayProps> = ({
  url,
  title = "Escaneie para Testar no Celular",
  subtitle = "Abra a câmera do smartphone para ver a Landing Page em tempo real",
  size = 180
}) => {
  const [copied, setCopied] = useState<boolean>(false);

  // Use high-reliability Google Chart API or QR Server API for pixel-perfect dynamic SVG/PNG QR codes
  const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(url)}&color=0B0F19&bgcolor=FFFFFF&margin=2`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    try {
      confetti({ particleCount: 25, spread: 40, origin: { y: 0.7 } });
    } catch {}
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl flex flex-col items-center text-center space-y-3 max-w-xs">
      <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
        <Smartphone className="w-4 h-4 text-amber-400" />
        <span>{title}</span>
      </div>

      <div className="bg-white p-2.5 rounded-2xl shadow-inner border border-slate-700/50 flex items-center justify-center">
        <img 
          src={qrApiUrl} 
          alt="QR Code de Demonstração" 
          width={size} 
          height={size}
          className="rounded-xl block"
          loading="lazy"
        />
      </div>

      <p className="text-[11px] text-slate-400 leading-tight max-w-[220px]">
        {subtitle}
      </p>

      <div className="flex items-center gap-2 w-full pt-1">
        <button
          onClick={handleCopyLink}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold border border-slate-700 transition cursor-pointer"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copiado!' : 'Copiar Link'}</span>
        </button>

        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs transition flex items-center justify-center cursor-pointer"
          title="Abrir link"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
};
