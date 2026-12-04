export type SubjectId =
  | 'math'
  | 'english'
  | 'chemistry'
  | 'french'
  | 'german'
  | 'social_studies';

export type RoomId = 'outside' | 'hallway' | SubjectId;

export interface DoorPortal {
  id: string;
  label: string;
  fromRoom: RoomId;
  toRoom: RoomId;
  x: number;
  z: number;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  requiredSubjectId?: SubjectId;
  periodNumber?: number;
  accentColor: string;
}

export type SideQuestId =
  | 'candles_panteon'
  | 'pinata_mercado'
  | 'mariachi_serenata'
  | 'chest_observatorio';

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory';

export interface MathSegment {
  id: number;
  code: string;
  name: string;
  type: 'line' | 'parabola';
  equation: string;
  desmos: string;
  domainText: string;
  xMin: number;
  xMax: number;
  calculation: string;
  color: string;
  evalY: (x: number) => number;
}

export interface QuestPromptChallenge {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuestNodeDef {
  id: string;
  subjectId: SubjectId;
  label: string;
  hint: string;
  x: number;
  y: number;
  z: number;
  color: string;
  kind: 'mathGate' | 'storyPillar' | 'chemStation';
  challenge?: QuestPromptChallenge;
}

export interface DialogueCastMember {
  id: string;
  name: string;
  role: string;
  accentColor: string;
  voicePitch: number;
  chirpBaseHz: number;
}

export interface DialogueSceneChoice {
  text: string;
  translation: string;
  isCorrect: boolean;
  feedback: string;
}

export interface DialogueSceneLine {
  speakerId: string;
  speakerLabel: string;
  speakerAction?: string;
  text: string;
  translation: string;
  actIndex?: number;
  actLabel?: string;
  choices?: DialogueSceneChoice[];
}

export interface DialogueScene {
  title: string;
  subtitle?: string;
  presentationMode?: '3d_stage' | '2d_story' | 'globe_tour';
  isDraftPlaceholder?: boolean;
  fullStoryParagraphs?: string[];
  cast: DialogueCastMember[];
  lines: DialogueSceneLine[];
}

export interface NpcProfile {
  id: SubjectId;
  name: string;
  role: string;
  subjectTitle: string;
  stepTag: string;
  buildingName: string;
  accentColor: string;
  voicePitch: number;
  voiceRate: number;
  chirpBaseHz: number;
  speechLang: string;
  position: { x: number; z: number };
  facingYaw: number;
  greeting: string;
  questTitle: string;
  questInstruction: string;
  academicPromptHint: string;
  dialogueScene?: DialogueScene;
}

export type MusicStage =
  | 'title'
  | 'plaza'
  | 'hallway'
  | 'math'
  | 'english'
  | 'chemistry'
  | 'french'
  | 'german'
  | 'social_studies'
  | 'subject_cutscene'
  | 'side_quest'
  | 'boss_pre_panic'
  | 'boss'
  | 'flashback'
  | 'memory_realm'
  | 'boss_ascension'
  | 'lament'
  | 'victory';

export type BossStage =
  | 'idle'
  | 'pre_cutscene'
  | 'submerging'
  | 'intro_dialogue'
  | 'combat'
  | 'boss_grab_crush'
  | 'refused_ascension'
  | 'ignition_stomp_cutscene'
  | 'throw_climax'
  | 'finisher_cutscene'
  | 'memory_realm'
  | 'defeat';

export interface MemoryRealmState {
  memoriesKindled: number;
  totalMemories: number;
  petalsCollected: number;
  totalPetals: number;
  activeCaptionTitle: string | null;
  activeCaptionText: string | null;
  activeCaptionColor: string | null;
  nearbyActionLabel: string | null;
  readyForSummit: boolean;
}

export type RefusalSubPhase =
  | 'death_pause'
  | 'whisper'
  | 'memory_chorus'
  | 'black_pause'
  | 'black_crack'
  | 'refused_text'
  | 'restitch'
  | 'ascension';
export type ImpactFrameMode = 'none' | 'black_on_white' | 'white_on_black';
export type AscensionSubPhase = 'hand_light' | 'hand_jump';

export interface ThrowClimaxResult {
  stars: number;
  success: boolean;
  multiplierText: string;
}

export interface BossStateSnapshot {
  active: boolean;
  stage: BossStage;
  bossHp: number;
  bossMaxHp: number;
  playerHp: number;
  playerMaxHp: number;
  swordInfused: boolean;
  minionsAlive: number;
  minionsDefeated: number;
  armyTotal: number;
  bossSeatedOnThrone: boolean;
  statusHint: string | null;
  cutsceneTime: number;
  submergeProgress: number;
  comboStep: number;
  styleCombo: number;
  dashCooldownRatio: number;
  lastHitText: string | null;
  bossPhaseLabel: string;
  bossStunned: boolean;
  bossDefeatedOnce: boolean;
  playerHurtFlash: number;
  shiftLock: boolean;
  impactFrameMode: ImpactFrameMode;
  refusalSubPhase: RefusalSubPhase | null;
  ascensionPhase: AscensionSubPhase | null;
  mapDestroyed: boolean;
  onLavaHazard: boolean;
  throwClimaxResult: ThrowClimaxResult | null;
  throwAttempts: number;
  memoryRealm: MemoryRealmState | null;
}

export interface TelemetrySnapshot {
  currentRoom: RoomId;
  playerX: number;
  playerY: number;
  playerZ: number;
  playerYaw: number;
  camYaw: number;
  shiftLock: boolean;
  onMathBridge: boolean;
  mathX: number | null;
  mathY: number | null;
  activeSegment: MathSegment | null;
  nearbyNpcId: SubjectId | null;
  nearbySideQuestId: SideQuestId | null;
  nearbyQuestNode: QuestNodeDef | null;
  nearbyDoor: DoorPortal | null;
  nearMainAltar: boolean;
  autoTracing: boolean;
  tutorialPlaying: boolean;
  tutorialPhase:
    | 'plaza'
    | 'omar_math'
    | 'thank_omar'
    | 'wandering'
    | 'french_booth'
    | 'handoff'
    | null;
  tutorialProgress: number;
  tutorialMathX: number | null;
  marigoldsCollected: number;
  totalMarigolds: number;
  marigoldPositions: Array<{ x: number; z: number; collected: boolean; room: RoomId }>;
}
