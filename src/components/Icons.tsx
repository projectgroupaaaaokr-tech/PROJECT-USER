import React from 'react';
import { SubjectId } from '../types/game';
import { PetId } from '../data/petsAndMastery';

interface IconProps {
  className?: string;
  animated?: boolean;
}

export const PixelCrownIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-bounce' : ''}`}
    aria-hidden="true"
  >
    {/* Dark pixel outline */}
    <path
      d="M1 5h1v8h12V5h1v9H1V5zm1-1h1v1H2V4zm5-2h2v2H7V2zm6 2h1v1h-1V4zM3 5h2v2H3V5zm3-1h1v2H6V4zm3 0h1v2H9V4zm2 1h2v2h-2V5z"
      fill="#090612"
    />
    {/* Gold crown body */}
    <rect x="2" y="6" width="12" height="6" fill="#FACC15" />
    <rect x="2" y="5" width="1" height="2" fill="#FDE047" />
    <rect x="7" y="3" width="2" height="3" fill="#FDE047" />
    <rect x="13" y="5" width="1" height="2" fill="#FDE047" />
    <rect x="5" y="7" width="2" height="2" fill="#EA580C" />
    <rect x="9" y="7" width="2" height="2" fill="#EA580C" />
    <rect x="2" y="11" width="12" height="1" fill="#CA8A04" />
    {/* Emerald gems */}
    <rect x="3" y="9" width="2" height="2" fill="#22C55E" />
    <rect x="3" y="9" width="1" height="1" fill="#86EFAC" />
    <rect x="7" y="8" width="2" height="3" fill="#22C55E" />
    <rect x="7" y="8" width="1" height="1" fill="#BBF7D0" />
    <rect x="11" y="9" width="2" height="2" fill="#22C55E" />
    <rect x="11" y="9" width="1" height="1" fill="#86EFAC" />
  </svg>
);

export const PixelBookIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-wiggle' : ''}`}
    aria-hidden="true"
  >
    {/* Outline */}
    <rect x="1" y="3" width="14" height="10" fill="#090612" />
    {/* Cover spine */}
    <rect x="2" y="11" width="12" height="1" fill="#9A3412" />
    <rect x="7" y="4" width="2" height="8" fill="#B45309" />
    {/* Open cream pages */}
    <rect x="2" y="4" width="5" height="7" fill="#FEF3C7" />
    <rect x="9" y="4" width="5" height="7" fill="#FDE68A" />
    {/* Page ink lines */}
    <rect x="3" y="5" width="3" height="1" fill="#D97706" />
    <rect x="3" y="7" width="3" height="1" fill="#D97706" />
    <rect x="3" y="9" width="2" height="1" fill="#D97706" />
    <rect x="10" y="5" width="3" height="1" fill="#D97706" />
    <rect x="10" y="7" width="3" height="1" fill="#D97706" />
    <rect x="10" y="9" width="2" height="1" fill="#D97706" />
  </svg>
);

export const PixelScrollIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-float' : ''}`}
    aria-hidden="true"
  >
    <rect x="3" y="1" width="10" height="14" fill="#090612" />
    <rect x="2" y="2" width="12" height="3" fill="#090612" />
    <rect x="2" y="11" width="12" height="3" fill="#090612" />
    <rect x="4" y="2" width="8" height="12" fill="#FDE8D7" />
    <rect x="3" y="3" width="10" height="1" fill="#F5D0BA" />
    <rect x="3" y="12" width="10" height="1" fill="#E6B89C" />
    <rect x="5" y="5" width="6" height="1" fill="#B45309" />
    <rect x="5" y="7" width="5" height="1" fill="#B45309" />
    <rect x="5" y="9" width="6" height="1" fill="#B45309" />
  </svg>
);

export const PixelFlameIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-flame-flicker' : ''}`}
    aria-hidden="true"
  >
    <path
      d="M7 1h2v2h2v2h2v3h1v4h-1v2h-2v1H5v-1H3v-2H2V8h1V6h2V4h2V1z"
      fill="#090612"
    />
    <path d="M7 2h2v2h2v2h2v6h-2v2H5v-2H3V8h2V6h2V2z" fill="#EA580C" />
    <path d="M7 5h2v2h2v5H9v2H7v-2H5V8h2V5z" fill="#FACC15" />
    <rect x="7" y="9" width="2" height="4" fill="#FEF9C3" />
  </svg>
);

export const PixelDiamondIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-bounce' : ''}`}
    aria-hidden="true"
  >
    <path
      d="M4 2h8v1h2v3h-1v2h-2v2H9v2H7v-2H5V8H3V6H2V3h2V2z"
      fill="#090612"
    />
    <rect x="4" y="3" width="8" height="2" fill="#38BDF8" />
    <rect x="3" y="5" width="10" height="2" fill="#0EA5E9" />
    <rect x="5" y="7" width="6" height="2" fill="#0284C7" />
    <rect x="7" y="9" width="2" height="2" fill="#0369A1" />
    {/* Bright pixel specular */}
    <rect x="5" y="3" width="3" height="2" fill="#BAE6FD" />
    <rect x="4" y="5" width="2" height="1" fill="#E0F2FE" />
  </svg>
);

export const PixelHeartIcon: React.FC<IconProps> = ({ className = 'w-4 h-4', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-bounce' : ''}`}
    aria-hidden="true"
  >
    <path
      d="M3 2h4v1h2V2h4v1h2v5h-1v2h-2v2h-2v2H6v-2H4v-2H2V8H1V3h2V2z"
      fill="#090612"
    />
    <rect x="3" y="3" width="4" height="4" fill="#F43F5E" />
    <rect x="9" y="3" width="4" height="4" fill="#F43F5E" />
    <rect x="2" y="4" width="12" height="4" fill="#F43F5E" />
    <rect x="4" y="8" width="8" height="2" fill="#E11D48" />
    <rect x="6" y="10" width="4" height="2" fill="#BE123C" />
    <rect x="7" y="12" width="2" height="1" fill="#9F1239" />
    <rect x="3" y="4" width="2" height="2" fill="#FDA4AF" />
  </svg>
);

export const MarigoldIcon: React.FC<IconProps> = ({ className = 'w-5 h-5', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-spin-slow' : ''}`}
    style={{ transformOrigin: 'center' }}
    aria-hidden="true"
  >
    <rect x="5" y="1" width="6" height="14" fill="#090612" />
    <rect x="1" y="5" width="14" height="6" fill="#090612" />
    <rect x="3" y="3" width="10" height="10" fill="#090612" />
    <rect x="6" y="2" width="4" height="12" fill="#F97316" />
    <rect x="2" y="6" width="12" height="4" fill="#F97316" />
    <rect x="4" y="4" width="8" height="8" fill="#FB923C" />
    <rect x="6" y="6" width="4" height="4" fill="#FDE047" />
    <rect x="7" y="7" width="2" height="2" fill="#92400E" />
  </svg>
);

export const CalaveraCrestIcon: React.FC<IconProps> = ({ className = 'w-6 h-6', animated = false }) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-wiggle' : ''}`}
    aria-hidden="true"
  >
    {/* Crisp pixel skull matching sprite sheet */}
    <path
      d="M4 1h8v1h2v2h1v6h-1v2h-2v3H4v-3H2v-2H1V4h1V2h2V1z"
      fill="#090612"
    />
    <rect x="4" y="2" width="8" height="2" fill="#FAF0E6" />
    <rect x="2" y="4" width="12" height="6" fill="#F5E1D3" />
    <rect x="4" y="10" width="8" height="2" fill="#E6C9BC" />
    <rect x="5" y="12" width="6" height="2" fill="#D4B0A3" />
    {/* Dark pixel eye sockets with marigold glints */}
    <rect x="3" y="6" width="3" height="3" fill="#090612" />
    <rect x="10" y="6" width="3" height="3" fill="#090612" />
    <rect x="4" y="7" width="1" height="1" fill="#F59E0B" />
    <rect x="11" y="7" width="1" height="1" fill="#F59E0B" />
    {/* Nose & teeth */}
    <rect x="7" y="9" width="2" height="2" fill="#090612" />
    <rect x="6" y="12" width="1" height="2" fill="#090612" />
    <rect x="9" y="12" width="1" height="2" fill="#090612" />
    {/* Forehead teal jewel */}
    <rect x="7" y="3" width="2" height="2" fill="#14B8A6" />
  </svg>
);

export const CompassArrowIcon: React.FC<{ angleDeg: number; className?: string }> = ({
  angleDeg,
  className = 'w-5 h-5',
}) => (
  <svg
    viewBox="0 0 24 24"
    className={className}
    style={{ transform: `rotate(${angleDeg}deg)` }}
    fill="none"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" stroke="#090612" strokeWidth="3" />
    <circle cx="12" cy="12" r="9.5" stroke="#F59E0B" strokeWidth="1.5" />
    <path d="M12 4l4 13-4-2.5L8 17l4-13Z" fill="#FACC15" stroke="#090612" strokeWidth="1.4" />
  </svg>
);

export const MarigoldCoinIcon: React.FC<{ className?: string; animated?: boolean }> = ({
  className = 'w-5 h-5',
  animated = true,
}) => (
  <svg
    viewBox="0 0 16 16"
    shapeRendering="crispEdges"
    className={`${className} ${animated ? 'ui-icon-bounce' : ''}`}
    aria-hidden="true"
  >
    <path d="M5 1h6v1h2v2h1v8h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2V1z" fill="#090612" />
    <rect x="5" y="2" width="6" height="12" fill="#F59E0B" />
    <rect x="3" y="4" width="10" height="8" fill="#FACC15" />
    <rect x="5" y="4" width="6" height="8" fill="#D97706" />
    <rect x="7" y="5" width="2" height="6" fill="#FEF08A" />
    <rect x="4" y="4" width="2" height="2" fill="#FEF9C3" />
  </svg>
);

export const PetIcon: React.FC<{ petId: PetId; className?: string; animated?: boolean }> = ({
  petId,
  className = 'w-9 h-9',
  animated = false,
}) => {
  const animCls = animated ? 'ui-icon-float' : '';
  switch (petId) {
    case 'xolo_pup':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`${className} ${animCls}`} aria-hidden="true">
          <path d="M3 2h2v2h6V2h2v4h1v6h-2v2H4v-2H2V6h1V2z" fill="#090612" />
          <rect x="3" y="3" width="2" height="3" fill="#2DD4BF" />
          <rect x="11" y="3" width="2" height="3" fill="#2DD4BF" />
          <rect x="3" y="6" width="10" height="6" fill="#334155" />
          <rect x="5" y="12" width="6" height="1" fill="#1E293B" />
          <rect x="5" y="8" width="2" height="2" fill="#FDE047" />
          <rect x="9" y="8" width="2" height="2" fill="#FDE047" />
          <rect x="7" y="10" width="2" height="2" fill="#F43F5E" />
          <rect x="7" y="5" width="2" height="1" fill="#F59E0B" />
        </svg>
      );
    case 'spirit_axolotl':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`${className} ${animCls}`} aria-hidden="true">
          <path d="M1 5h3v1h8V5h3v6h-2v2H3v-2H1V5z" fill="#090612" />
          <rect x="2" y="6" width="2" height="4" fill="#FB7185" />
          <rect x="12" y="6" width="2" height="4" fill="#FB7185" />
          <rect x="4" y="5" width="8" height="7" fill="#FBCFE8" />
          <rect x="5" y="7" width="2" height="2" fill="#090612" />
          <rect x="9" y="7" width="2" height="2" fill="#090612" />
          <rect x="6" y="10" width="4" height="1" fill="#BE185D" />
        </svg>
      );
    case 'calavera_kitty':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`${className} ${animCls}`} aria-hidden="true">
          <path d="M3 2h2v2h6V2h2v4h1v6h-2v2H4v-2H2V6h1V2z" fill="#090612" />
          <rect x="3" y="3" width="2" height="3" fill="#312E81" />
          <rect x="11" y="3" width="2" height="3" fill="#312E81" />
          <rect x="3" y="6" width="10" height="6" fill="#FAF5EE" />
          <rect x="5" y="8" width="2" height="2" fill="#090612" />
          <rect x="9" y="8" width="2" height="2" fill="#090612" />
          <rect x="7" y="10" width="2" height="1" fill="#F43F5E" />
        </svg>
      );
    case 'monarch_owl':
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`${className} ${animCls}`} aria-hidden="true">
          <path d="M4 2h8v2h2v8h-2v2H4v-2H2V4h2V2z" fill="#090612" />
          <rect x="4" y="3" width="8" height="10" fill="#B45309" />
          <rect x="4" y="5" width="3" height="3" fill="#FEF08A" />
          <rect x="9" y="5" width="3" height="3" fill="#FEF08A" />
          <rect x="5" y="6" width="1" height="1" fill="#090612" />
          <rect x="10" y="6" width="1" height="1" fill="#090612" />
          <rect x="7" y="8" width="2" height="2" fill="#F59E0B" />
        </svg>
      );
    case 'alebrije_dragon':
    default:
      return (
        <svg viewBox="0 0 16 16" shapeRendering="crispEdges" className={`${className} ${animCls}`} aria-hidden="true">
          <path d="M3 1h2v3h6V1h2v4h2v5h-2v3H3v-3H1V5h2V1z" fill="#090612" />
          <rect x="4" y="2" width="1" height="3" fill="#FDE047" />
          <rect x="11" y="2" width="1" height="3" fill="#FDE047" />
          <rect x="2" y="6" width="2" height="4" fill="#EC4899" />
          <rect x="12" y="6" width="2" height="4" fill="#EC4899" />
          <rect x="4" y="5" width="8" height="7" fill="#7C3AED" />
          <rect x="5" y="7" width="2" height="2" fill="#FEF08A" />
          <rect x="9" y="7" width="2" height="2" fill="#FEF08A" />
        </svg>
      );
  }
};

export const SubjectIcon: React.FC<{ id: SubjectId; className?: string; animated?: boolean }> = ({
  id,
  className = 'w-5 h-5',
  animated = true,
}) => {
  switch (id) {
    case 'math':
      return <PixelDiamondIcon className={className} animated={animated} />;

    case 'english':
      return <PixelBookIcon className={className} animated={animated} />;

    case 'french':
      return (
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`${className} ${animated ? 'ui-flag-wave' : ''}`}
          aria-hidden="true"
        >
          <rect x="2" y="2" width="2" height="13" fill="#090612" />
          <rect x="4" y="2" width="10" height="8" fill="#090612" />
          <rect x="2" y="3" width="1" height="11" fill="#B45309" />
          <rect x="4" y="3" width="3" height="6" fill="#2563EB" />
          <rect x="7" y="3" width="3" height="6" fill="#FAF5EE" />
          <rect x="10" y="3" width="3" height="6" fill="#EF4444" />
        </svg>
      );

    case 'german':
      return (
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`${className} ${animated ? 'ui-flag-wave' : ''}`}
          aria-hidden="true"
        >
          <rect x="2" y="2" width="2" height="13" fill="#090612" />
          <rect x="4" y="2" width="10" height="8" fill="#090612" />
          <rect x="2" y="3" width="1" height="11" fill="#B45309" />
          <rect x="4" y="3" width="9" height="2" fill="#18181B" />
          <rect x="4" y="5" width="9" height="2" fill="#DC2626" />
          <rect x="4" y="7" width="9" height="2" fill="#FACC15" />
        </svg>
      );

    case 'chemistry':
      return (
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`${className} ${animated ? 'ui-icon-bounce' : ''}`}
          aria-hidden="true"
        >
          {/* Pixel-art green potion bottle matching attached sprite sheet! */}
          <path
            d="M6 1h4v2H9v2h2v1h2v2h1v4h-1v2h-2v1H5v-1H3v-2H2V8h1V6h2V5h2V3H6V1z"
            fill="#090612"
          />
          <rect x="7" y="2" width="2" height="1" fill="#B45309" />
          <rect x="7" y="3" width="2" height="3" fill="#CBD5E1" />
          <rect x="4" y="7" width="8" height="6" fill="#94A3B8" />
          <rect x="4" y="9" width="8" height="4" fill="#22C55E" />
          <rect x="5" y="10" width="6" height="3" fill="#16A34A" />
          <rect x="5" y="8" width="2" height="1" fill="#E2E8F0" />
          <rect x="6" y="10" width="2" height="2" fill="#86EFAC" />
        </svg>
      );

    case 'social_studies':
      return (
        <svg
          viewBox="0 0 16 16"
          shapeRendering="crispEdges"
          className={`${className} ${animated ? 'ui-icon-float' : ''}`}
          aria-hidden="true"
        >
          <path d="M5 1h6v1h2v2h1v8h-1v2h-2v1H5v-1H3v-2H2V4h1V2h2V1z" fill="#090612" />
          <rect x="4" y="3" width="8" height="10" fill="#1D4ED8" />
          <rect x="3" y="5" width="10" height="6" fill="#2563EB" />
          <rect x="4" y="4" width="3" height="5" fill="#34D399" />
          <rect x="9" y="6" width="3" height="4" fill="#34D399" />
          <rect x="6" y="10" width="3" height="2" fill="#10B981" />
          <rect x="5" y="4" width="1" height="1" fill="#BAE6FD" />
        </svg>
      );
  }
};
