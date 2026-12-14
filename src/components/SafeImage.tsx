import React, { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';

interface SafeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
  variant?: 'default' | 'beverage';
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = 'w-full h-full object-cover',
  fallbackTitle,
  variant = 'default',
}) => {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    if (variant === 'beverage') {
      return (
        <div
          role="img"
          aria-label={alt}
          className="w-full h-full bg-[#F3EFE6] flex flex-col items-center justify-center p-6 text-center select-none relative overflow-hidden"
        >
          <svg
            viewBox="0 0 180 140"
            className="w-36 h-28 mb-2"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect
              x="64"
              y="22"
              width="52"
              height="94"
              rx="6"
              fill="#FFFFFF"
              stroke="#141414"
              strokeWidth="1.5"
            />
            <path
              d="M65.5 52C76 47 104 57 114.5 52V110C114.5 113 112.5 114.5 109.5 114.5H70.5C67.5 114.5 65.5 113 65.5 110V52Z"
              fill="#C8961E"
              fillOpacity="0.22"
            />
            <circle cx="96" cy="48" r="10" stroke="#C8961E" strokeWidth="1.5" fill="#FAF9F6" />
            <path d="M96 38V58M86 48H106" stroke="#C8961E" strokeWidth="1.1" />
            <line x1="78" y1="10" x2="86" y2="96" stroke="#141414" strokeWidth="1.6" strokeLinecap="round" />
            <rect x="74" y="68" width="12" height="12" rx="2" stroke="#141414" strokeOpacity="0.35" strokeWidth="1.2" />
            <rect x="92" y="82" width="12" height="12" rx="2" stroke="#141414" strokeOpacity="0.35" strokeWidth="1.2" />
            <line x1="42" y1="117" x2="138" y2="117" stroke="#C8961E" strokeWidth="1.2" strokeOpacity="0.6" />
          </svg>
          <span className="font-editorial text-sm font-medium text-[#141414]">
            {fallbackTitle || 'Bebidas Artesanales'}
          </span>
          <span className="text-xs text-[#525252] mt-0.5">
            Limonadas de panela · Sodas · Clásicas
          </span>
        </div>
      );
    }

    return (
      <div
        role="img"
        aria-label={alt}
        className="w-full h-full bg-[#F3EFE6] flex flex-col items-center justify-center p-6 text-center"
      >
        <UtensilsCrossed className="w-6 h-6 text-[#C8961E] mb-2" strokeWidth={1.5} />
        <span className="font-editorial text-sm font-medium text-[#141414]">
          {fallbackTitle || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
