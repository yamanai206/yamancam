import React, { useState } from 'react';

export const YAMANCAM_LOGO_URL =
  '/assets/aistudio/YAMANCAM_Security_Logo__2__ae0e69f8.png';

interface Props {
  className?: string;
  heightClass?: string;
}

export const YamanCamLogo: React.FC<Props> = ({
  className = '',
  heightClass = 'h-10',
}) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <span
        dir="ltr"
        className={`inline-flex items-center font-extrabold tracking-tight text-lg whitespace-nowrap ${className}`}
        style={{ fontFamily: "'Plus Jakarta Sans', 'Cairo', sans-serif" }}
      >
        <span className="text-[#08264a]">YAMAN</span>
        <span className="text-[#f97316]">CAM</span>
      </span>
    );
  }

  return (
    <img
      src={YAMANCAM_LOGO_URL}
      alt="YamanCam Security Logo"
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${heightClass} w-auto object-contain select-none ${className}`}
    />
  );
};
