import React, { useState } from 'react';

interface BarterLogoProps {
  className?: string;
  size?: number;
  glow?: boolean;
  withText?: boolean;
  textColor?: string;
  subtextColor?: string;
  showEmblemOnly?: boolean;
}

export const BarterLogo: React.FC<BarterLogoProps> = ({
  className = '',
  size = 120,
  glow = false,
  withText = false,
  textColor = '#0F2C59',
  subtextColor = '#0F172A',
  showEmblemOnly = false,
}) => {
  const [imageLoaded, setImageLoaded] = useState<boolean>(true);
  const [imgSrc, setImgSrc] = useState<string>('/logo.png');

  return (
    <div
      className={`inline-flex flex-col items-center justify-center ${className} ${
        glow ? 'drop-shadow-[0_0_35px_rgba(249,115,22,0.65)]' : ''
      }`}
    >
      {imageLoaded ? (
        <div
          className="relative overflow-hidden flex items-center justify-center transition-all duration-300 transform-gpu"
          style={{
            width: size,
            height: size,
            filter: glow ? 'drop-shadow(0 4px 24px rgba(249, 115, 22, 0.5))' : 'none',
          }}
        >
          <img
            src={imgSrc}
            alt="BarterX Logo"
            onError={() => {
              if (imgSrc === '/logo.png') {
                setImgSrc('/logo.jpg');
              } else {
                setImageLoaded(false);
              }
            }}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain mix-blend-normal rounded-xl"
          />
        </div>
      ) : (
        /* Fallback Vector SVG in case image fails to load */
        <svg
          width={size}
          height={size}
          viewBox="0 0 400 400"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="transition-all duration-300 transform-gpu"
        >
          <defs>
            <linearGradient id="fallbackNavy" x1="80" y1="80" x2="260" y2="280" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1E5285" />
              <stop offset="100%" stopColor="#0B2342" />
            </linearGradient>
            <linearGradient id="fallbackOrange" x1="320" y1="80" x2="140" y2="300" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#C2410C" />
            </linearGradient>
          </defs>
          <path
            d="M 180 220 L 145 255 C 125 275, 95 275, 75 255 C 55 235, 55 205, 75 185 L 145 115"
            stroke="url(#fallbackNavy)"
            strokeWidth="38"
            strokeLinecap="round"
          />
          <path
            d="M 220 180 L 255 145 C 275 125, 305 125, 325 145 C 345 165, 345 195, 325 215 L 255 285"
            stroke="url(#fallbackOrange)"
            strokeWidth="38"
            strokeLinecap="round"
          />
          <path
            d="M 115 145 C 95 125, 95 95, 115 75 C 135 55, 165 55, 185 75 L 220 110"
            stroke="url(#fallbackNavy)"
            strokeWidth="38"
            strokeLinecap="round"
          />
          <path d="M 175 110 L 225 145 L 175 180 Z" fill="#2D72B5" />
          <path
            d="M 285 255 C 305 275, 305 305, 285 325 C 265 345, 235 345, 215 325 L 180 290"
            stroke="url(#fallbackOrange)"
            strokeWidth="38"
            strokeLinecap="round"
          />
          <path d="M 145 225 L 180 175 L 215 225 Z" fill="#F97316" />
        </svg>
      )}

      {/* Optional Lockup Typography */}
      {withText && !showEmblemOnly && (
        <div className="mt-3 text-center select-none">
          <div
            className="font-black tracking-tight text-3xl sm:text-4xl leading-none flex items-center justify-center gap-2 font-sans"
            style={{ color: textColor }}
          >
            <span>BARTER</span>
            <span className="text-[#F97316]">X</span>
          </div>
          <p
            className="text-xs sm:text-sm font-semibold tracking-normal mt-1 font-sans"
            style={{ color: subtextColor }}
          >
            Seamless Swapping
          </p>
        </div>
      )}
    </div>
  );
};

export default BarterLogo;
