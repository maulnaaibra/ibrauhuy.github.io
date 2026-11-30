import React from 'react';

interface PhiliaLogoProps {
  /** Ukuran, contoh: `w-8 h-8` (lebar & tinggi wajib diisi). */
  className?: string;
  alt?: string;
  /** Tampilkan bayangan lembut di sekitar logo. */
  withShadow?: boolean;
}

/**
 * Logo Philia Tracker yang otomatis mengikuti tema:
 * versi terang untuk light mode, versi gelap untuk dark mode.
 */
export const PhiliaLogo: React.FC<PhiliaLogoProps> = ({
  className = 'w-8 h-8',
  alt = 'Philia Tracker',
  withShadow = true,
}) => (
  <span className={`inline-flex shrink-0 ${className}`}>
    <img
      src={`${import.meta.env.BASE_URL}philia-logo.svg`}
      alt={alt}
      className={`philia-logo philia-logo-light w-full h-full max-w-none rounded-full object-cover ${
        withShadow ? 'shadow-sm shadow-sky-500/25' : ''
      }`}
      draggable={false}
    />
    <img
      src={`${import.meta.env.BASE_URL}philia-logo-dark.svg`}
      alt=""
      aria-hidden="true"
      className={`philia-logo philia-logo-dark w-full h-full max-w-none rounded-full object-cover ${
        withShadow ? 'shadow-sm shadow-sky-500/30' : ''
      }`}
      draggable={false}
    />
  </span>
);
