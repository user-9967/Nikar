import React from 'react';

export const BrandLogo: React.FC<{ className?: string }> = ({ className = 'h-8 w-8' }) => (
  <img
    src="/logo.jpg"
    alt="NIKAR Logo"
    className={`rounded-full border border-white/20 bg-black object-cover ${className}`}
  />
);
