import React from 'react';

export type PortraitCharacterId =
  | 'player'
  | 'math'
  | 'omar'
  | 'english'
  | 'remas'
  | 'french'
  | 'karma'
  | 'german'
  | 'alya'
  | 'chemistry'
  | 'chem_adam'
  | 'chem_ali'
  | 'adam'
  | 'ali'
  | 'social_studies'
  | 'anas'
  | 'elderly_woman'
  | 'narrator'
  | 'boss_skeleton'
  | string;

interface CharacterPortraitProps {
  characterId: PortraitCharacterId;
  isTalking?: boolean;
  isSpeaking?: boolean;
  variant?: 'square' | 'gba' | 'coco';
  className?: string;
  accentColor?: string;
}

type PixelPortraitId =
  | 'player'
  | 'omar'
  | 'remas'
  | 'karma'
  | 'alya'
  | 'adam'
  | 'ali'
  | 'anas'
  | 'elderly_woman'
  | 'narrator'
  | 'boss_skeleton';

const ALIAS_MAP: Record<string, PixelPortraitId> = {
  player: 'player',
  math: 'omar',
  omar: 'omar',
  english: 'remas',
  remas: 'remas',
  french: 'karma',
  karma: 'karma',
  german: 'alya',
  alya: 'alya',
  chemistry: 'adam',
  chem_adam: 'adam',
  adam: 'adam',
  chem_ali: 'ali',
  ali: 'ali',
  social_studies: 'anas',
  anas: 'anas',
  elderly_woman: 'elderly_woman',
  narrator: 'narrator',
  boss_skeleton: 'boss_skeleton',
};

interface PxStyle {
  bg: string;
  skin: string;
  skinShade: string;
  hair: string;
  hairHi: string;
  shirt: string;
  shirtAccent: string;
  eyes: 'dark' | 'glasses' | 'visor' | 'shades' | 'calavera' | 'boss';
  cheek?: string;
  hairMode:
    | 'skull'
    | 'short'
    | 'bun'
    | 'long_side'
    | 'wavy'
    | 'curly'
    | 'cap_back'
    | 'elder_bun'
    | 'boss_crown';
  hat?: 'marigold' | 'beret_rose' | 'beret_violet' | 'cap_amber' | 'sombrero' | 'none';
  mouthMode?: 'smile' | 'smirk' | 'stitch' | 'fangs';
}

const STYLES: Record<Exclude<PixelPortraitId, 'narrator'>, PxStyle> = {
  // Photo 2 pastel square tile backdrops + crisp 24x24 symmetrical pixel character designs
  player: {
    bg: '#F4E8B8',
    skin: '#FAF5EE',
    skinShade: '#E2D6C5',
    hair: '#1E1433',
    hairHi: '#3B2866',
    shirt: '#1E1433',
    shirtAccent: '#F59E0B',
    eyes: 'calavera',
    cheek: '#FB7185',
    hairMode: 'skull',
    hat: 'marigold',
    mouthMode: 'smile',
  },
  omar: {
    bg: '#74E0D8',
    skin: '#E6B89C',
    skinShade: '#C49172',
    hair: '#1A1726',
    hairHi: '#3A3452',
    shirt: '#0F766E',
    shirtAccent: '#2DD4BF',
    eyes: 'visor',
    cheek: '#F4A28C',
    hairMode: 'short',
    hat: 'none',
    mouthMode: 'smile',
  },
  remas: {
    bg: '#F68CB8',
    skin: '#F1C7A8',
    skinShade: '#D1A07D',
    hair: '#2D1A18',
    hairHi: '#593430',
    shirt: '#9F1239',
    shirtAccent: '#FB7185',
    eyes: 'dark',
    cheek: '#F472B6',
    hairMode: 'wavy',
    hat: 'beret_rose',
    mouthMode: 'smile',
  },
  karma: {
    bg: '#C7F2CE',
    skin: '#F2CBB2',
    skinShade: '#CF9E80',
    hair: '#24162E',
    hairHi: '#533569',
    shirt: '#6D28D9',
    shirtAccent: '#C4B5FD',
    eyes: 'glasses',
    cheek: '#FB7185',
    hairMode: 'bun',
    hat: 'beret_violet',
    mouthMode: 'smile',
  },
  alya: {
    bg: '#74E0D8',
    skin: '#E2B293',
    skinShade: '#BC8A6B',
    hair: '#1B1829',
    hairHi: '#06B6D4',
    shirt: '#0E7490',
    shirtAccent: '#67E8F9',
    eyes: 'shades',
    cheek: '#F472B6',
    hairMode: 'long_side',
    hat: 'none',
    mouthMode: 'smirk',
  },
  adam: {
    bg: '#C7F2CE',
    skin: '#DCA885',
    skinShade: '#B6805C',
    hair: '#1A1512',
    hairHi: '#3E332C',
    shirt: '#F8FAFC',
    shirtAccent: '#10B981',
    eyes: 'glasses',
    cheek: '#F4A28C',
    hairMode: 'short',
    hat: 'none',
    mouthMode: 'smile',
  },
  ali: {
    bg: '#F4E8B8',
    skin: '#D49B78',
    skinShade: '#AD7452',
    hair: '#3E2723',
    hairHi: '#6D4C41',
    shirt: '#1E293B',
    shirtAccent: '#F59E0B',
    eyes: 'dark',
    cheek: '#FB923C',
    hairMode: 'cap_back',
    hat: 'cap_amber',
    mouthMode: 'smile',
  },
  anas: {
    bg: '#74E0D8',
    skin: '#D69F7E',
    skinShade: '#B07958',
    hair: '#1A110E',
    hairHi: '#422B23',
    shirt: '#B45309',
    shirtAccent: '#FDE047',
    eyes: 'dark',
    cheek: '#F4A28C',
    hairMode: 'curly',
    hat: 'sombrero',
    mouthMode: 'smile',
  },
  elderly_woman: {
    bg: '#F68CB8',
    skin: '#DDB092',
    skinShade: '#B8896B',
    hair: '#E2E8F0',
    hairHi: '#FFFFFF',
    shirt: '#7E22CE',
    shirtAccent: '#F9A8D4',
    eyes: 'glasses',
    cheek: '#F472B6',
    hairMode: 'elder_bun',
    hat: 'none',
    mouthMode: 'smile',
  },
  boss_skeleton: {
    bg: '#3B1024',
    skin: '#EAE2D0',
    skinShade: '#B5A894',
    hair: '#1C1917',
    hairHi: '#EF4444',
    shirt: '#18181B',
    shirtAccent: '#F97316',
    eyes: 'boss',
    hairMode: 'boss_crown',
    hat: 'none',
    mouthMode: 'fangs',
  },
};

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  characterId,
  isTalking = false,
  isSpeaking = false,
  variant = 'coco',
  className = '',
  accentColor,
}) => {
  const talking = Boolean(isTalking || isSpeaking);
  const resolved: PixelPortraitId = ALIAS_MAP[characterId] ?? 'player';

  const frameClass =
    variant === 'gba'
      ? 'border-[3px] border-[#181822] shadow-[2px_2px_0_#090711]'
      : variant === 'square'
      ? 'border-[3px] border-[#090612] shadow-[3px_3px_0_#090612]'
      : 'border-[3px] border-[#090612] shadow-[3px_3px_0_#090612]';

  // Photo 1 pixel open-book narrator badge
  if (resolved === 'narrator') {
    return (
      <div
        className={`relative overflow-hidden select-none shrink-0 ${frameClass} ${className}`}
        style={{ backgroundColor: accentColor ? '#F4E8B8' : '#F4E8B8' }}
      >
        <svg viewBox="0 0 24 24" className="w-full h-full block" shapeRendering="crispEdges">
          <rect width="24" height="24" fill="#F4E8B8" />
          <rect x="4" y="6" width="16" height="13" fill="#090612" />
          <rect x="3" y="8" width="18" height="10" fill="#090612" />
          <rect x="5" y="7" width="6" height="10" fill="#FFFDF7" />
          <rect x="13" y="7" width="6" height="10" fill="#F5EDE0" />
          <rect x="11" y="7" width="2" height="11" fill="#92400E" />
          <rect x="4" y="16" width="16" height="2" fill="#B45309" />
          <rect x="6" y="9" width="4" height="1" fill="#B45309" />
          <rect x="6" y="11" width="4" height="1" fill="#78716C" />
          <rect x="6" y="13" width="3" height="1" fill="#78716C" />
          <rect x="14" y="9" width="4" height="1" fill="#F59E0B" />
          <rect x="14" y="11" width="4" height="1" fill="#78716C" />
          <rect x="14" y="13" width="3" height="1" fill="#78716C" />
          <rect x="16" y="17" width="2" height="4" fill="#EF4444" />
          <rect x="16" y="20" width="1" height="1" fill="#090612" />
        </svg>
      </div>
    );
  }

  const s = STYLES[resolved];
  const ink = '#090612';

  return (
    <div
      className={`relative overflow-hidden select-none shrink-0 ${frameClass} ${className}`}
      style={{ backgroundColor: s.bg }}
    >
      <svg
        viewBox="0 0 24 24"
        className={`w-full h-full block ${talking ? 'portrait-talking-head' : 'portrait-idle-head'}`}
        shapeRendering="crispEdges"
      >
        {/* Photo 2 Crisp Solid Pastel Square Tile Backdrop */}
        <rect width="24" height="24" fill={s.bg} />
        <rect x="1" y="1" width="2" height="1" fill="#FFFFFF" opacity="0.32" />

        {/* Back hair behind ears/neck */}
        {s.hairMode === 'wavy' && (
          <>
            <rect x="4" y="7" width="16" height="13" fill={ink} />
            <rect x="5" y="8" width="14" height="11" fill={s.hair} />
            <rect x="4" y="16" width="2" height="4" fill={s.hair} />
            <rect x="18" y="14" width="2" height="5" fill={s.hair} />
          </>
        )}
        {s.hairMode === 'long_side' && (
          <>
            <rect x="4" y="7" width="16" height="14" fill={ink} />
            <rect x="5" y="8" width="14" height="12" fill={s.hair} />
            <rect x="5" y="12" width="1" height="6" fill={s.hairHi} />
            <rect x="18" y="12" width="1" height="6" fill={s.hairHi} />
          </>
        )}
        {s.hairMode === 'bun' && (
          <>
            <rect x="5" y="3" width="5" height="4" fill={ink} />
            <rect x="6" y="4" width="3" height="2" fill={s.hair} />
          </>
        )}
        {s.hairMode === 'elder_bun' && (
          <>
            <rect x="4" y="4" width="5" height="5" fill={ink} />
            <rect x="5" y="5" width="3" height="3" fill={s.hair} />
            <rect x="5" y="5" width="1" height="1" fill={s.hairHi} />
          </>
        )}

        {/* Symmetrical Shoulders / Collar / Outfit centered at x=6..17 */}
        <rect x="6" y="19" width="12" height="5" fill={ink} />
        <rect x="5" y="20" width="14" height="4" fill={ink} />
        <rect x="7" y="20" width="10" height="4" fill={s.shirt} />
        <rect x="6" y="21" width="12" height="3" fill={s.shirt} />
        <rect x="10" y="20" width="4" height="4" fill={s.shirtAccent} />
        <rect x="10" y="18" width="4" height="2" fill={s.skinShade} />

        {/* Symmetrical 10px Head Silhouette (x=7..16, exact center x=11..12) */}
        <rect x="7" y="5" width="10" height="14" fill={ink} />
        <rect x="6" y="6" width="12" height="12" fill={ink} />
        <rect x="5" y="11" width="2" height="3" fill={ink} />
        <rect x="17" y="11" width="2" height="3" fill={ink} />
        {/* Head Skin Fill */}
        <rect x="7" y="6" width="10" height="12" fill={s.skin} />
        <rect x="8" y="5" width="8" height="1" fill={s.skin} />
        <rect x="8" y="17" width="8" height="1" fill={s.skinShade} />
        <rect x="6" y="12" width="1" height="2" fill={s.skin} />
        <rect x="17" y="12" width="1" height="2" fill={s.skin} />

        {/* Subtle calavera jaw contour */}
        {s.eyes === 'calavera' && (
          <>
            <rect x="7" y="15" width="1" height="2" fill={s.skinShade} />
            <rect x="16" y="15" width="1" height="2" fill={s.skinShade} />
          </>
        )}

        {/* Symmetrical Warm Blush Cheeks */}
        {s.cheek && (
          <>
            <rect x="7" y="13" width="2" height="1" fill={s.cheek} />
            <rect x="15" y="13" width="2" height="1" fill={s.cheek} />
          </>
        )}

        {/* Hair / Top Crown */}
        {s.hairMode === 'short' && (
          <>
            <rect x="7" y="4" width="10" height="4" fill={ink} />
            <rect x="6" y="5" width="12" height="3" fill={s.hair} />
            <rect x="7" y="5" width="10" height="2" fill={s.hair} />
            <rect x="10" y="5" width="3" height="1" fill={s.hairHi} />
            <rect x="7" y="7" width="1" height="3" fill={s.hair} />
            <rect x="16" y="7" width="1" height="3" fill={s.hair} />
          </>
        )}
        {s.hairMode === 'curly' && (
          <>
            <rect x="6" y="4" width="12" height="4" fill={ink} />
            <rect x="7" y="5" width="10" height="3" fill={s.hair} />
            <rect x="6" y="6" width="2" height="4" fill={s.hair} />
            <rect x="16" y="6" width="2" height="4" fill={s.hair} />
            <rect x="10" y="5" width="3" height="1" fill={s.hairHi} />
          </>
        )}
        {s.hairMode === 'wavy' && (
          <>
            <rect x="7" y="5" width="10" height="3" fill={s.hair} />
            <rect x="10" y="5" width="3" height="1" fill={s.hairHi} />
            <rect x="15" y="7" width="2" height="2" fill={s.hair} />
          </>
        )}
        {s.hairMode === 'bun' && (
          <>
            <rect x="7" y="5" width="10" height="3" fill={s.hair} />
            <rect x="7" y="7" width="1" height="3" fill={s.hair} />
            <rect x="16" y="7" width="1" height="3" fill={s.hair} />
            <rect x="10" y="5" width="3" height="1" fill={s.hairHi} />
          </>
        )}
        {s.hairMode === 'long_side' && (
          <>
            <rect x="6" y="5" width="12" height="3" fill={s.hair} />
            <rect x="8" y="5" width="3" height="1" fill={s.hairHi} />
            <rect x="6" y="8" width="2" height="4" fill={s.hair} />
            <rect x="16" y="8" width="2" height="4" fill={s.hair} />
          </>
        )}
        {s.hairMode === 'cap_back' && (
          <>
            <rect x="7" y="6" width="10" height="2" fill={s.hair} />
            <rect x="6" y="8" width="2" height="3" fill={s.hair} />
            <rect x="16" y="8" width="2" height="3" fill={s.hair} />
          </>
        )}
        {s.hairMode === 'elder_bun' && (
          <>
            <rect x="7" y="5" width="10" height="3" fill={s.hair} />
            <rect x="10" y="5" width="4" height="1" fill={s.hairHi} />
          </>
        )}
        {s.hairMode === 'boss_crown' && (
          <>
            <rect x="6" y="2" width="1" height="4" fill={ink} />
            <rect x="9" y="1" width="1" height="5" fill={ink} />
            <rect x="11" y="1" width="2" height="5" fill={ink} />
            <rect x="14" y="1" width="1" height="5" fill={ink} />
            <rect x="17" y="2" width="1" height="4" fill={ink} />
            <rect x="7" y="4" width="10" height="2" fill="#D97706" />
            <rect x="7" y="3" width="1" height="2" fill="#FDE047" />
            <rect x="11" y="2" width="2" height="3" fill="#FDE047" />
            <rect x="16" y="3" width="1" height="2" fill="#FDE047" />
            <rect x="11" y="4" width="2" height="1" fill="#EF4444" />
            <rect x="8" y="4" width="1" height="1" fill="#10B981" />
            <rect x="15" y="4" width="1" height="1" fill="#10B981" />
          </>
        )}

        {/* Hats & Accessories */}
        {s.hat === 'marigold' && (
          <>
            <rect x="6" y="4" width="12" height="3" fill={ink} />
            <rect x="7" y="4" width="2" height="2" fill="#EA580C" />
            <rect x="10" y="3" width="4" height="3" fill="#FBBF24" />
            <rect x="11" y="4" width="2" height="1" fill="#FEF08A" />
            <rect x="15" y="4" width="2" height="2" fill="#F97316" />
            {/* Forehead calavera marigold gem */}
            <rect x="11" y="7" width="2" height="1" fill="#EC4899" />
          </>
        )}
        {s.hat === 'beret_rose' && (
          <>
            <rect x="6" y="2" width="11" height="4" fill={ink} />
            <rect x="11" y="1" width="2" height="2" fill={ink} />
            <rect x="7" y="3" width="9" height="2" fill="#BE123C" />
            <rect x="9" y="3" width="4" height="1" fill="#FB7185" />
          </>
        )}
        {s.hat === 'beret_violet' && (
          <>
            <rect x="7" y="2" width="10" height="4" fill={ink} />
            <rect x="8" y="3" width="8" height="2" fill="#6D28D9" />
            <rect x="10" y="3" width="4" height="1" fill="#C4B5FD" />
          </>
        )}
        {s.hat === 'cap_amber' && (
          <>
            <rect x="6" y="3" width="11" height="4" fill={ink} />
            <rect x="7" y="4" width="9" height="2" fill="#D97706" />
            <rect x="10" y="4" width="4" height="1" fill="#FDE047" />
            <rect x="16" y="5" width="4" height="2" fill={ink} />
            <rect x="16" y="5" width="3" height="1" fill="#B45309" />
          </>
        )}
        {s.hat === 'sombrero' && (
          <>
            <rect x="8" y="1" width="8" height="4" fill={ink} />
            <rect x="9" y="2" width="6" height="2" fill="#D97706" />
            <rect x="3" y="4" width="18" height="3" fill={ink} />
            <rect x="4" y="5" width="16" height="1" fill="#F59E0B" />
            <rect x="9" y="4" width="6" height="1" fill="#EF4444" />
          </>
        )}

        {/* Symmetrical Nose Pixel Mark */}
        {s.eyes === 'calavera' || s.eyes === 'boss' ? (
          <rect x="11" y="12" width="2" height="1" fill={s.eyes === 'boss' ? ink : '#EA580C'} />
        ) : (
          <rect x="11" y="12" width="2" height="1" fill={s.skinShade} />
        )}

        {/* Friendly Symmetrical Eyes Layer (Animated Blinking!) */}
        <g className="portrait-blink-eyes">
          {s.eyes === 'calavera' ? (
            <>
              {/* Warm marigold petal eyebrows */}
              <rect x="8" y="8" width="3" height="1" fill="#EA580C" />
              <rect x="13" y="8" width="3" height="1" fill="#EA580C" />
              {/* Bright cream sclera + friendly dark iris + sparkle catchlight */}
              <rect x="8" y="10" width="3" height="2" fill="#FFFDF9" />
              <rect x="13" y="10" width="3" height="2" fill="#FFFDF9" />
              <rect x="9" y="10" width="2" height="2" fill={ink} />
              <rect x="13" y="10" width="2" height="2" fill={ink} />
              <rect x="9" y="10" width="1" height="1" fill="#FFFFFF" />
              <rect x="13" y="10" width="1" height="1" fill="#FFFFFF" />
            </>
          ) : s.eyes === 'boss' ? (
            <>
              {/* Sharp heroic boss brow + glowing crimson visor eyes */}
              <rect x="8" y="8" width="3" height="1" fill="#7F1D1D" />
              <rect x="13" y="8" width="3" height="1" fill="#7F1D1D" />
              <rect x="8" y="9" width="3" height="3" fill={ink} />
              <rect x="13" y="9" width="3" height="3" fill={ink} />
              <rect x="9" y="10" width="2" height="1" fill="#EF4444" />
              <rect x="13" y="10" width="2" height="1" fill="#EF4444" />
              <rect x="9" y="10" width="1" height="1" fill="#FEF08A" />
              <rect x="14" y="10" width="1" height="1" fill="#FEF08A" />
            </>
          ) : s.eyes === 'visor' ? (
            <>
              <rect x="7" y="9" width="10" height="3" fill={ink} />
              <rect x="8" y="10" width="8" height="1" fill="#2DD4BF" />
              <rect x="9" y="10" width="2" height="1" fill="#CCFBF1" />
              <rect x="13" y="10" width="2" height="1" fill="#CCFBF1" />
            </>
          ) : s.eyes === 'shades' ? (
            <>
              <rect x="7" y="9" width="4" height="3" fill={ink} />
              <rect x="13" y="9" width="4" height="3" fill={ink} />
              <rect x="11" y="10" width="2" height="1" fill={ink} />
              <rect x="8" y="10" width="2" height="1" fill="#22D3EE" />
              <rect x="14" y="10" width="2" height="1" fill="#22D3EE" />
            </>
          ) : s.eyes === 'glasses' ? (
            <>
              <rect x="7" y="9" width="4" height="3" fill={ink} />
              <rect x="13" y="9" width="4" height="3" fill={ink} />
              <rect x="11" y="10" width="2" height="1" fill={ink} />
              <rect x="8" y="10" width="2" height="1" fill="#FFFDF9" />
              <rect x="9" y="10" width="1" height="1" fill={ink} />
              <rect x="14" y="10" width="2" height="1" fill="#FFFDF9" />
              <rect x="14" y="10" width="1" height="1" fill={ink} />
            </>
          ) : (
            <>
              {/* Expressive brows + bright sclera + dark iris + sparkle */}
              <rect x="8" y="8" width="3" height="1" fill={s.hair} />
              <rect x="13" y="8" width="3" height="1" fill={s.hair} />
              <rect x="8" y="10" width="3" height="2" fill="#FFFDF9" />
              <rect x="13" y="10" width="3" height="2" fill="#FFFDF9" />
              <rect x="9" y="10" width="2" height="2" fill={ink} />
              <rect x="13" y="10" width="2" height="2" fill={ink} />
              <rect x="9" y="10" width="1" height="1" fill="#FFFFFF" />
              <rect x="13" y="10" width="1" height="1" fill="#FFFFFF" />
            </>
          )}
        </g>

        {/* Friendly Symmetrical Mouth Layer (Animated Talking Pixels!) */}
        {talking ? (
          <g className="portrait-talking-mouth">
            <rect x="10" y="15" width="4" height="2" fill={ink} />
            <rect
              x="11"
              y="15"
              width="2"
              height="1"
              fill={s.eyes === 'calavera' || s.eyes === 'boss' ? '#FDE047' : '#FB7185'}
            />
          </g>
        ) : s.mouthMode === 'fangs' ? (
          <>
            <rect x="9" y="15" width="6" height="1" fill={ink} />
            <rect x="9" y="14" width="1" height="1" fill="#FFFDF7" />
            <rect x="14" y="14" width="1" height="1" fill="#FFFDF7" />
          </>
        ) : s.mouthMode === 'smirk' ? (
          <>
            <rect x="10" y="15" width="4" height="1" fill={ink} />
            <rect x="14" y="14" width="1" height="1" fill={ink} />
          </>
        ) : (
          <>
            <rect x="10" y="15" width="4" height="1" fill={ink} />
            <rect x="9" y="14" width="1" height="1" fill={ink} />
            <rect x="14" y="14" width="1" height="1" fill={ink} />
          </>
        )}
      </svg>
    </div>
  );
};
