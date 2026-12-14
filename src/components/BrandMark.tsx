import React from 'react';

interface BrandMarkProps {
  logoImage: string | null;
  brandName: string;
  size?: 'sm' | 'md';
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  logoImage,
  brandName,
  size = 'md',
}) => {
  const boxSize = size === 'sm' ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm';

  if (logoImage) {
    return (
      <img
        src={logoImage}
        alt={`Logotipo de ${brandName}`}
        referrerPolicy="no-referrer"
        className={`${size === 'sm' ? 'h-8 w-8' : 'h-9 w-9'} rounded-md object-cover border border-[#E5E5E5] shrink-0`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${boxSize} inline-flex items-center justify-center rounded-md bg-[#141414] text-[#FAF9F6] font-editorial font-semibold tracking-wider border border-[#C8961E]/50 shrink-0 select-none`}
    >
      MB
    </span>
  );
};
