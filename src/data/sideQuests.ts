import { SideQuestId } from '../types/game';

export interface SideQuestDef {
  id: SideQuestId;
  title: string;
  npcName: string;
  district: string;
  subtitle: string;
  rewardCoins: number;
  unlockAfterCount: number;
  x: number;
  z: number;
  facingYaw: number;
  accentColor: string;
  pixelBadge: 'flame' | 'bomb' | 'crown' | 'key';
  npcStyle: 'poncho' | 'coat' | 'jacket' | 'tunic';
  npcColors: {
    torso: string;
    accent: string;
    pants: string;
  };
  dialoguePrompt: string;
  completionQuote: string;
}

export const SIDE_QUESTS: SideQuestDef[] = [
  {
    id: 'pinata_mercado',
    title: 'Fiesta Piñata Smash',
    npcName: 'Doña Valentina',
    district: 'Mercado West Plaza',
    subtitle: 'Shatter the enchanted star piñata under the twilight lanterns.',
    rewardCoins: 75,
    unlockAfterCount: 1,
    x: -64,
    z: 18,
    facingYaw: Math.PI / 4,
    accentColor: '#EC4899',
    pixelBadge: 'bomb',
    npcStyle: 'poncho',
    npcColors: {
      torso: '#BE185D',
      accent: '#FBBF24',
      pants: '#1E1B4B',
    },
    dialoguePrompt:
      'Bienvenidos al Mercado de Alebrijes! El Rey’s shadow silenced our festival courtyard—strike true as the star piñata swings past center to scatter golden light!',
    completionQuote:
      '¡Olé! Candy stars rain across the market! Take these 75 Marigold Coins, campeón!',
  },
  {
    id: 'mariachi_serenata',
    title: 'Mariachi Beat Serenata',
    npcName: 'Maestro Mateo',
    district: 'Barrio Serenata East',
    subtitle: 'Restore the fallen notes of the Barrio Serenata.',
    rewardCoins: 75,
    unlockAfterCount: 2,
    x: 64,
    z: 18,
    facingYaw: -Math.PI / 4,
    accentColor: '#38BDF8',
    pixelBadge: 'crown',
    npcStyle: 'coat',
    npcColors: {
      torso: '#1D4ED8',
      accent: '#FCD34D',
      pants: '#0F172A',
    },
    dialoguePrompt:
      'Our serenata band lost its brass echo to the obsidian wind. Gather six wandering notes before the final chord fades!',
    completionQuote:
      '¡Magnífico! Even the rooftop lanterns danced to your beat! Here are 75 Marigold Coins!',
  },
  {
    id: 'candles_panteon',
    title: 'Velas of the Panteón',
    npcName: 'Abuela Luz',
    district: 'Panteón de la Luz',
    subtitle: 'Rekindle the four ancient ancestor flames.',
    rewardCoins: 75,
    unlockAfterCount: 3,
    x: -44,
    z: 84,
    facingYaw: 0,
    accentColor: '#F59E0B',
    pixelBadge: 'flame',
    npcStyle: 'tunic',
    npcColors: {
      torso: '#7E22CE',
      accent: '#F59E0B',
      pants: '#1F162E',
    },
    dialoguePrompt:
      'A chill wind from El Rey’s caldera snuffed out the Panteón shrines. Carry Don Cempa’s spark to all four waiting tapers.',
    completionQuote:
      'Look how warmly the stone altars shine now! Accept 75 Marigold Coins with my blessing!',
  },
  {
    id: 'chest_observatorio',
    title: 'Aztec Star-Key Chest',
    npcName: 'Astrónomo Sol',
    district: 'Observatorio del Sol',
    subtitle: 'Unseal three celestial tumblers of the Star-Vault.',
    rewardCoins: 75,
    unlockAfterCount: 4,
    x: 44,
    z: 84,
    facingYaw: 0,
    accentColor: '#FBBF24',
    pixelBadge: 'key',
    npcStyle: 'jacket',
    npcColors: {
      torso: '#0F766E',
      accent: '#FDE047',
      pants: '#1C1917',
    },
    dialoguePrompt:
      'Above the southern plaza sleeps the Sun-Key Vault. Align each golden tumbler with the starlight meridian to wake the ancient reliquary.',
    completionQuote:
      'The celestial chest opens with pixel stardust! Claim your 75 Marigold Coins, traveler!',
  },
];
