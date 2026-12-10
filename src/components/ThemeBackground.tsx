import React from 'react';

export const ThemeBackground: React.FC<{ theme: 'stealth' | 'energetic' }> = ({ theme }) => {
  const isStealth = theme === 'stealth';
  const strokeColor = isStealth ? '#ffffff' : '#000000';
  const dotColor = isStealth ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.22)';
  const jaggedFill = isStealth ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)';

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Funky halftone dot grid */}
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="halftone" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.5" fill={dotColor} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#halftone)" />
      </svg>

      {/* Torn jagged collage / speed-wave graphic at bottom */}
      <svg
        viewBox="0 0 400 180"
        preserveAspectRatio="none"
        className="absolute bottom-14 left-0 h-44 w-full"
      >
        <polygon
          points="0,180 0,115 35,85 65,120 110,60 155,110 205,45 250,105 305,55 355,95 400,65 400,180"
          fill={jaggedFill}
        />
        <polyline
          points="0,115 35,85 65,120 110,60 155,110 205,45 250,105 305,55 355,95 400,65"
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.5"
          strokeOpacity={isStealth ? '0.16' : '0.35'}
        />
      </svg>

      {/* Exact classical bust watermark in top-right */}
      <img
        src="/logo.jpg"
        alt=""
        className={`absolute -right-12 top-14 h-64 w-64 rotate-12 rounded-full object-cover ${
          isStealth ? 'opacity-[0.07] mix-blend-screen' : 'opacity-[0.14] mix-blend-multiply'
        }`}
      />
    </div>
  );
};
