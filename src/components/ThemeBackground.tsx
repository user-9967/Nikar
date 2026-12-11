import React from 'react';

export const ThemeBackground: React.FC<{ theme: 'stealth' | 'energetic' }> = ({ theme }) => {
  const isStealth = theme === 'stealth';
  const strokeColor = isStealth ? '#ffffff' : '#000000';
  const dotColor = isStealth ? 'rgba(255,255,255,0.09)' : 'rgba(255,255,255,0.24)';
  const gridColor = isStealth ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.07)';
  const jaggedFill = isStealth ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)';

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* 1. Architectural Grid + Halftone Matrix */}
      <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="archGrid" width="72" height="72" patternUnits="userSpaceOnUse">
            <path d="M 72 0 L 0 0 0 72" fill="none" stroke={gridColor} strokeWidth="1" />
          </pattern>
          <pattern id="halftone" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="3" cy="3" r="1.4" fill={dotColor} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#archGrid)" />
        <rect width="100%" height="100%" fill="url(#halftone)" />
      </svg>

      {/* 2. Topographic Running Contour Lines */}
      <svg
        viewBox="0 0 400 400"
        className="absolute -left-24 top-20 h-96 w-96"
        fill="none"
        stroke={strokeColor}
        strokeOpacity={isStealth ? '0.07' : '0.16'}
      >
        <ellipse cx="200" cy="200" rx="170" ry="110" transform="rotate(-18 200 200)" strokeWidth="1.2" />
        <ellipse cx="200" cy="200" rx="135" ry="82" transform="rotate(-18 200 200)" strokeWidth="1.2" />
        <ellipse cx="200" cy="200" rx="95" ry="54" transform="rotate(-18 200 200)" strokeWidth="1.2" />
        <ellipse cx="200" cy="200" rx="52" ry="28" transform="rotate(-18 200 200)" strokeWidth="1.2" />
      </svg>

      {/* 3. Diagonal Editorial Speed Slash */}
      <svg
        viewBox="0 0 400 220"
        preserveAspectRatio="none"
        className="absolute left-0 top-12 h-44 w-full"
      >
        <line
          x1="-20"
          y1="190"
          x2="420"
          y2="30"
          stroke={strokeColor}
          strokeWidth="1.5"
          strokeDasharray="6 6"
          strokeOpacity={isStealth ? '0.12' : '0.28'}
        />
        <line
          x1="-20"
          y1="205"
          x2="420"
          y2="45"
          stroke={strokeColor}
          strokeWidth="1"
          strokeOpacity={isStealth ? '0.08' : '0.2'}
        />
      </svg>

      {/* 4. Torn Jagged Poster Silhouette at Bottom */}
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
          strokeOpacity={isStealth ? '0.18' : '0.35'}
        />
      </svg>

      {/* 5. Classical Laurel Bust Watermark */}
      <img
        src="/logo.jpg"
        alt=""
        className={`absolute -right-12 top-14 h-64 w-64 rotate-12 rounded-full object-cover ${
          isStealth ? 'opacity-[0.08] mix-blend-screen' : 'opacity-[0.15] mix-blend-multiply'
        }`}
      />
    </div>
  );
};
