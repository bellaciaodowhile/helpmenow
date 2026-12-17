import React, { useEffect, useState } from 'react';
import { LOGO_ASSET_PATH, loadMonochromeIsotipo } from '../utils/isotipoAsset';

interface BrandLogoProps {
  inverted?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ inverted = false }) => {
  const tintHex = inverted ? '#FFFFFF' : '#252B34';
  const [isotipoSrc, setIsotipoSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    loadMonochromeIsotipo(tintHex)
      .then((assets) => {
        if (active) setIsotipoSrc(assets.dataUrl);
      })
      .catch(() => {
        // Fallback silently keeps grayscale crop
      });
    return () => {
      active = false;
    };
  }, [tintHex]);

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span className="relative w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center">
        {isotipoSrc ? (
          <img
            src={isotipoSrc}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-contain"
          />
        ) : (
          <img
            src={LOGO_ASSET_PATH}
            alt=""
            aria-hidden="true"
            className="w-full h-full object-cover scale-[2.4] object-[50%_26%] grayscale contrast-125"
          />
        )}
      </span>
      <span
        className={`text-xl font-extrabold tracking-tight ${
          inverted ? 'text-white' : 'text-[#0A2540]'
        }`}
      >
        HelpMe<span className={inverted ? 'text-[#A8C9FF]' : 'text-[#0057FF]'}>Now</span>
      </span>
    </span>
  );
};
