import React, { useEffect, useState } from 'react';
import { X, Copy, Check, Play, CheckCircle2, Compass, Save, MessageCircle, Sparkles, Download, Globe2 } from 'lucide-react';
import {
  CHEMISTRY_ANATOMY_EXHIBIT,
  NPC_PROFILES,
  QUEST_NODES,
  SOCIAL_STUDIES_EXHIBIT,
  SUBJECT_UNLOCK_ORDER,
} from '../data/projectContent';
import { audioEngine } from '../engine/audioEngine';
import { MATH_CONNECTION_POINTS, MATH_SEGMENTS, evalMathPathY } from '../engine/mathPath';
import { SubjectId } from '../types/game';
import { downloadWholeGameHtml } from '../utils/downloadWholeGameHtml';
import { ChemistryInteractivePage } from './ChemistryInteractivePage';
import { CalaveraCrestIcon, SubjectIcon } from './Icons';
import IMG_DON_CEMPA from '../assets/images/don_cempa_calavera_1794592179893.jpg';
import IMG_PLAZA from '../assets/images/marigold_bridge_pueblo_1794592179970.jpg';
import IMG_OFRENDA from '../assets/images/ofrenda_altar_artifacts_1794592180622.jpg';

type StudioTab = SubjectId | 'guide';

interface SubjectStudioModalProps {
  initialTab: StudioTab;
  completedNodeIds: Set<string>;
  completedRelics: Set<SubjectId>;
  onClose: () => void;
  onTrackQuest: (id: SubjectId) => void;
  onStartDialogue: (id: SubjectId) => void;
  onStartAutoTrace: () => void;
  onCompleteExhibit?: (id: SubjectId) => void;
}

const STORAGE_KEY = 'pueblo_academic_notes_v1';

export const SubjectStudioModal: React.FC<SubjectStudioModalProps> = ({
  initialTab,
  completedNodeIds,
  completedRelics,
  onClose,
  onTrackQuest,
  onStartDialogue,
  onStartAutoTrace,
  onCompleteExhibit,
}) => {
  const [tab, setTab] = useState<StudioTab>(initialTab);
  const [selectedSegId, setSelectedSegId] = useState<number>(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [savedFlag, setSavedFlag] = useState<string | null>(null);
  const [downloadingHtml, setDownloadingHtml] = useState(false);
  const [customNotes, setCustomNotes] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(customNotes));
    } catch {
      // ignore storage errors
    }
  }, [customNotes]);

  const copyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    audioEngine.playUiClick();
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const renderMathStudio = () => {
    const seg = MATH_SEGMENTS.find((s) => s.id === selectedSegId) ?? MATH_SEGMENTS[0];
    const desmosBlock = MATH_SEGMENTS.map((s) => s.desmos).join('\n');
    const mathNodes = QUEST_NODES.filter((q) => q.subjectId === 'math');
    const doneMath = mathNodes.filter((q) => completedNodeIds.has(q.id)).length;

    const px = (x: number) => 45 + (x / 44) * 615;
    const py = (y: number) => 235 - (y / 18) * 210;

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-[#FAF5EE]">
              Don Cempa’s Path — 3 Lines (Teal) + 3 Parabolas (Gold)
            </h3>
            <p className="text-xs text-[#FAF5EE]/70">
              Omar Moatasem · Gate (0, 0) → Sky Altar (44, 14) · Quest Progress: {doneMath}/{mathNodes.length} Checkpoints
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => copyText('desmos', desmosBlock)}
              className="coco-btn flex items-center gap-1.5 px-3 py-2 rounded-none text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
            >
              {copiedKey === 'desmos' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-teal-300" />}
              <span>{copiedKey === 'desmos' ? 'Copied Desmos Syntax' : 'Copy Desmos Syntax'}</span>
            </button>
            <button
              onClick={() => {
                onClose();
                onStartAutoTrace();
              }}
              className="coco-cta flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>Auto-Walk Sky-Bridge</span>
            </button>
          </div>
        </div>

        {/* Interactive SVG Graph */}
        <div className="bg-[#0B0816] border-[3px] border-[#090612] rounded-none p-4">
          <svg viewBox="0 0 700 270" className="w-full h-auto block">
            {[0, 2.5, 5, 7.5, 10, 12.5, 15, 17.5].map((gy) => (
              <g key={gy}>
                <line x1="45" y1={py(gy)} x2="660" y2={py(gy)} stroke="rgba(255,255,255,0.08)" />
                <text x="8" y={py(gy) + 4} fill="rgba(250,245,238,0.5)" fontSize="10" fontFamily="monospace">
                  {gy.toFixed(1)}
                </text>
              </g>
            ))}
            {[0, 8, 14, 20, 24, 28, 32, 36, 40, 44].map((gx) => (
              <g key={gx}>
                <line x1={px(gx)} y1="25" x2={px(gx)} y2="235" stroke="rgba(255,255,255,0.06)" />
                <text x={px(gx) - 6} y="253" fill="rgba(250,245,238,0.55)" fontSize="10" fontFamily="monospace">
                  {gx}
                </text>
              </g>
            ))}

            {MATH_SEGMENTS.map((s) => {
              const pts: string[] = [];
              const steps = 32;
              for (let i = 0; i <= steps; i++) {
                const mx = s.xMin + ((s.xMax - s.xMin) * i) / steps;
                const my = evalMathPathY(mx);
                pts.push(`${px(mx).toFixed(1)},${py(my).toFixed(1)}`);
              }
              const active = s.id === selectedSegId;
              return (
                <polyline
                  key={s.id}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={active ? 5.5 : 3.2}
                  opacity={active ? 1 : 0.72}
                  points={pts.join(' ')}
                  className="cursor-pointer"
                  onClick={() => setSelectedSegId(s.id)}
                />
              );
            })}

            {MATH_CONNECTION_POINTS.map((pt, i) => (
              <circle
                key={i}
                cx={px(pt.x)}
                cy={py(pt.y)}
                r="4.5"
                fill="#FAF5EE"
                stroke="#090711"
                strokeWidth="1.5"
              />
            ))}
          </svg>
        </div>

        {/* Equation Selector & Calculations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 space-y-1.5">
            {MATH_SEGMENTS.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedSegId(s.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-none border-2 text-left text-xs transition-colors cursor-pointer ${
                  s.id === selectedSegId
                    ? 'bg-[#251748] border-[#D99B26] text-[#FAF5EE]'
                    : 'bg-[#1D1238] border-[#090612] text-[#FAF5EE]/85 hover:border-amber-400/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-2.5 h-2.5 rotate-45 shrink-0 border border-[#090612]" style={{ backgroundColor: s.color }} />
                  <span className="font-bold">{s.code}</span>
                  <span className="text-[#FAF5EE]/75">{s.name}</span>
                </div>
                <span className="font-mono-num text-amber-300">{s.equation}</span>
              </button>
            ))}
          </div>

          <div className="lg:col-span-5 bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-3">
            <div className="text-xs uppercase tracking-wider font-bold" style={{ color: seg.color }}>
              {seg.code} · {seg.type} · Domain {seg.domainText}
            </div>
            <div className="font-mono-num text-lg font-bold text-[#FAF5EE]">{seg.equation}</div>
            <div className="text-xs text-[#FAF5EE]/85 leading-relaxed">
              <strong className="text-amber-300">Task Sheet 2 Calculation:</strong> {seg.calculation}
            </div>
            <div className="font-mono-num text-[11px] bg-[#100920] px-3 py-2 rounded-none text-emerald-300 border-2 border-[#090612]">
              Desmos: {seg.desmos}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderChemistryStudio = () => {
    const npc = NPC_PROFILES.find((n) => n.id === 'chemistry')!;
    const scene = npc.dialogueScene;
    const relicDone = completedRelics.has('chemistry');
    const noteVal = customNotes.chemistry ?? '';

    return (
      <div className="space-y-5">
        {/* Mini Interactive Pressable Chemistry & Anatomy Poster + 3D NPC (Adam / Ali) */}
        <ChemistryInteractivePage
          embedded
          isRelicEarned={relicDone}
          onCompleteExhibit={() => onCompleteExhibit?.('chemistry')}
        />

        {/* Detailed Reference Breakdown & Optional Study Notes Below */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t-2 border-[#090612]">
          <div className="lg:col-span-5 space-y-4">
            {scene && (
              <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-3.5 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                    Adam &amp; Ali Dialogue Script
                  </span>
                  <span className="font-mono-num text-[11px] text-amber-200">
                    {scene.lines.length} Lines
                  </span>
                </div>
                <div className="space-y-1.5 max-h-60 overflow-y-auto studio-scroll pr-1">
                  {scene.lines.map((line, idx) => (
                    <div
                      key={idx}
                      className="px-2.5 py-2 rounded-none bg-[#100920] border-2 border-[#090612] text-xs text-[#FAF5EE]/90"
                    >
                      <div className="font-bold text-[11px] text-amber-300">{line.speakerLabel}</div>
                      <div className="mt-0.5">{line.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: 4 Structured Anatomy & Embalming Sections */}
          <div className="lg:col-span-7 space-y-4">
            {/* Section 1: 14 Skeletal Parts */}
            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-amber-300">
                  1. Skeletal Parts (14 Bones)
                </h4>
                <span className="text-[11px] text-[#FAF5EE]/65">
                  Support &amp; Protection
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                {CHEMISTRY_ANATOMY_EXHIBIT.skeletalParts.map((part) => (
                  <div
                    key={part.num}
                    className="px-2.5 py-1.5 rounded-none bg-[#100920] border-2 border-[#090612] flex items-baseline gap-1.5"
                  >
                    <span className="font-mono-num font-bold text-amber-300 shrink-0">
                      {part.num}.
                    </span>
                    <span className="text-[#FAF5EE]">
                      <strong className="text-amber-100">{part.name}</strong> – {part.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Section 2 & 3: Types of Joints + Muscles & Movement */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
                <h4 className="text-sm font-bold text-amber-300">2. Types of Joints</h4>
                <div className="space-y-2">
                  {CHEMISTRY_ANATOMY_EXHIBIT.jointTypes.map((j) => (
                    <div
                      key={j.name}
                      className="p-2.5 rounded-none bg-[#100920] border-2 border-[#090612] text-xs"
                    >
                      <div className="font-bold" style={{ color: j.accent }}>
                        {j.name}
                      </div>
                      <div className="text-[#FAF5EE]/85 mt-0.5">{j.description}</div>
                      <div className="text-[11px] text-amber-200/75 mt-0.5">({j.examples})</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
                <h4 className="text-sm font-bold text-rose-300">3. Muscles &amp; Movement</h4>
                <div className="space-y-2">
                  {CHEMISTRY_ANATOMY_EXHIBIT.muscles.map((m) => (
                    <div
                      key={m.group}
                      className="p-2.5 rounded-none bg-[#100920] border-2 border-[#090612] text-xs"
                    >
                      <span className="font-bold text-rose-300">{m.group}:</span>{' '}
                      <span className="text-[#FAF5EE]/90">{m.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Section 4: The Embalming Process */}
            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-3">
              <h4 className="text-sm font-bold text-emerald-300">4. The Embalming Process</h4>
              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="font-bold text-amber-200 mr-1">Materials Used:</span>
                {CHEMISTRY_ANATOMY_EXHIBIT.embalmingMaterials.map((mat) => (
                  <span
                    key={mat}
                    className="px-2 py-0.5 rounded-none bg-[#100920] border-2 border-[#090612] text-emerald-100"
                  >
                    {mat}
                  </span>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                {CHEMISTRY_ANATOMY_EXHIBIT.embalmingSteps.map((st) => (
                  <div
                    key={st.step}
                    className="p-2.5 rounded-none bg-[#100920] border-2 border-[#090612] text-xs"
                  >
                    <div className="font-mono-num font-bold text-amber-300">
                      {st.step}. {st.title}
                    </div>
                    <div className="text-[11px] text-[#FAF5EE]/80 mt-1 leading-snug">
                      {st.detail}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-3 rounded-none bg-[#100920] border-2 border-[#090612] text-xs text-amber-100 italic leading-relaxed">
                {CHEMISTRY_ANATOMY_EXHIBIT.conclusion}
              </div>
            </div>

            {/* Optional Study Notes */}
            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#FAF5EE] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Anatomy &amp; Chemistry Field Codex</span>
                </span>
                <div className="flex items-center gap-2">
                  {savedFlag === 'chemistry' && (
                    <span className="text-xs text-emerald-300 font-semibold">Saved locally</span>
                  )}
                  <button
                    onClick={() => {
                      setSavedFlag('chemistry');
                      audioEngine.playUiClick();
                      setTimeout(() => setSavedFlag(null), 1600);
                    }}
                    className="coco-cta flex items-center gap-1 px-2.5 py-1 rounded-none text-[11px] font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Save className="w-3 h-3" />
                    <span>Save Notes</span>
                  </button>
                </div>
              </div>
              <textarea
                value={noteVal}
                onChange={(e) =>
                  setCustomNotes((prev) => ({ ...prev, chemistry: e.target.value }))
                }
                placeholder="Write extra notes on skeletal bones, joints, muscles, or the 5 embalming steps..."
                className="w-full h-20 bg-[#100920] border-2 border-[#090612] focus:border-amber-300 rounded-none p-2.5 text-xs text-[#FAF5EE] outline-none resize-none studio-scroll"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSubjectWorkspace = (subjectId: Exclude<SubjectId, 'math' | 'chemistry'>) => {
    const npc = NPC_PROFILES.find((n) => n.id === subjectId)!;
    const scene = npc.dialogueScene;
    const isDialogue = Boolean(scene?.lines.length);
    const nodes = QUEST_NODES.filter((q) => q.subjectId === subjectId);
    const doneCount = nodes.filter((q) => completedNodeIds.has(q.id)).length;
    const relicDone = completedRelics.has(subjectId);
    const noteVal = customNotes[subjectId] ?? '';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-[#FAF5EE]">
              {npc.buildingName} · {npc.name}
            </h3>
            <p className="text-xs text-[#FAF5EE]/70">{npc.subjectTitle}</p>
          </div>
          {isDialogue ? (
            <button
              onClick={() => {
                onClose();
                onStartDialogue(subjectId);
              }}
              className="coco-cta flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>
                {scene?.presentationMode === '2d_story'
                  ? relicDone
                    ? 'Replay Tale'
                    : 'Enter 2D Chronicle'
                  : relicDone
                  ? 'Replay Chronicle'
                  : 'Enter Sanctuary'}
              </span>
            </button>
          ) : nodes.length > 0 ? (
            <button
              onClick={() => {
                onTrackQuest(subjectId);
                onClose();
              }}
              className="coco-cta flex items-center gap-1.5 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Enter Sky-Bridge ({doneCount}/{nodes.length})</span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-none bg-[#1D1238] border-2 border-[#090612] text-xs font-medium text-amber-200/85">
              Sanctuary Archive
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Playable Quest Status / Full Script Preview */}
          <div className="lg:col-span-6 space-y-3">
            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider" style={{ color: npc.accentColor }}>
                  {isDialogue ? scene?.title : nodes.length > 0 ? 'Sky-Bridge Milestones' : 'Sanctuary Archive'}
                </span>
                <span className="font-mono-num text-xs text-amber-200">
                  {isDialogue
                    ? relicDone
                      ? 'Seal Restored'
                      : `${scene?.lines.length ?? 0} Lines`
                    : nodes.length > 0
                    ? `${doneCount}/${nodes.length}`
                    : 'Archive'}
                </span>
              </div>
              <p className="text-xs text-[#FAF5EE]/80">{npc.questInstruction}</p>

              {isDialogue && scene ? (
                <div className="space-y-2.5 pt-1">
                  {subjectId === 'german' && (
                    <div className="rounded-none overflow-hidden border-[3px] border-[#090612] bg-[#090711] shadow-[4px_4px_0_#090612]">
                      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0E1726] border-b-2 border-[#090612]">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                          Original Script Comic
                        </span>
                        <span className="text-[10px] text-[#FAF5EE]/65">
                          Alya &amp; Omar · Ali &amp; Adam
                        </span>
                      </div>
                      <img
                        src="/assets/aistudio/D_a_de_los_Muertos__Das_bunte_Interview_2ee04478.png"
                        alt="Día de los Muertos: Das bunte Interview comic script"
                        className="w-full h-auto block object-contain"
                      />
                    </div>
                  )}

                  <div className="space-y-2 max-h-72 overflow-y-auto studio-scroll pr-1">
                    {scene.lines.map((line, idx) => (
                      <div
                        key={idx}
                        className={`px-3 py-2 rounded-none border-2 text-xs ${
                          relicDone
                            ? 'bg-emerald-950/35 border-emerald-500/50 text-[#FAF5EE]'
                            : 'bg-[#100920] border-[#090612] text-[#FAF5EE]/90'
                        }`}
                      >
                        <div className="font-bold text-[11px] text-amber-300">{line.speakerLabel}</div>
                        <div className="mt-0.5">{line.text}</div>
                        <div className="text-[11px] text-[#FAF5EE]/55 italic mt-0.5">
                          {line.translation}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : nodes.length > 0 ? (
                <div className="space-y-2 pt-1">
                  {nodes.map((node) => {
                    const done = completedNodeIds.has(node.id);
                    return (
                      <div
                        key={node.id}
                        className={`flex items-center justify-between px-3 py-2 rounded-none border-2 text-xs ${
                          done
                            ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                            : 'bg-[#100920] border-[#090612] text-[#FAF5EE]/85'
                        }`}
                      >
                        <div>
                          <div className="font-semibold">{node.label}</div>
                          <div className="text-[11px] opacity-65">{node.hint}</div>
                        </div>
                        {done && <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-3.5 py-6 rounded-none bg-[#100920] border-2 border-[#090612] text-center text-xs text-[#FAF5EE]/70">
                  This sanctuary pavilion keeps field chronicles in the codex to the right.
                </div>
              )}
            </div>
          </div>

          {/* Right Panel: Comic Script View for German OR Field Codex */}
          <div className="lg:col-span-6 bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 flex flex-col justify-between space-y-3">
            {subjectId === 'german' ? (
              <>
                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-[#FAF5EE]">
                    Das bunte Interview — Comic Script Sheet
                  </h4>
                  <p className="text-xs text-[#FAF5EE]/75 leading-relaxed">
                    This comic page is the exact German interview script performed on the Deutsches Café stage by Alya, Omar, Ali, and Adam.
                  </p>
                </div>
                <div className="rounded-none overflow-hidden border-[3px] border-[#090612] bg-[#090711]">
                  <img
                    src="/assets/aistudio/D_a_de_los_Muertos__Das_bunte_Interview_2ee04478.png"
                    alt="Día de los Muertos: Das bunte Interview full comic script"
                    className="w-full h-auto block object-contain"
                  />
                </div>
                <div className="text-[11px] text-amber-200/80">
                  Cast: Alya (Journalistin) · Omar (Journalist) · Ali (Tourist) · Adam (Tourist)
                </div>
              </>
            ) : subjectId === 'english' && scene?.fullStoryParagraphs ? (
              <>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#FAF5EE]">
                      {scene.title}
                    </h4>
                    <span className="text-[11px] font-bold text-rose-300">
                      6-Act Chronicle
                    </span>
                  </div>
                  <p className="text-xs text-amber-200/85 font-semibold">
                    {scene.subtitle}
                  </p>
                </div>
                <div className="rounded-none border-[3px] border-[#090612] bg-[#120B24] p-4 max-h-80 overflow-y-auto studio-scroll space-y-3 shadow-[4px_4px_0_#090612]">
                  {scene.fullStoryParagraphs.map((para, idx) => (
                    <p key={idx} className="text-xs text-[#FAF5EE]/92 leading-relaxed font-medium">
                      {para}
                    </p>
                  ))}
                </div>
                <div className="text-[11px] text-amber-200/85">
                  Cast: Don Cempa · Remas · Alya · Karma · Omar · Anas · Adam · Ali · Elderly Woman
                </div>
              </>
            ) : (
              <>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-[#FAF5EE] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-300 ui-icon-float" />
                      <span>Field Codex &amp; Study Notes</span>
                    </h4>
                    {savedFlag === subjectId && (
                      <span className="text-xs text-emerald-300 font-semibold">Saved locally</span>
                    )}
                  </div>
                  <p className="text-xs text-[#FAF5EE]/75 leading-relaxed">{npc.academicPromptHint}</p>
                </div>

                <textarea
                  value={noteVal}
                  onChange={(e) =>
                    setCustomNotes((prev) => ({ ...prev, [subjectId]: e.target.value }))
                  }
                  placeholder={`Record your chronicle notes for ${npc.name} (${npc.buildingName})...`}
                  className="w-full h-64 bg-[#100920] border-2 border-[#090612] focus:border-amber-300 rounded-none p-3.5 text-xs sm:text-sm text-[#FAF5EE] leading-relaxed outline-none resize-none studio-scroll"
                />

                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#FAF5EE]/60">
                    Auto-saved locally in your browser
                  </span>
                  <button
                    onClick={() => {
                      setSavedFlag(subjectId);
                      audioEngine.playUiClick();
                      setTimeout(() => setSavedFlag(null), 1600);
                    }}
                    className="coco-cta flex items-center gap-1.5 px-3.5 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Notes</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  const renderSocialStudiesStudio = () => {
    const npc = NPC_PROFILES.find((n) => n.id === 'social_studies')!;
    const relicDone = completedRelics.has('social_studies');
    const noteVal = customNotes.social_studies ?? '';

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold text-[#FAF5EE]">
              {SOCIAL_STUDIES_EXHIBIT.title}
            </h3>
            <p className="text-xs text-[#FAF5EE]/75">{SOCIAL_STUDIES_EXHIBIT.subtitle}</p>
          </div>
          <button
            onClick={() => {
              onClose();
              onStartDialogue('social_studies');
            }}
            className="coco-cta flex items-center gap-2 px-4 py-2 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe2 className="w-4 h-4" />
            <span>{relicDone ? 'Replay Mexico Voyage' : 'Launch Globe & Mexico Voyage'}</span>
          </button>
        </div>

        {/* Original Brochure Posters Side-by-Side */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-none overflow-hidden border-[3px] border-[#090612] bg-[#090711]">
            <div className="px-3 py-1.5 bg-[#1B1038] text-xs font-bold text-amber-300 border-b-2 border-[#090612]">
              Poster Page 1 · Welcome, Experiences &amp; U.S. Timeline (1972–2021)
            </div>
            <img
              src={SOCIAL_STUDIES_EXHIBIT.posterPage1Url}
              alt="Travel to Mexico Día de los Muertos brochure page 1"
              className="w-full h-auto block object-contain"
            />
          </div>
          <div className="rounded-none overflow-hidden border-[3px] border-[#090612] bg-[#090711]">
            <div className="px-3 py-1.5 bg-[#1B1038] text-xs font-bold text-amber-300 border-b-2 border-[#090612]">
              Poster Page 2 · Cultural Blending, Visit Plan &amp; Checklist
            </div>
            <img
              src={SOCIAL_STUDIES_EXHIBIT.posterPage2Url}
              alt="Travel to Mexico Día de los Muertos brochure page 2"
              className="w-full h-auto block object-contain"
            />
          </div>
        </div>

        {/* Structured Sections 1-6 */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-6 space-y-4">
            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2">
              <h4 className="text-sm font-bold text-amber-300">1. Welcome to Día de los Muertos</h4>
              <p className="text-xs text-[#FAF5EE]/85 leading-relaxed">
                {SOCIAL_STUDIES_EXHIBIT.welcomeText}
              </p>
            </div>

            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-amber-300">2. What Might You Experience?</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {SOCIAL_STUDIES_EXHIBIT.experiences.map((exp) => (
                  <div
                    key={exp.num}
                    className="p-2.5 rounded-none bg-[#100920] border-2 border-[#090612] space-y-0.5"
                  >
                    <div className="text-xs font-bold" style={{ color: exp.color }}>
                      {exp.num}. {exp.title}
                    </div>
                    <div className="text-[11px] text-[#FAF5EE]/80">{exp.detail}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-sky-300">3. U.S. History Timeline: 1972–2021</h4>
              <div className="space-y-1.5 max-h-64 overflow-y-auto studio-scroll pr-1">
                {SOCIAL_STUDIES_EXHIBIT.timeline.map((item) => (
                  <div
                    key={item.year}
                    className="flex gap-2.5 px-2.5 py-2 rounded-none bg-[#100920] border-2 border-[#090612] text-xs"
                  >
                    <span className="font-mono-num font-bold text-amber-300 shrink-0 w-28">
                      {item.year}
                    </span>
                    <span className="text-[#FAF5EE]/85">{item.event}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-4">
            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-fuchsia-300">
                5. How Cultures Blend in the United States
              </h4>
              <div className="space-y-2">
                {SOCIAL_STUDIES_EXHIBIT.blendingSteps.map((st) => (
                  <div
                    key={st.step}
                    className="px-3 py-2 rounded-none bg-[#100920] border-2 border-[#090612] text-xs"
                  >
                    <div className="font-bold text-amber-300">
                      {st.step}. {st.title}
                    </div>
                    <div className="text-[11px] text-[#FAF5EE]/80 mt-0.5">{st.detail}</div>
                  </div>
                ))}
                <div className="px-3 py-2 rounded-none bg-emerald-950/40 border-2 border-[#090612] text-[11px] text-emerald-200 leading-relaxed">
                  {SOCIAL_STUDIES_EXHIBIT.blendingEffect}
                </div>
              </div>
            </div>

            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-emerald-300">6. Plan Your Festival Visit</h4>
              <p className="text-xs text-[#FAF5EE]/85 leading-relaxed">
                {SOCIAL_STUDIES_EXHIBIT.visitPlan.when}
              </p>
              <div className="space-y-1.5">
                {SOCIAL_STUDIES_EXHIBIT.visitPlan.places.map((p) => (
                  <div key={p.city} className="text-xs bg-[#100920] px-2.5 py-2 rounded-none border-2 border-[#090612]">
                    <span className="font-bold text-amber-300">{p.city}: </span>
                    <span className="text-[#FAF5EE]/80">{p.detail}</span>
                  </div>
                ))}
              </div>
              <div className="pt-1 space-y-1">
                <div className="text-xs font-bold text-amber-300">Visitor’s Checklist:</div>
                {SOCIAL_STUDIES_EXHIBIT.visitPlan.checklist.map((c) => (
                  <div key={c} className="text-[11px] text-emerald-200">
                    ✓ {c}
                  </div>
                ))}
              </div>
              <div className="pt-2 border-t-2 border-[#090612] space-y-1">
                <div className="text-[11px] font-bold text-amber-200/80">Sources &amp; Further Reading:</div>
                {SOCIAL_STUDIES_EXHIBIT.visitPlan.sources.map((src) => (
                  <div key={src} className="text-[10px] text-[#FAF5EE]/60">
                    • {src}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-[#FAF5EE]">Study Notes ({npc.name})</h4>
                {savedFlag === 'social_studies' && (
                  <span className="text-xs text-emerald-300 font-semibold">Saved locally</span>
                )}
              </div>
              <textarea
                value={noteVal}
                onChange={(e) =>
                  setCustomNotes((prev) => ({ ...prev, social_studies: e.target.value }))
                }
                placeholder="Write any extra Social Studies notes here..."
                className="w-full h-24 bg-[#100920] border-2 border-[#090612] focus:border-amber-300 rounded-none p-2.5 text-xs text-[#FAF5EE] outline-none resize-none studio-scroll"
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderOverviewGuide = () => {
    const readyCount = NPC_PROFILES.filter(
      (n) => Boolean(n.dialogueScene?.lines.length) || QUEST_NODES.some((q) => q.subjectId === n.id)
    ).length;

    return (
      <div className="space-y-5">
        <div className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <CalaveraCrestIcon animated className="w-8 h-8 text-amber-300 shrink-0" />
            <div>
              <h3 className="font-crest text-lg font-bold text-[#FAF5EE]">
                Altar Codex &amp; School Chronicles
              </h3>
              <p className="text-xs text-[#FAF5EE]/70">
                Explore all six classrooms inside Instituto del Pueblo in any order and challenge each teacher to unite the Living Ofrenda seals.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              disabled={downloadingHtml}
              onClick={async () => {
                if (downloadingHtml) return;
                audioEngine.playUiClick();
                setDownloadingHtml(true);
                try {
                  await downloadWholeGameHtml();
                } finally {
                  setDownloadingHtml(false);
                }
              }}
              className="coco-btn flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              <Download className="w-3.5 h-3.5 text-amber-300" />
              <span>{downloadingHtml ? 'Building HTML...' : 'Download Game HTML'}</span>
            </button>
            <span className="font-mono-num text-xs font-semibold text-emerald-300 bg-[#100920] px-3 py-1.5 rounded-none border-2 border-[#090612]">
              {completedRelics.size}/{readyCount} Relics
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {NPC_PROFILES.map((npc) => {
            const isDialogue = Boolean(npc.dialogueScene?.lines.length);
            const nodes = QUEST_NODES.filter((q) => q.subjectId === npc.id);
            const done = nodes.filter((q) => completedNodeIds.has(q.id)).length;
            const relicDone = completedRelics.has(npc.id);
            const isEmpty = !isDialogue && nodes.length === 0;
            const periodNum = SUBJECT_UNLOCK_ORDER.indexOf(npc.id) + 1;
            return (
              <div key={npc.id} className="bg-[#1D1238] border-[3px] border-[#090612] rounded-none p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SubjectIcon id={npc.id} className="w-4 h-4" />
                    <span className="font-semibold text-sm text-[#FAF5EE]">Period {periodNum} · {npc.name}</span>
                    <span className="text-[11px] text-[#FAF5EE]/55">· {npc.stepTag}</span>
                  </div>
                  <span className="font-mono-num text-xs text-amber-300">
                    {isDialogue
                      ? relicDone
                        ? 'Teacher Defeated'
                        : 'Active'
                      : isEmpty
                      ? 'Archive'
                      : `${done}/${nodes.length}`}
                  </span>
                </div>
                <div className="text-xs font-semibold" style={{ color: npc.accentColor }}>
                  {npc.questTitle}
                </div>
                <p className="text-xs text-[#FAF5EE]/75">{npc.questInstruction}</p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => setTab(npc.id)}
                    className="coco-btn px-3 py-1.5 rounded-none text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open Codex
                  </button>
                  {isDialogue ? (
                    <button
                      onClick={() => {
                        onClose();
                        onStartDialogue(npc.id);
                      }}
                      className="coco-cta px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Enter Classroom
                    </button>
                  ) : !isEmpty ? (
                    <button
                      onClick={() => {
                        onTrackQuest(npc.id);
                        onClose();
                      }}
                      className="coco-cta px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Enter Sky-Bridge
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {/* Game Artwork & Visuals */}
        <div className="bg-[#100920] border-[3px] border-[#090612] rounded-none p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="text-xs font-mono-num uppercase tracking-wider text-amber-300">
              Pueblo Chronicles Visual Archive
            </div>
            <span className="text-[11px] text-[#FAF5EE]/55">Don Cempa · Pueblo · Ofrenda</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <img
              src={IMG_DON_CEMPA}
              alt="Don Cempa Calavera"
              className="w-full h-32 object-cover rounded-none border-2 border-[#090612]"
            />
            <img
              src={IMG_PLAZA}
              alt="Marigold Bridge Plaza"
              className="w-full h-32 object-cover rounded-none border-2 border-[#090612]"
            />
            <img
              src={IMG_OFRENDA}
              alt="Ofrenda Altar Artifacts"
              className="w-full h-32 object-cover rounded-none border-2 border-[#090612]"
            />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-40 bg-[#0B0618]/88 flex items-center justify-center p-2 sm:p-4">
      <div
        className={`w-full ${
          tab === 'chemistry' ? 'max-w-[98vw] sm:max-w-[96vw] h-[94dvh]' : 'max-w-6xl max-h-[92dvh]'
        } coco-panel coco-ornate rounded-none flex flex-col overflow-hidden`}
      >
        <div className="flex items-center justify-between gap-2 sm:gap-3 px-2.5 py-2 sm:px-4 sm:py-3 bg-[#100920] border-b-[3px] border-[#090612] overflow-x-auto">
          <div className="flex items-center gap-1.5">
            {NPC_PROFILES.map((npc) => (
              <button
                key={npc.id}
                onClick={() => {
                  audioEngine.playUiClick();
                  setTab(npc.id);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  tab === npc.id
                    ? 'coco-cta font-bold'
                    : 'coco-btn text-[#FAF5EE]/90'
                }`}
              >
                <SubjectIcon id={npc.id} className="w-4 h-4" />
                <span>{npc.name.split(' ')[0]}</span>
              </button>
            ))}
            <button
              onClick={() => {
                audioEngine.playUiClick();
                setTab('guide');
              }}
              className={`px-3 py-1.5 rounded-none text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                tab === 'guide'
                  ? 'coco-cta font-bold'
                  : 'coco-btn text-amber-300'
              }`}
            >
              Altar Codex
            </button>
          </div>

          <button
            onClick={onClose}
            className="coco-btn p-2 rounded-none text-[#FAF5EE]/85 hover:text-white cursor-pointer shrink-0"
            title="Close Codex"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-5 overflow-y-auto studio-scroll flex-1">
          {tab === 'math' && renderMathStudio()}
          {tab === 'chemistry' && renderChemistryStudio()}
          {tab === 'social_studies' && renderSocialStudiesStudio()}
          {tab !== 'math' &&
            tab !== 'chemistry' &&
            tab !== 'social_studies' &&
            tab !== 'guide' &&
            renderSubjectWorkspace(tab)}
          {tab === 'guide' && renderOverviewGuide()}
        </div>
      </div>
    </div>
  );
};
