import { NPC_PROFILES, QUEST_NODES } from './projectContent';
import { SubjectId } from '../types/game';

export type PetId = 'xolo_pup' | 'calavera_kitty' | 'spirit_axolotl' | 'monarch_owl' | 'alebrije_dragon';

export interface PetDef {
  id: PetId;
  name: string;
  species: string;
  price: number;
  accentColor: string;
  secondaryColor: string;
  perk: string;
  description: string;
  movementStyle: 'hop' | 'float' | 'fly';
}

export const PETS_CATALOG: PetDef[] = [
  {
    id: 'xolo_pup',
    name: 'Cempa Xolo',
    species: 'Spirit Puppy',
    price: 45,
    accentColor: '#F59E0B',
    secondaryColor: '#3B1F14',
    perk: 'Loyal Plaza Guide',
    description: 'A playful Xoloitzcuintli puppy with glowing marigold paw prints who trots happily at Don Cempa’s side.',
    movementStyle: 'hop',
  },
  {
    id: 'calavera_kitty',
    name: 'Catrina Whiskers',
    species: 'Calavera Kitty',
    price: 90,
    accentColor: '#F43F5E',
    secondaryColor: '#1E1B4B',
    perk: 'Fiesta Charm',
    description: 'A sleek midnight cat painted with traditional sugar-skull swirls and a golden marigold collar bell.',
    movementStyle: 'hop',
  },
  {
    id: 'spirit_axolotl',
    name: 'Xochi Glow',
    species: 'Spirit Axolotl',
    price: 150,
    accentColor: '#14B8A6',
    secondaryColor: '#EC4899',
    perk: 'Sky-Bridge Swimmer',
    description: 'An enchanted teal-and-pink Xochimilco axolotl that glides effortlessly beside you across high parabolas.',
    movementStyle: 'float',
  },
  {
    id: 'monarch_owl',
    name: 'Solstice Tecolote',
    species: 'Monarch Owl',
    price: 220,
    accentColor: '#FB923C',
    secondaryColor: '#7C2D12',
    perk: 'Scholar’s Lookout',
    description: 'An amber-feathered plaza owl inspired by autumn monarch migrations, hovering watchfully near your shoulder.',
    movementStyle: 'fly',
  },
  {
    id: 'alebrije_dragon',
    name: 'Quetzal Alebrije',
    species: 'Celestial Dragon',
    price: 320,
    accentColor: '#A855F7',
    secondaryColor: '#FBBF24',
    perk: 'Legendary Companion',
    description: 'A radiant violet-and-gold folk-art alebrije dragon crafted from starlight and cempasúchil petals.',
    movementStyle: 'fly',
  },
];

export interface PlayerProgressSummary {
  gameCompletionPct: number;
  readySubjectsCount: number;
  completedReadyCount: number;
  mathCheckpointsDone: number;
  mathCheckpointsTotal: number;
}

export function computePlayerProgress(params: {
  marigoldsCollected: number;
  totalMarigolds: number;
  completedNodeIds: Set<string>;
  completedRelics: Set<SubjectId>;
}): PlayerProgressSummary {
  const {
    marigoldsCollected,
    totalMarigolds,
    completedNodeIds,
    completedRelics,
  } = params;

  const readySubjects = NPC_PROFILES.filter(
    (n) => Boolean(n.dialogueScene?.lines.length) || QUEST_NODES.some((q) => q.subjectId === n.id)
  );
  const readySubjectsCount = readySubjects.length;
  const completedReadyCount = readySubjects.filter((n) => completedRelics.has(n.id)).length;

  const mathNodes = QUEST_NODES.filter((q) => q.subjectId === 'math');
  const mathCheckpointsDone = mathNodes.filter((q) => completedNodeIds.has(q.id)).length;
  const mathCheckpointsTotal = mathNodes.length;

  // Overall Game Completion %:
  // - 65% weight: Ready Subject Quests (with partial credit for Math checkpoints)
  // - 35% weight: Marigold Flowers collected
  const mathPartial =
    completedRelics.has('math') || mathCheckpointsTotal === 0
      ? completedRelics.has('math')
        ? 1
        : 0
      : mathCheckpointsDone / mathCheckpointsTotal;

  let subjectScore = 0;
  readySubjects.forEach((s) => {
    if (s.id === 'math') {
      subjectScore += mathPartial;
    } else if (completedRelics.has(s.id)) {
      subjectScore += 1;
    }
  });

  const subjectRatio = readySubjectsCount > 0 ? subjectScore / readySubjectsCount : 0;
  const marigoldRatio = totalMarigolds > 0 ? marigoldsCollected / totalMarigolds : 0;
  const gameCompletionPct = Math.min(100, Math.round(subjectRatio * 65 + marigoldRatio * 35));

  return {
    gameCompletionPct,
    readySubjectsCount,
    completedReadyCount,
    mathCheckpointsDone,
    mathCheckpointsTotal,
  };
}
