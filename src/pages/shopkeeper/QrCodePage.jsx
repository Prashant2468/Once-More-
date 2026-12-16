import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Copy,
  Check,
  Download,
  Printer,
  ExternalLink,
  QrCode,
  Sparkles,
} from 'lucide-react';
import { useAdmin } from '../../context/AdminContext';
import { QrCodeSvg, downloadFullPosterPng } from '../../components/QrCodeSvg';
import { BrandLogo } from '../../components/BrandLogo';
import { ShopAvatar, PageLoader } from '../../components/ui';

export function QrCodePage() {
  const { activeShopId, shopMap, platformSettings, showToast } = useAdmin();
  const shop = shopMap[activeShopId];
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 140);
    return () => clearTimeout(t);
  }, [activeShopId]);

  if (loading || !shop) {
    return <PageLoader label="Generating shop QR card..." />;
  }

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://oncemore.in';
  const joinPath = shop.qrToken ? `/join/${shop.qrToken}` : `/join/${shop.id}`;
  const fullJoinUrl = `${origin}${joinPath}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullJoinUrl);
      setCopied(true);
      showToast('URL Copied', 'Shop joining URL copied to clipboard.');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast('Copy failed', 'Please copy the URL manually from the box.', 'error');
    }
  };

  const handleDownload = async () => {
    const slug = shop.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await downloadFullPosterPng({
      qrValue: fullJoinUrl,
      shopName: shop.name,
      shopCategory: shop.category,
      shopCity: shop.city,
      shopCode: shop.id,
      shopColor: shop.logoColor,
      logoUrl: shop.logoUrl,
      platformName: platformSettings.platformName,
      filename: `${slug}-once-more-card.png`,
    });
    showToast('QR Card Downloaded', 'Full colored poster card saved as PNG.');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 print:hidden">
        <div>
          <h2 className="text-lg sm:text-xl font-display font-bold text-[#111317]">
            Shop Joining QR Code
          </h2>
          <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
            Print or download your permanent counter card for {shop.name}.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <Link
            to={`${joinPath}?preview=1`}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] sm:text-xs font-semibold border border-gray-200 bg-white text-[#111317] hover:border-[#F75D3E] hover:text-[#F75D3E] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Test QR Page
          </Link>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-[#111317] hover:bg-gray-800 text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download Card
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-[#F75D3E] hover:bg-[#E5492B] text-white cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Poster
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-6 items-start">
        {/* Left: Copy URL + Simple Steps */}
        <div className="lg:col-span-5 space-y-4 print:hidden">
          <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#FFF1EE] text-[#F75D3E] flex items-center justify-center shrink-0">
                <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-display font-bold text-[#111317]">
                  Shop Joining URL
                </h3>
                <p className="text-[11px] text-gray-500">Copy and share your shop link</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <input
                type="text"
                readOnly
                value={fullJoinUrl}
                onClick={(e) => e.target.select()}
                className="flex-1 min-w-0 px-2.5 sm:px-3 py-1.5 sm:py-2 text-[11px] sm:text-xs font-mono rounded-xl border border-gray-200 bg-[#F8F9FB] text-gray-700"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-semibold bg-[#111317] hover:bg-[#F75D3E] text-white transition-colors cursor-pointer shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy URL'}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-[#E5E7EB]/90 p-3.5 sm:p-5 shadow-2xs space-y-2.5">
            <h3 className="text-xs sm:text-sm font-display font-bold text-[#111317]">
              Steps to Scan, Download &amp; Display
            </h3>
            <ol className="space-y-2 text-[11px] sm:text-xs text-gray-600 list-decimal pl-4 leading-relaxed">
              <li>
                Click <strong>Download Full QR Card</strong> to save the complete colored card as a
                PNG, or click <strong>Print Poster</strong> to print directly in full color.
              </li>
              <li>
                Place the printed standee right next to your billing counter where customers can
                easily scan it.
              </li>
              <li>
                Customers scan the QR code with their phone camera to view your shop and active
                loyalty programs.
              </li>
              <li>
                You only need to print this QR card once—any new loyalty programs you add later
                appear automatically when customers scan.
              </li>
            </ol>
          </div>
        </div>

        {/* Right: Evergreen Full-Color Printable Poster Card (No specific program details) */}
        <div className="lg:col-span-7 flex justify-center print:col-span-12">
          <div
            className="w-full max-w-md rounded-3xl bg-white border-2 border-[#111317] shadow-xl overflow-hidden print:shadow-none print:mx-auto"
            style={{ backgroundColor: '#FFFFFF' }}
          >
            {/* Header with explicit inline colors so print keeps full color */}
            <div
              className="px-6 py-7 text-center relative overflow-hidden"
              style={{ backgroundColor: '#111317', color: '#FFFFFF' }}
            >
              <div
                className="absolute -right-10 -top-10 w-36 h-36 rounded-full blur-xl opacity-30"
                style={{ backgroundColor: '#F75D3E' }}
              />
              <div className="relative flex flex-col items-center gap-3">
                {shop.logoUrl ? (
                  <img
                    src={shop.logoUrl}
                    alt={shop.name}
                    className="w-16 h-16 rounded-2xl object-cover border-2 border-white/25 bg-white"
                  />
                ) : (
                  <ShopAvatar name={shop.name} color={shop.logoColor} size="lg" />
                )}
                <div>
                  <p
                    className="text-[11px] font-bold uppercase tracking-widest"
                    style={{ color: '#F75D3E' }}
                  >
                    {shop.category} • {shop.city}
                  </p>
                  <h3 className="text-2xl font-display font-extrabold mt-0.5 text-white">
                    {shop.name}
                  </h3>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-7 text-center space-y-5" style={{ backgroundColor: '#FFFFFF' }}>
              <div>
                <span
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold"
                  style={{ backgroundColor: '#FFF1EE', color: '#F75D3E' }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Digital Loyalty Club
                </span>
                <h4 className="mt-3 text-xl font-display font-extrabold text-[#111317]">
                  Scan to Join Our Loyalty Program
                </h4>
                <p className="mt-1.5 text-xs text-gray-500 max-w-xs mx-auto leading-relaxed">
                  Collect digital stamps on every visit and unlock exclusive rewards—no app
                  download required.
                </p>
              </div>

              <div
                className="inline-flex p-4 rounded-3xl bg-white border-2 shadow-sm"
                style={{ borderColor: '#F75D3E' }}
              >
                <QrCodeSvg value={fullJoinUrl} size={220} />
              </div>

              <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                <BrandLogo
                  size="sm"
                  variant="dark"
                  platformName={platformSettings.platformName}
                  logoStyle={platformSettings.logoStyle}
                />
                <span className="font-mono">{shop.id}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
