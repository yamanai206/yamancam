import React from 'react';
import { CompanySettings, PlacedSymbolType } from '../../types/project';

export const CompanyStampSvg: React.FC<{
  company: CompanySettings;
  size?: number;
  className?: string;
}> = ({ company, size = 132, className = '' }) => {
  if (!company.showStamp) return null;

  if (company.stampDataUrl) {
    return (
      <img
        src={company.stampDataUrl}
        alt="Company Stamp"
        style={{ width: size, height: size }}
        className={`object-contain pointer-events-none select-none ${className}`}
      />
    );
  }

  const uid = React.useId().replace(/:/g, '');
  const shortName = (company.integratorShortName || 'IFPS').toUpperCase();
  const fullEn = (company.integratorFullEnglishName || 'INTERNATIONAL FIRE PROTECTION SYSTEM LLC').toUpperCase();
  const arabicName = company.integratorArabicName || 'الدولية لأنظمة الحماية و الإطفاء';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      className={`pointer-events-none select-none ${className}`}
      style={{ opacity: 0.78 }}
    >
      <defs>
        <path id={`topArc-${uid}`} d="M 32,100 A 68,68 0 1,1 168,100" />
        <path id={`botArc-${uid}`} d="M 168,105 A 68,68 0 0,1 32,105" />
      </defs>
      <g transform="rotate(-14 100 100)">
        {/* Outer double border */}
        <circle cx="100" cy="100" r="94" fill="none" stroke="#1e293b" strokeWidth="1.2" opacity="0.55" />
        <circle cx="100" cy="100" r="82" fill="none" stroke="#4172c4" strokeWidth="2.4" />
        <circle cx="100" cy="100" r="78" fill="none" stroke="#4172c4" strokeWidth="1" />
        <circle cx="100" cy="100" r="56" fill="none" stroke="#4172c4" strokeWidth="1.4" />

        {/* Arabic top arc text */}
        <text fill="#4172c4" fontSize="11.5" fontWeight="700" fontFamily="Cairo, Arial, sans-serif">
          <textPath href={`#topArc-${uid}`} startOffset="50%" textAnchor="middle">
            {arabicName}
          </textPath>
        </text>

        {/* English bottom arc text */}
        <text fill="#4172c4" fontSize="8.2" fontWeight="700" letterSpacing="0.5" fontFamily="Arial, sans-serif">
          <textPath href={`#botArc-${uid}`} startOffset="50%" textAnchor="middle">
            {fullEn.slice(0, 44)}
          </textPath>
        </text>

        {/* Side stars */}
        <text x="27" y="104" fill="#4172c4" fontSize="11" textAnchor="middle">★</text>
        <text x="173" y="104" fill="#4172c4" fontSize="11" textAnchor="middle">★</text>

        {/* Small flame icon */}
        <path
          d="M100 54 C97 61 93 64 94 70 C95 74 98 76 100 76 C103 76 106 73 106 69 C106 64 102 60 100 54 Z"
          fill="#4172c4"
          opacity="0.85"
        />

        {/* Center Short Name */}
        <text
          x="100"
          y="102"
          fill="#4172c4"
          fontSize="26"
          fontWeight="800"
          textAnchor="middle"
          fontFamily="Arial Black, Arial, sans-serif"
          letterSpacing="1"
        >
          {shortName.slice(0, 7)}
        </text>
        <text
          x="100"
          y="119"
          fill="#4172c4"
          fontSize="12"
          fontWeight="700"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
        >
          {company.stampCode || '4'}
        </text>
        <text
          x="100"
          y="136"
          fill="#4172c4"
          fontSize="13.5"
          fontWeight="800"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          letterSpacing="1.2"
        >
          {company.stampSubtitle || 'CCTV'}
        </text>
      </g>
    </svg>
  );
};

export const CompanyLogoSvg: React.FC<{
  company: CompanySettings;
  compact?: boolean;
  className?: string;
}> = ({ company, compact = false, className = '' }) => {
  if (company.logoDataUrl) {
    return (
      <img
        src={company.logoDataUrl}
        alt={company.integratorShortName}
        className={`object-contain select-none ${compact ? 'h-9 max-w-[90px]' : 'h-16 max-w-[110px]'} ${className}`}
      />
    );
  }

  const shortName = (company.integratorShortName || 'IFPS').toUpperCase();

  return (
    <div className={`flex flex-col items-center justify-center select-none ${className}`}>
      <svg width={compact ? 30 : 46} height={compact ? 30 : 46} viewBox="0 0 64 64">
        <path
          d="M34 6 C30 16 18 22 18 37 C18 47 25 55 34 55 C44 55 50 47 50 37 C50 27 42 20 39 14 C38 19 36 22 33 23 C36 17 36 11 34 6 Z"
          fill="#dc2626"
          stroke="#111827"
          strokeWidth="1.6"
        />
        <path
          d="M34 26 C30 33 26 37 26 43 C26 48 29 52 34 52 C39 52 42 48 42 43 C42 37 37 33 34 26 Z"
          fill="#ef4444"
        />
        <path
          d="M34 37 C32 41 30 43 30 46 C30 49 32 51 34 51 C36 51 38 49 38 46 C38 43 36 41 34 37 Z"
          fill="#ffffff"
          opacity="0.7"
        />
      </svg>
      <div
        className="font-black tracking-tight text-neutral-950 leading-none"
        style={{ fontSize: compact ? '15px' : '24px', fontFamily: 'Arial Black, Arial, sans-serif' }}
      >
        {shortName}
      </div>
      {!compact && (
        <div className="text-[7px] font-bold text-neutral-800 text-center leading-tight mt-0.5">
          {company.integratorArabicName}
        </div>
      )}
    </div>
  );
};

export const OFFICIAL_ICAM_LOGO_URL =
  '/assets/aistudio/WhatsApp_Image_2026-11-27_at_8.50.15_AM_1ad203fc.jpeg';

export const ICamLogoSvg: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  if (!imgFailed) {
    return (
      <div
        dir="ltr"
        className={`w-full bg-[#064a85] border border-black overflow-hidden flex items-center justify-center select-none ${className}`}
      >
        <img
          src={OFFICIAL_ICAM_LOGO_URL}
          alt="I CAM Security & Safety Consultancy LLC"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-auto block object-cover"
        />
      </div>
    );
  }

  return (
    <div
      dir="ltr"
      className={`w-full border border-black overflow-hidden select-none ${className}`}
      style={{
        background: 'linear-gradient(180deg, #0b5a99 0%, #053564 55%, #07447d 100%)',
      }}
    >
      <svg viewBox="0 0 260 82" className="w-full h-auto block">
        {/* Cyan dot of 'i' */}
        <circle cx="38" cy="14" r="11.5" fill="#1aaae5" />
        {/* Split cyan/white vertical stem of 'i' */}
        <polygon points="24,29 52,29 52,82 41,82 41,38 24,29" fill="#ffffff" />
        <polygon points="24,29 41,38 41,82 24,82" fill="#1aaae5" />
        {/* Bold white CAM */}
        <text
          x="64"
          y="58"
          fill="#ffffff"
          fontSize="41"
          fontWeight="800"
          letterSpacing="3"
          fontFamily="Arial, Helvetica, sans-serif"
        >
          CAM
        </text>
        {/* Subtitle */}
        <text
          x="66"
          y="74"
          fill="#f1f5f9"
          fontSize="11.2"
          fontWeight="600"
          fontFamily="Arial, Helvetica, sans-serif"
        >
          Security &amp; Safety Consultancy LLC
        </text>
      </svg>
    </div>
  );
};

export const SignatureSvg: React.FC<{
  company: CompanySettings;
  width?: number;
  className?: string;
}> = ({ company, width = 95, className = '' }) => {
  if (!company.showSignature) return null;

  if (company.signatureDataUrl) {
    return (
      <img
        src={company.signatureDataUrl}
        alt="Signature"
        style={{ width }}
        className={`h-8 object-contain pointer-events-none select-none ${className}`}
      />
    );
  }

  return (
    <svg width={width} height={24} viewBox="0 0 120 30" className={`pointer-events-none select-none ${className}`}>
      <path
        d="M 8 18 C 25 16, 45 14, 72 13 C 88 12, 102 10, 110 12 C 106 16, 94 17, 84 15 C 76 13, 86 6, 96 10 C 90 15, 72 17, 52 17"
        fill="none"
        stroke="#1e293b"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const CameraLegendSymbolSvg: React.FC<{
  type: PlacedSymbolType;
  size?: number;
  rotation?: number;
}> = ({ type, size = 26, rotation = 0 }) => {
  if (type === 'SYSTEM') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36">
        <rect x="4" y="12" width="28" height="12" rx="1.5" fill="#1e293b" stroke="#dc2626" strokeWidth="1.8" />
        <circle cx="10" cy="18" r="2" fill="#38bdf8" />
        <line x1="16" y1="18" x2="28" y2="18" stroke="#ffffff" strokeWidth="2" />
      </svg>
    );
  }

  const isDome =
    type === 'WDR_DOME_4MP' ||
    type === 'WDR_DOME_4MP_VF' ||
    type === 'DOME_2MP' ||
    type === 'DOME_4MP';

  if (isDome) {
    if (type === 'WDR_DOME_4MP_VF') {
      // Varifocal WDR Dome 4MP: Purple outer zoom ring + red inner WDR ring + cyan-blue core + zoom lens ring
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" style={{ transform: `rotate(${rotation}deg)` }}>
          <circle cx="18" cy="18" r="16" fill="#f5f3ff" stroke="#7c3aed" strokeWidth="1.8" strokeDasharray="4 1.5" />
          <circle cx="18" cy="18" r="12.6" fill="#ffffff" stroke="#dc2626" strokeWidth="1.7" />
          <circle cx="18" cy="18" r="8.8" fill="#0284c7" />
          {/* Extended Varifocal directional wedge */}
          <path d="M 18 2 L 24 13.5 L 12 13.5 Z" fill="#ffffff" opacity="0.94" />
          {/* Inner optical zoom ring */}
          <circle cx="18" cy="18" r="4.3" fill="none" stroke="#ffffff" strokeWidth="1.3" />
          <circle cx="18" cy="18" r="1.8" fill="#7c3aed" />
        </svg>
      );
    }

    if (type === 'WDR_DOME_4MP') {
      // Fixed WDR Dome 4MP: Crisp red outer ring, sky-tinted WDR halo, royal blue core, white FOV wedge
      return (
        <svg width={size} height={size} viewBox="0 0 36 36" style={{ transform: `rotate(${rotation}deg)` }}>
          <circle cx="18" cy="18" r="15" fill="#ffffff" stroke="#dc2626" strokeWidth="2.1" />
          <circle cx="18" cy="18" r="12.2" fill="none" stroke="#38bdf8" strokeWidth="1.1" />
          <circle cx="18" cy="18" r="9.8" fill="#1d4ed8" />
          <path d="M 18 3 L 24 14 L 12 14 Z" fill="#ffffff" opacity="0.92" />
          <circle cx="18" cy="18" r="3" fill="#ffffff" />
        </svg>
      );
    }

    const ringColor = type === 'DOME_4MP' ? '#1d4ed8' : '#dc2626';
    const fillColor = type === 'DOME_4MP' ? '#1d4ed8' : '#dc2626';
    const innerBg = type === 'DOME_4MP' ? '#dbeafe' : '#fee2e2';

    return (
      <svg width={size} height={size} viewBox="0 0 36 36" style={{ transform: `rotate(${rotation}deg)` }}>
        <circle cx="18" cy="18" r="15" fill={innerBg} stroke={ringColor} strokeWidth="2" />
        <circle cx="18" cy="18" r="10.5" fill={fillColor} />
        {/* Field-of-view indicator notch */}
        <path d="M 18 3 L 24 14 L 12 14 Z" fill="#ffffff" opacity="0.88" />
        <circle cx="18" cy="18" r="3" fill="#ffffff" />
      </svg>
    );
  }

  // Varifocal WDR Bullet 4MP: Extended zoom barrel, purple outline, red varifocal collar & cyan optical lens
  if (type === 'WDR_BULLET_4MP_VF') {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" style={{ transform: `rotate(${rotation}deg)` }}>
        {/* Mounting bracket */}
        <line x1="4" y1="18" x2="9" y2="18" stroke="#7c3aed" strokeWidth="2.1" />
        <line x1="4" y1="12" x2="4" y2="24" stroke="#7c3aed" strokeWidth="2.1" />
        {/* Extended varifocal camera housing */}
        <rect x="9" y="10.5" width="16.5" height="15" rx="1.5" fill="#f5f3ff" stroke="#7c3aed" strokeWidth="1.9" />
        {/* Red Varifocal Zoom Collar Ring */}
        <rect x="19" y="10.5" width="3.6" height="15" fill="#dc2626" />
        {/* Cyan WDR Lens Indicator */}
        <circle cx="14.2" cy="18" r="2.3" fill="#0284c7" />
        {/* Flared motorized lens hood */}
        <polygon points="25.5,12.5 34,9 34,27 25.5,23.5" fill="#ffffff" stroke="#dc2626" strokeWidth="1.7" />
      </svg>
    );
  }

  // Bullet camera variants
  let bodyFill = '#1e1b4b';
  let strokeColor = '#1e1b4b';
  if (type === 'WDR_BULLET_4MP') {
    bodyFill = '#ffffff';
    strokeColor = '#dc2626';
  } else if (type === 'BULLET_2MP') {
    bodyFill = '#111827';
    strokeColor = '#111827';
  } else if (type === 'BULLET_4MP') {
    bodyFill = '#1d4ed8';
    strokeColor = '#dc2626';
  } else if (type === 'BULLET_COLORVU_4MP') {
    bodyFill = '#1e1b6b';
    strokeColor = '#0f172a';
  }

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" style={{ transform: `rotate(${rotation}deg)` }}>
      {/* Mounting bracket */}
      <line x1="6" y1="18" x2="12" y2="18" stroke={strokeColor} strokeWidth="2.2" />
      <line x1="6" y1="12" x2="6" y2="24" stroke={strokeColor} strokeWidth="2.2" />
      {/* Camera housing */}
      <rect x="12" y="11" width="14" height="14" rx="1.5" fill={bodyFill} stroke={strokeColor} strokeWidth="2" />
      {/* Lens hood / direction cone */}
      <polygon points="26,13 33,10 33,26 26,23" fill={bodyFill} stroke={strokeColor} strokeWidth="1.6" />
      {type === 'WDR_BULLET_4MP' && (
        <circle cx="19" cy="18" r="2.2" fill="#0284c7" />
      )}
      {type === 'BULLET_COLORVU_4MP' && (
        <circle cx="19" cy="18" r="2.2" fill="#60a5fa" />
      )}
    </svg>
  );
};
