import React from 'react';

interface TitleCharacterSpec {
  id: string;
  name: string;
  role: string;
  isHero?: boolean;
  delayMs: number;
  skin: string;
  outfit: string;
  accent: string;
  hair: string;
  hat: 'crown' | 'sombrero' | 'goggles_green' | 'visor' | 'beret_rose' | 'beret_violet' | 'cap_amber' | 'none';
  prop: 'diamond' | 'potion' | 'vial' | 'book' | 'flag_fr' | 'mic' | 'globe' | 'marigold';
  isSkull?: boolean;
}

const LINEUP: TitleCharacterSpec[] = [
  {
    id: 'anas',
    name: 'Anas',
    role: 'Social',
    delayMs: 0,
    skin: '#D69F7E',
    outfit: '#9A3412',
    accent: '#FBBF24',
    hair: '#1A110E',
    hat: 'sombrero',
    prop: 'globe',
  },
  {
    id: 'adam',
    name: 'Adam',
    role: 'Chem',
    delayMs: 260,
    skin: '#DCA885',
    outfit: '#E2E8F0',
    accent: '#22C55E',
    hair: '#1A1512',
    hat: 'goggles_green',
    prop: 'potion',
  },
  {
    id: 'ali',
    name: 'Ali',
    role: 'Chem',
    delayMs: 130,
    skin: '#D49B78',
    outfit: '#E2E8F0',
    accent: '#22C55E',
    hair: '#1A110E',
    hat: 'goggles_green',
    prop: 'potion',
  },
  {
    id: 'omar',
    name: 'Omar',
    role: 'Math',
    delayMs: 520,
    skin: '#E6B89C',
    outfit: '#0D9488',
    accent: '#38BDF8',
    hair: '#1E1B2E',
    hat: 'visor',
    prop: 'diamond',
  },
  {
    id: 'player',
    name: 'Don Cempa',
    role: 'Hero',
    isHero: true,
    delayMs: 140,
    skin: '#FAF5EE',
    outfit: '#1E1433',
    accent: '#F59E0B',
    hair: '#1E1433',
    hat: 'crown',
    prop: 'marigold',
    isSkull: true,
  },
  {
    id: 'remas',
    name: 'Remas',
    role: 'English',
    delayMs: 400,
    skin: '#F1C7A8',
    outfit: '#9F1239',
    accent: '#FB7185',
    hair: '#2D1A18',
    hat: 'beret_rose',
    prop: 'book',
  },
  {
    id: 'karma',
    name: 'Karma',
    role: 'French',
    delayMs: 650,
    skin: '#F2CBB2',
    outfit: '#5B21B6',
    accent: '#C4B5FD',
    hair: '#24162E',
    hat: 'beret_violet',
    prop: 'flag_fr',
  },
  {
    id: 'alya',
    name: 'Alya',
    role: 'German',
    delayMs: 820,
    skin: '#E2B293',
    outfit: '#0F172A',
    accent: '#22D3EE',
    hair: '#1B1829',
    hat: 'none',
    prop: 'mic',
  },
];

const JUMP_SPARKS = [
  { tx: '-34px', ty: '-28px', color: '#FDE047', delay: '110ms', size: 6 },
  { tx: '34px', ty: '-30px', color: '#F59E0B', delay: '130ms', size: 6 },
  { tx: '-22px', ty: '-54px', color: '#FB7185', delay: '220ms', size: 5 },
  { tx: '24px', ty: '-58px', color: '#38BDF8', delay: '240ms', size: 5 },
  { tx: '-42px', ty: '-12px', color: '#F59E0B', delay: '160ms', size: 4 },
  { tx: '42px', ty: '-14px', color: '#FDE047', delay: '180ms', size: 4 },
];

const CharacterSprite: React.FC<{ char: TitleCharacterSpec; isJumping?: boolean }> = ({
  char,
  isJumping = false,
}) => {
  const sizeCls = char.isHero
    ? 'w-14 h-20 sm:w-20 sm:h-28'
    : 'w-10 h-14 sm:w-14 sm:h-20';

  const spriteAnimClass = isJumping
    ? char.isHero
      ? 'title-hero-jump'
      : 'title-npc-cheer'
    : 'ui-icon-float';

  return (
    <div
      className={`relative flex flex-col items-center ${char.isHero ? 'z-10 mx-0.5 sm:mx-1.5' : 'opacity-95'}`}
    >
      {char.isHero && isJumping && (
        <div className="pointer-events-none absolute bottom-7 left-1/2 -translate-x-1/2">
          {JUMP_SPARKS.map((sp, idx) => (
            <span
              key={idx}
              className="title-pixel-burst absolute block border border-[#090612]"
              style={
                {
                  width: `${sp.size}px`,
                  height: `${sp.size}px`,
                  backgroundColor: sp.color,
                  animationDelay: sp.delay,
                  '--tx': sp.tx,
                  '--ty': sp.ty,
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}

      <div
        className={`flex flex-col items-center ${spriteAnimClass}`}
        style={
          !isJumping
            ? { animationDelay: `${char.delayMs}ms` }
            : !char.isHero
              ? { animationDelay: `${160 + (char.delayMs % 240)}ms` }
              : undefined
        }
      >
        <svg
          viewBox="0 0 24 32"
          shapeRendering="crispEdges"
          className={`${sizeCls} drop-shadow-[0_4px_0_#090612]`}
          aria-hidden="true"
        >

        {/* Legs & Boots */}
        <rect x="7" y="23" width="4" height="7" fill="#090612" />
        <rect x="13" y="23" width="4" height="7" fill="#090612" />
        <rect x="8" y="23" width="2" height="6" fill="#1E293B" />
        <rect x="14" y="23" width="2" height="6" fill="#1E293B" />
        <rect x="7" y="27" width="4" height="2" fill={char.isHero ? '#F59E0B' : '#475569'} />
        <rect x="13" y="27" width="4" height="2" fill={char.isHero ? '#F59E0B' : '#475569'} />

        {/* Torso / Outfit */}
        <rect x="6" y="14" width="12" height="10" fill="#090612" />
        <rect x="7" y="15" width="10" height="8" fill={char.outfit} />
        {/* Sash / Accent */}
        <rect x="11" y="15" width="2" height="8" fill={char.accent} />

        {/* Arms */}
        <rect x="4" y="15" width="3" height="7" fill="#090612" />
        <rect x="17" y="15" width="3" height="7" fill="#090612" />
        <rect x="5" y="16" width="1" height="5" fill={char.outfit} />
        <rect x="18" y="16" width="1" height="5" fill={char.outfit} />

        {/* Signature Handheld Pixel Item */}
        {char.prop === 'diamond' && (
          <>
            <rect x="18" y="16" width="4" height="4" fill="#090612" />
            <rect x="19" y="17" width="2" height="2" fill="#38BDF8" />
          </>
        )}
        {char.prop === 'potion' && (
          <>
            <rect x="18" y="15" width="4" height="5" fill="#090612" />
            <rect x="19" y="17" width="2" height="2" fill="#22C55E" />
          </>
        )}
        {char.prop === 'vial' && (
          <>
            <rect x="18" y="15" width="4" height="5" fill="#090612" />
            <rect x="19" y="17" width="2" height="2" fill="#F59E0B" />
          </>
        )}
        {char.prop === 'book' && (
          <>
            <rect x="18" y="16" width="5" height="4" fill="#090612" />
            <rect x="19" y="17" width="3" height="2" fill="#FEF3C7" />
          </>
        )}
        {char.prop === 'flag_fr' && (
          <>
            <rect x="19" y="11" width="1" height="10" fill="#090612" />
            <rect x="20" y="11" width="3" height="4" fill="#2563EB" />
            <rect x="21" y="11" width="1" height="4" fill="#FAF5EE" />
            <rect x="22" y="11" width="1" height="4" fill="#EF4444" />
          </>
        )}
        {char.prop === 'mic' && (
          <>
            <rect x="18" y="15" width="2" height="5" fill="#090612" />
            <rect x="18" y="14" width="3" height="3" fill="#22D3EE" />
          </>
        )}
        {char.prop === 'globe' && (
          <>
            <rect x="18" y="16" width="4" height="4" fill="#090612" />
            <rect x="19" y="17" width="2" height="2" fill="#34D399" />
          </>
        )}
        {char.prop === 'marigold' && (
          <>
            <rect x="18" y="15" width="4" height="4" fill="#090612" />
            <rect x="19" y="16" width="2" height="2" fill="#FACC15" />
          </>
        )}

        {/* Head Outline & Face */}
        <rect x="6" y="4" width="12" height="11" fill="#090612" />
        <rect x="7" y="5" width="10" height="9" fill={char.skin} />

        {/* Hair (non-skull characters) */}
        {!char.isSkull && (
          <>
            <rect x="7" y="5" width="10" height="3" fill={char.hair} />
            {(char.id === 'remas' || char.id === 'karma' || char.id === 'alya') && (
              <>
                <rect x="6" y="7" width="1" height="6" fill={char.hair} />
                <rect x="17" y="7" width="1" height="6" fill={char.hair} />
              </>
            )}
          </>
        )}

        {/* Friendly Expressive Eyes, Cheeks & Smile */}
        {char.isSkull ? (
          <>
            {/* Warm marigold brow petal accent */}
            <rect x="8" y="7" width="3" height="1" fill="#EA580C" />
            <rect x="13" y="7" width="3" height="1" fill="#EA580C" />
            {/* Bright sclera + friendly dark iris + white catchlight */}
            <rect x="8" y="8" width="3" height="2" fill="#FFFDF9" />
            <rect x="13" y="8" width="3" height="2" fill="#FFFDF9" />
            <rect x="9" y="8" width="2" height="2" fill="#090612" />
            <rect x="13" y="8" width="2" height="2" fill="#090612" />
            <rect x="9" y="8" width="1" height="1" fill="#FFFFFF" />
            <rect x="13" y="8" width="1" height="1" fill="#FFFFFF" />
            {/* Coral blush + happy smile */}
            <rect x="7" y="11" width="2" height="1" fill="#FB7185" />
            <rect x="15" y="11" width="2" height="1" fill="#FB7185" />
            <rect x="10" y="12" width="4" height="1" fill="#090612" />
            <rect x="9" y="11" width="1" height="1" fill="#090612" />
            <rect x="14" y="11" width="1" height="1" fill="#090612" />
          </>
        ) : (
          <>
            {/* Bright sclera + dark pupil + white catchlight */}
            <rect x="8" y="9" width="3" height="2" fill="#FFFDF9" />
            <rect x="13" y="9" width="3" height="2" fill="#FFFDF9" />
            <rect x="9" y="9" width="2" height="2" fill="#090612" />
            <rect x="13" y="9" width="2" height="2" fill="#090612" />
            <rect x="9" y="9" width="1" height="1" fill="#FFFFFF" />
            <rect x="13" y="9" width="1" height="1" fill="#FFFFFF" />
            {/* Warm blush cheeks + friendly smile */}
            <rect x="7" y="11" width="2" height="1" fill="#F4A28C" />
            <rect x="15" y="11" width="2" height="1" fill="#F4A28C" />
            <rect x="10" y="12" width="4" height="1" fill="#5C2B29" />
            <rect x="9" y="11" width="1" height="1" fill="#5C2B29" />
            <rect x="14" y="11" width="1" height="1" fill="#5C2B29" />
          </>
        )}

        {/* Headgear */}
        {char.hat === 'crown' && (
          <>
            <rect x="7" y="2" width="10" height="3" fill="#090612" />
            <rect x="8" y="3" width="2" height="2" fill="#F59E0B" />
            <rect x="11" y="2" width="2" height="3" fill="#FB923C" />
            <rect x="14" y="3" width="2" height="2" fill="#F59E0B" />
          </>
        )}
        {char.hat === 'sombrero' && (
          <>
            <rect x="4" y="4" width="16" height="2" fill="#090612" />
            <rect x="8" y="1" width="8" height="4" fill="#090612" />
            <rect x="5" y="4" width="14" height="1" fill="#B45309" />
            <rect x="9" y="2" width="6" height="2" fill="#F59E0B" />
          </>
        )}
        {char.hat === 'goggles_green' && (
          <>
            <rect x="7" y="5" width="10" height="2" fill="#090612" />
            <rect x="8" y="5" width="3" height="2" fill="#4ADE80" />
            <rect x="13" y="5" width="3" height="2" fill="#4ADE80" />
          </>
        )}
        {char.hat === 'visor' && (
          <>
            <rect x="7" y="8" width="10" height="3" fill="#090612" />
            <rect x="8" y="9" width="8" height="1" fill="#2DD4BF" />
          </>
        )}
        {(char.hat === 'beret_rose' || char.hat === 'beret_violet') && (
          <>
            <rect x="6" y="2" width="12" height="3" fill="#090612" />
            <rect
              x="7"
              y="3"
              width="10"
              height="2"
              fill={char.hat === 'beret_rose' ? '#E11D48' : '#7C3AED'}
            />
          </>
        )}
        {char.hat === 'cap_amber' && (
          <>
            <rect x="6" y="2" width="12" height="3" fill="#090612" />
            <rect x="7" y="3" width="10" height="2" fill="#D97706" />
            <rect x="14" y="4" width="6" height="2" fill="#090612" />
            <rect x="14" y="4" width="5" height="1" fill="#F59E0B" />
          </>
        )}
        </svg>

        <div
          className={`mt-1 px-1.5 py-0.5 border-2 border-[#090612] font-mono-num font-bold leading-none shadow-[2px_2px_0_#090612] whitespace-nowrap ${
            char.isHero
              ? 'bg-amber-400 text-[#150D29] text-[10px] sm:text-[11px]'
              : 'bg-[#1D1533] text-[#FAF5EE] text-[9px] sm:text-[10px]'
          }`}
        >
          {char.name}
        </div>
      </div>

      {/* Stationary ground shadow beneath character */}
      <div
        className={`mt-1 h-1.5 bg-[#090612]/70 ${
          char.isHero ? 'w-10 sm:w-12' : 'w-7 sm:w-9'
        } ${char.isHero && isJumping ? 'title-jump-shadow' : ''}`}
      />
    </div>
  );
};

export const TitleCharactersLineup: React.FC<{ isJumping?: boolean }> = ({
  isJumping = false,
}) => {
  return (
    <div className="relative z-10 flex items-end justify-center gap-0.5 sm:gap-2 md:gap-3.5 px-2 pt-2">
      {LINEUP.map((char) => (
        <CharacterSprite key={char.id} char={char} isJumping={isJumping} />
      ))}
    </div>
  );
};
