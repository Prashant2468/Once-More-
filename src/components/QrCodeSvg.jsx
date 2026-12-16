import React, { useMemo } from 'react';
import QRCode from 'qrcode';
import { getInitials } from '../utils/formatters';

export function QrCodeSvg({
  value,
  size = 180,
  fgColor = '#111317',
  bgColor = '#FFFFFF',
  className = '',
  id,
}) {
  const { modulesCount, cells } = useMemo(() => {
    try {
      const qr = QRCode.create(value || 'https://oncemore.in', {
        errorCorrectionLevel: 'M',
      });
      const count = qr.modules.size;
      const filled = [];
      for (let r = 0; r < count; r++) {
        for (let c = 0; c < count; c++) {
          if (qr.modules.get(r, c)) {
            filled.push({ r, c });
          }
        }
      }
      return { modulesCount: count, cells: filled };
    } catch {
      return { modulesCount: 21, cells: [] };
    }
  }, [value]);

  const quietZone = 2;
  const totalView = modulesCount + quietZone * 2;

  return (
    <svg
      id={id}
      width={size}
      height={size}
      viewBox={`0 0 ${totalView} ${totalView}`}
      shapeRendering="crispEdges"
      className={className}
      role="img"
      aria-label={`Scannable QR code for ${value}`}
    >
      <rect width={totalView} height={totalView} fill={bgColor} />
      {cells.map(({ r, c }) => (
        <rect
          key={`${r}-${c}`}
          x={c + quietZone}
          y={r + quietZone}
          width="1"
          height="1"
          fill={fgColor}
        />
      ))}
    </svg>
  );
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImg(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export async function downloadFullPosterPng({
  qrValue,
  shopName = 'Once More Shop',
  shopCategory = 'Loyalty Partner',
  shopCity = '',
  shopCode = '',
  shopColor = '#F75D3E',
  logoUrl = '',
  platformName = 'Once More',
  filename = 'once-more-qr-poster.png',
}) {
  const W = 900;
  const H = 1220;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Outer card background
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, 0, 0, W, H, 48);
  ctx.fill();

  // Outer card border
  ctx.strokeStyle = '#111317';
  ctx.lineWidth = 8;
  drawRoundedRect(ctx, 4, 4, W - 8, H - 8, 44);
  ctx.stroke();

  // Dark Header Banner
  const headerH = 310;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(48, 4);
  ctx.arcTo(W - 4, 4, W - 4, 48, 44);
  ctx.lineTo(W - 4, headerH);
  ctx.lineTo(4, headerH);
  ctx.lineTo(4, 48);
  ctx.arcTo(4, 4, 48, 4, 44);
  ctx.closePath();
  ctx.clip();

  ctx.fillStyle = '#111317';
  ctx.fillRect(0, 0, W, headerH);

  // Decorative Coral Glow in header
  const grad = ctx.createRadialGradient(W - 80, 40, 20, W - 80, 40, 240);
  grad.addColorStop(0, 'rgba(247, 93, 62, 0.35)');
  grad.addColorStop(1, 'rgba(247, 93, 62, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, headerH);
  ctx.restore();

  // Shop Logo Box in Header
  const logoSize = 112;
  const logoX = (W - logoSize) / 2;
  const logoY = 56;

  if (logoUrl) {
    try {
      const logoImg = await loadImg(logoUrl);
      ctx.save();
      drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 28);
      ctx.clip();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(logoX, logoY, logoSize, logoSize);
      ctx.drawImage(logoImg, logoX, logoY, logoSize, logoSize);
      ctx.restore();
    } catch {
      ctx.fillStyle = shopColor || '#F75D3E';
      drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 28);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 42px Inter, Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(getInitials(shopName), W / 2, logoY + logoSize / 2 + 2);
    }
  } else {
    ctx.fillStyle = shopColor || '#F75D3E';
    drawRoundedRect(ctx, logoX, logoY, logoSize, logoSize, 28);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 42px Inter, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(getInitials(shopName), W / 2, logoY + logoSize / 2 + 2);
  }

  // Category & City subtitle
  ctx.fillStyle = '#F75D3E';
  ctx.font = 'bold 20px Inter, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const metaLine = [shopCategory, shopCity].filter(Boolean).join(' • ').toUpperCase();
  ctx.fillText(metaLine, W / 2, 212);

  // Shop Name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 44px Inter, Arial, sans-serif';
  ctx.fillText(shopName, W / 2, 268);

  // Coral Pill Badge: Digital Loyalty Club
  const pillW = 300;
  const pillH = 48;
  ctx.fillStyle = '#FFF1EE';
  drawRoundedRect(ctx, (W - pillW) / 2, 360, pillW, pillH, 24);
  ctx.fill();
  ctx.fillStyle = '#F75D3E';
  ctx.font = 'bold 21px Inter, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('★  Digital Loyalty Club', W / 2, 385);

  // Headline & Evergreen Copy
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#111317';
  ctx.font = '800 38px Inter, Arial, sans-serif';
  ctx.fillText('Scan to Join Our Loyalty Program', W / 2, 468);

  ctx.fillStyle = '#6B7280';
  ctx.font = '500 22px Inter, Arial, sans-serif';
  ctx.fillText('Collect digital stamps on every visit & unlock exclusive rewards.', W / 2, 510);

  // QR Frame Box
  const qrBoxSize = 460;
  const qrBoxX = (W - qrBoxSize) / 2;
  const qrBoxY = 560;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.fill();
  ctx.strokeStyle = '#F75D3E';
  ctx.lineWidth = 4;
  drawRoundedRect(ctx, qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 36);
  ctx.stroke();

  const qrDataUrl = await QRCode.toDataURL(qrValue || 'https://oncemore.in', {
    width: 400,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#111317', light: '#FFFFFF' },
  });
  const qrImg = await loadImg(qrDataUrl);
  ctx.drawImage(qrImg, qrBoxX + 30, qrBoxY + 30, 400, 400);

  // Footer Divider & Brand Strip
  ctx.strokeStyle = '#E5E7EB';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(70, 1090);
  ctx.lineTo(W - 70, 1090);
  ctx.stroke();

  // Brand dot + Platform Name
  ctx.fillStyle = '#F75D3E';
  drawRoundedRect(ctx, 70, 1126, 44, 44, 12);
  ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(92, 1148, 12, 0.2, Math.PI * 1.75);
  ctx.stroke();

  ctx.fillStyle = '#111317';
  ctx.font = '800 26px Inter, Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(platformName, 128, 1157);

  ctx.fillStyle = '#9CA3AF';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(shopCode || '', W - 70, 1156);

  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
