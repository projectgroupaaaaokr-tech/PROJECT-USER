import { SubjectId } from '../types/game';

export interface SubjectLoreChapter {
  id: SubjectId;
  period: number;
  subjectLabel: string;
  teacherLabel: string;
  pieceName: string;
  pieceGridPos: { col: number; row: number };
  accentColor: string;
  puzzleGlyph: 'bridge' | 'candle' | 'skull_chem' | 'radio' | 'bread' | 'globe';
  chapterTitle: string;
  curseBrokenText: string;
  loreSummary: string;
  nextHookText: string;
  chorusWhisper: string;
  chorusSubjectTag: string;
  cutsceneBeats: [string, string, string];
}

export const LIVING_OFRENDA_CHAPTERS: SubjectLoreChapter[] = [
  {
    id: 'math',
    period: 1,
    subjectLabel: 'Math',
    teacherLabel: 'Omar Moatasem',
    pieceName: 'Span of Cempasúchil',
    pieceGridPos: { col: 0, row: 0 },
    accentColor: '#14B8A6',
    puzzleGlyph: 'bridge',
    chapterTitle: 'I · The Shattered Spirit Bridge',
    curseBrokenText: 'Sky-Gap Crossed · Ley-Line Restored',
    loreSummary:
      'El Rey Calavera shattered the Sky-Bridge above Gate (0, 0) so memories could no longer cross into Pueblo de los Muertos. Using three linear rafters and three parabolic marigold arches, Don Cempa linked Gate (0, 0) to Sky Altar (44, 14) and reopened the path between worlds.',
    nextHookText: 'Puzzle Piece I glows in the Living Ofrenda, linking memories across the canyon.',
    chorusWhisper: 'From (0, 0) to the Sky Altar — the bridge still holds! Get up!',
    chorusSubjectTag: 'y = 0.75x · Bridge Restored',
    cutsceneBeats: [
      'Above the obsidian abyss, three rafters and three arches ignite in marigold gold.',
      'Petals bloom from (0, 0) to (44, 14) — the bridge between living and dead stands whole again!',
      'Puzzle Piece I — Span of Cempasúchil — snaps into the Living Ofrenda!',
    ],
  },
  {
    id: 'english',
    period: 2,
    subjectLabel: 'English',
    teacherLabel: 'Remas Essam',
    pieceName: 'Flame of Remembrance',
    pieceGridPos: { col: 1, row: 0 },
    accentColor: '#F43F5E',
    puzzleGlyph: 'candle',
    chapterTitle: 'II · The Truth Behind the Candles',
    curseBrokenText: 'Fear of Death Replaced With Living Love',
    loreSummary:
      'Don Cempa arrived believing Día de los Muertos was merely costumes and scary skulls. Guided by Remas and six friends to the candlelit cemetery, he met an elderly woman tending her husband’s grave and learned the truth: remembrance is about honoring love, not fearing death.',
    nextHookText: 'Puzzle Piece II warms the Living Ofrenda with the Flame of Remembrance.',
    chorusWhisper: 'The fight isn’t over yet! Remember the love — never fear the dark!',
    chorusSubjectTag: 'Land of Memories · Love Lives On',
    cutsceneBeats: [
      'Lanterns rise across the cemetery as seven guides stand beside the glowing ofrenda.',
      'A single candle flame warms Don Cempa’s heart — fear turns into courage and memory.',
      'Puzzle Piece II — Flame of Remembrance — snaps into the Living Ofrenda!',
    ],
  },
  {
    id: 'chemistry',
    period: 3,
    subjectLabel: 'Chemistry & Anatomy',
    teacherLabel: 'Adam & Ali',
    pieceName: 'Vessel of Fourteen Bones',
    pieceGridPos: { col: 2, row: 0 },
    accentColor: '#10B981',
    puzzleGlyph: 'skull_chem',
    chapterTitle: 'III · Bones & Preservation Alchemy',
    curseBrokenText: 'Calavera Vessel Fortified Against Decay',
    loreSummary:
      'El Rey’s obsidian wind rots unguarded altars and weakens travelers. Adam and Ali taught Don Cempa how the 14 bones, 3 joints, and muscles move together—and how the 5-step preservation process (Clean, Inject, Preserve, Seal, Store) keeps every calavera vessel unbroken.',
    nextHookText: 'Puzzle Piece III fortifies the Living Ofrenda with the Vessel of Fourteen Bones.',
    chorusWhisper: 'Fourteen bones and five rites of preservation — your vessel will NOT break!',
    chorusSubjectTag: '14 Bones · Clean → Store',
    cutsceneBeats: [
      'Skull, ribs, spine, and limbs lock into golden harmony inside the apothecary glow.',
      'The five alchemical seals shield Don Cempa’s calavera form from El Rey’s decay.',
      'Puzzle Piece III — Vessel of Fourteen Bones — snaps into the Living Ofrenda!',
    ],
  },
  {
    id: 'french',
    period: 4,
    subjectLabel: 'French',
    teacherLabel: 'Karma Hany',
    pieceName: 'Voice Across the Sea',
    pieceGridPos: { col: 0, row: 1 },
    accentColor: '#8B5CF6',
    puzzleGlyph: 'radio',
    chapterTitle: 'IV · Le Reportage des Souvenirs',
    curseBrokenText: 'Tradition Spoken Beyond Borders',
    loreSummary:
      'El Rey Calavera thrives when communities are isolated and silent. Inside Café Français, Karma, Remas, and Anas broadcast the truth of November 1st and 2nd—candles, orange marigolds, and family altars—out across the sea so strangers join in honoring life.',
    nextHookText: 'Puzzle Piece IV carries the Voice Across the Sea into the Living Ofrenda.',
    chorusWhisper: 'Le Jour des Morts vit en toi — relève-toi, Don Cempa!',
    chorusSubjectTag: 'Le Jour des Morts · Nov 1 & 2',
    cutsceneBeats: [
      'Broadcast waves spiral from Café Français over twilight rooftops and starry seas.',
      'Far across the ocean, paper lanterns light up in answer to Remas, Karma, and Anas.',
      'Puzzle Piece IV — Voice Across the Sea — snaps into the Living Ofrenda!',
    ],
  },
  {
    id: 'german',
    period: 5,
    subjectLabel: 'German',
    teacherLabel: 'Alya Ahmed',
    pieceName: 'Lantern of Two Tongues',
    pieceGridPos: { col: 1, row: 1 },
    accentColor: '#06B6D4',
    puzzleGlyph: 'bread',
    chapterTitle: 'V · Pan de Muerto & Ringelblumen',
    curseBrokenText: 'Shared Bread & Global Solidarity',
    loreSummary:
      'Alya and Omar interviewed travelers Ali and Adam as they tasted sweet Pan de Muerto and followed glowing orange Ringelblumen. Even travelers from far lands saw that Día de los Muertos transforms mourning into celebration—doubling the light protecting the Pueblo.',
    nextHookText: 'Puzzle Piece V lights the Lantern of Two Tongues inside the Living Ofrenda.',
    chorusWhisper: 'Steh auf! Wir feiern das Leben — the fight isn’t over yet!',
    chorusSubjectTag: 'Ringelblumen & Pan de Muerto',
    cutsceneBeats: [
      'Warm Pan de Muerto and orange Ringelblumen illuminate travelers gathered around one table.',
      'French and German lantern streams weave together into a bright canopy above the school.',
      'Puzzle Piece V — Lantern of Two Tongues — snaps into the Living Ofrenda!',
    ],
  },
  {
    id: 'social_studies',
    period: 6,
    subjectLabel: 'Social Studies',
    teacherLabel: 'Anas',
    pieceName: 'Crown of Living Heritage',
    pieceGridPos: { col: 2, row: 1 },
    accentColor: '#3B82F6',
    puzzleGlyph: 'globe',
    chapterTitle: 'VI · The Living Bridge (1972–2021)',
    curseBrokenText: 'Full History Remembered · El Rey Exposed!',
    loreSummary:
      'At Terminal Astral, Anas revealed how Mexican and Indigenous roots blended through the 1970s Chicano art movement and 2008 UNESCO recognition into a living celebration built on respect—never just a costume party. With all six pieces united, El Rey Calavera panics and crashes through the school roof!',
    nextHookText: 'Puzzle Piece VI shines with the Crown of Living Heritage — uniting Mexico and the world.',
    chorusWhisper: 'Honor the roots from 1972 to today — get up and save our culture!',
    chorusSubjectTag: 'Living Heritage · Respect Origins',
    cutsceneBeats: [
      'Midnight Express MX-1102 rockets across the globe, linking Mexico and every plaza in light.',
      'The Crown of Living Heritage shines across the Living Ofrenda above Instituto del Pueblo!',
      'Puzzle Piece VI — Crown of Living Heritage — snaps into the Living Ofrenda!',
    ],
  },
];

export const PUEBLO_THREADS = [
  {
    id: 'pinata_mercado',
    npcName: 'Doña Valentina',
    district: 'Mercado West Plaza',
    loreNote: 'Breaking the obsidian spell over the market scatters starlight back into the plaza.',
  },
  {
    id: 'mariachi_serenata',
    npcName: 'Maestro Mateo',
    district: 'Barrio Serenata East',
    loreNote: 'Mariachi brass calls beloved spirits by name so no melody is silenced.',
  },
  {
    id: 'candles_panteon',
    npcName: 'Abuela Luz',
    district: 'Panteón de la Luz',
    loreNote: 'Ancestor tapers guard the cemetery paths taught in Remas’s chronicle.',
  },
  {
    id: 'chest_observatorio',
    npcName: 'Astrónomo Sol',
    district: 'Observatorio del Sol',
    loreNote: 'Mesoamerican star-tumblers connect modern processions to ancient Indigenous calendars.',
  },
] as const;

export function getLoreChapter(id: SubjectId): SubjectLoreChapter {
  return LIVING_OFRENDA_CHAPTERS.find((c) => c.id === id) ?? LIVING_OFRENDA_CHAPTERS[0];
}
