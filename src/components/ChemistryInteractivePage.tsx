import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FlaskConical,
  Maximize2,
  MessageCircle,
  Minimize2,
  Move,
  RotateCcw,
  Volume2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  CHEMISTRY_ANATOMY_EXHIBIT,
  CHEMISTRY_INTERACTIVE_HOTSPOTS,
  ChemistryHotspot,
} from '../data/projectContent';
import { audioEngine } from '../engine/audioEngine';
import { ChemistryForgeGame } from './ChemistryForgeGame';
import { ChemistryNpc3DViewer } from './ChemistryNpc3DViewer';

interface ChemistryInteractivePageProps {
  embedded?: boolean;
  isRelicEarned: boolean;
  onCompleteExhibit: () => void;
  onOpenStageCutscene?: () => void;
  onClose?: () => void;
}

interface SkillTreeNodeLayout {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  parentId: string | null;
  branchColor: string;
  hotspotId?: string;
}

const TREE_CANVAS_W = 860;
const TREE_CANVAS_H = 980;

const SKILL_TREE_NODES: SkillTreeNodeLayout[] = [
  {
    id: 'root',
    title: "My Avatar's Anatomy",
    subtitle: 'Guided Tour Start',
    x: 430,
    y: 54,
    parentId: null,
    branchColor: '#F59E0B',
  },
  // Branch 1: Skeletal System (Left column x=135)
  {
    id: 'skeleton_list',
    title: '1. Skeletal Framework',
    subtitle: '14 Named Bones',
    x: 135,
    y: 165,
    parentId: 'root',
    branchColor: '#10B981',
    hotspotId: 'skeleton_list',
  },
  {
    id: 'skull',
    title: 'Skull (#1)',
    subtitle: 'Adam · Cranium',
    x: 135,
    y: 268,
    parentId: 'skeleton_list',
    branchColor: '#10B981',
    hotspotId: 'skull',
  },
  {
    id: 'clavicle_sternum',
    title: 'Clavicle & Sternum',
    subtitle: 'Bones #2–3',
    x: 135,
    y: 368,
    parentId: 'skull',
    branchColor: '#10B981',
    hotspotId: 'clavicle_sternum',
  },
  {
    id: 'ribcage_spine',
    title: 'Rib Cage & Spine',
    subtitle: 'Bones #4–5',
    x: 135,
    y: 468,
    parentId: 'clavicle_sternum',
    branchColor: '#10B981',
    hotspotId: 'ribcage_spine',
  },
  {
    id: 'pelvis',
    title: 'Pelvis (#6)',
    subtitle: 'Hip Support',
    x: 135,
    y: 568,
    parentId: 'ribcage_spine',
    branchColor: '#10B981',
    hotspotId: 'pelvis',
  },
  {
    id: 'arm_bones',
    title: 'Humerus, Radius & Ulna',
    subtitle: 'Ali · Bones #7–9',
    x: 135,
    y: 668,
    parentId: 'pelvis',
    branchColor: '#EA580C',
    hotspotId: 'arm_bones',
  },
  {
    id: 'femur_patella',
    title: 'Femur & Patella',
    subtitle: 'Ali · Bones #10–11',
    x: 135,
    y: 768,
    parentId: 'arm_bones',
    branchColor: '#EA580C',
    hotspotId: 'femur_patella',
  },
  {
    id: 'tibia_phalanges',
    title: 'Tibia, Fibula & Toes',
    subtitle: 'Ali · Bones #12–14',
    x: 135,
    y: 868,
    parentId: 'femur_patella',
    branchColor: '#EA580C',
    hotspotId: 'tibia_phalanges',
  },

  // Branch 2: Joints (Center-left x=395)
  {
    id: 'hinge_joint',
    title: '2. Hinge Joint',
    subtitle: 'Elbow & Knee',
    x: 395,
    y: 225,
    parentId: 'root',
    branchColor: '#F59E0B',
    hotspotId: 'hinge_joint',
  },
  {
    id: 'ball_socket_joint',
    title: 'Ball-and-Socket',
    subtitle: 'Shoulder & Hip',
    x: 395,
    y: 345,
    parentId: 'hinge_joint',
    branchColor: '#F59E0B',
    hotspotId: 'ball_socket_joint',
  },
  {
    id: 'pivot_joint',
    title: 'Pivot Joint',
    subtitle: 'Neck Rotation',
    x: 395,
    y: 465,
    parentId: 'ball_socket_joint',
    branchColor: '#F59E0B',
    hotspotId: 'pivot_joint',
  },

  // Branch 3: Muscles & Movement (Center-left lower x=395)
  {
    id: 'muscles_movement',
    title: '3. Muscles & Motion',
    subtitle: 'Biceps, Quads, Core',
    x: 395,
    y: 625,
    parentId: 'pivot_joint',
    branchColor: '#E11D48',
    hotspotId: 'muscles_movement',
  },

  // Branch 4: Embalming Process (Right column x=685)
  {
    id: 'embalming_materials',
    title: '4. Embalming Materials',
    subtitle: 'Ali · Reagents & Tools',
    x: 685,
    y: 165,
    parentId: 'root',
    branchColor: '#8B5CF6',
    hotspotId: 'embalming_materials',
  },
  {
    id: 'embalm_clean',
    title: 'Step 1 · Clean',
    subtitle: 'Surface Prep',
    x: 685,
    y: 270,
    parentId: 'embalming_materials',
    branchColor: '#10B981',
    hotspotId: 'embalm_clean',
  },
  {
    id: 'embalm_inject',
    title: 'Step 2 · Inject',
    subtitle: 'Embalming Fluid',
    x: 685,
    y: 375,
    parentId: 'embalm_clean',
    branchColor: '#10B981',
    hotspotId: 'embalm_inject',
  },
  {
    id: 'embalm_preserve',
    title: 'Step 3 · Preserve',
    subtitle: 'Halt Decay',
    x: 685,
    y: 480,
    parentId: 'embalm_inject',
    branchColor: '#10B981',
    hotspotId: 'embalm_preserve',
  },
  {
    id: 'embalm_seal',
    title: 'Step 4 · Seal',
    subtitle: 'Cotton & Bandages',
    x: 685,
    y: 585,
    parentId: 'embalm_preserve',
    branchColor: '#10B981',
    hotspotId: 'embalm_seal',
  },
  {
    id: 'embalm_store',
    title: 'Step 5 · Store',
    subtitle: 'Cool & Dry Storage',
    x: 685,
    y: 690,
    parentId: 'embalm_seal',
    branchColor: '#10B981',
    hotspotId: 'embalm_store',
  },
  {
    id: 'conclusion',
    title: 'Final Conclusion',
    subtitle: 'Adam · Full Summary',
    x: 685,
    y: 805,
    parentId: 'embalm_store',
    branchColor: '#F59E0B',
    hotspotId: 'conclusion',
  },
];

export const ChemistryInteractivePage: React.FC<ChemistryInteractivePageProps> = ({
  embedded = false,
  isRelicEarned,
  onCompleteExhibit,
  onOpenStageCutscene,
  onClose,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<string>>(() => new Set());
  const [visibleChars, setVisibleChars] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);

  const [mode, setMode] = useState<'game' | 'codex'>(() => (isRelicEarned ? 'codex' : 'game'));

  // Poster display controls (so teachers can inspect unobstructed at high zoom)
  const [showPinsOnPoster, setShowPinsOnPoster] = useState(true);
  const [posterZoom, setPosterZoom] = useState(1);
  const [posterPan, setPosterPan] = useState({ x: 0, y: 0 });
  const [treeCollapsed, setTreeCollapsed] = useState(false);

  // Moveable Skill Tree pan & zoom state
  const treeViewportRef = useRef<HTMLDivElement | null>(null);
  const [treePan, setTreePan] = useState({ x: -10, y: 12 });
  const [treeZoom, setTreeZoom] = useState(0.76);
  const draggingTreeRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);
  const draggingPosterRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const selectedSpot = useMemo(
    () => CHEMISTRY_INTERACTIVE_HOTSPOTS.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  const currentIdx = selectedSpot
    ? CHEMISTRY_INTERACTIVE_HOTSPOTS.findIndex((s) => s.id === selectedSpot.id)
    : -1;

  // Next recommended guided node in sequence
  const recommendedNextSpot = useMemo(() => {
    if (selectedSpot && currentIdx >= 0 && currentIdx + 1 < CHEMISTRY_INTERACTIVE_HOTSPOTS.length) {
      return CHEMISTRY_INTERACTIVE_HOTSPOTS[currentIdx + 1];
    }
    const firstUnvisited = CHEMISTRY_INTERACTIVE_HOTSPOTS.find((s) => !visitedIds.has(s.id));
    return firstUnvisited ?? CHEMISTRY_INTERACTIVE_HOTSPOTS[0];
  }, [selectedSpot, currentIdx, visitedIds]);

  const treeZoomRef = useRef(treeZoom);
  treeZoomRef.current = treeZoom;

  const centerTreeOnNode = useCallback(
    (nodeId: string, zoomOverride?: number) => {
      const node = SKILL_TREE_NODES.find((n) => n.id === nodeId);
      const vp = treeViewportRef.current;
      if (!node || !vp) return;
      const z = zoomOverride ?? treeZoomRef.current;
      const rect = vp.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      setTreePan({
        x: rect.width * 0.5 - node.x * z,
        y: rect.height * 0.42 - node.y * z,
      });
    },
    []
  );

  // Fit initial tree view cleanly on mount
  useEffect(() => {
    const vp = treeViewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    if (rect.width > 40) {
      const fitZ = Math.max(0.55, Math.min(0.95, (rect.width - 24) / TREE_CANVAS_W));
      setTreeZoom(fitZ);
      setTreePan({
        x: (rect.width - TREE_CANVAS_W * fitZ) * 0.5,
        y: 12,
      });
    }
  }, [treeCollapsed]);

  const selectHotspot = useCallback(
    (spot: ChemistryHotspot) => {
      audioEngine.playUiClick();
      setSelectedId(spot.id);
      setReplayNonce((n) => n + 1);
      setVisitedIds((prev) => {
        if (prev.has(spot.id)) return prev;
        const next = new Set(prev);
        next.add(spot.id);
        return next;
      });
      centerTreeOnNode(spot.id);
      audioEngine.speakDialogue(spot.explanation, spot.chirpHz, spot.voicePitch, 0.96, 'en-US');
    },
    [centerTreeOnNode]
  );

  // Typewriter effect + gentle vocal chirp blips
  useEffect(() => {
    if (!selectedSpot) {
      setVisibleChars(0);
      return;
    }

    setVisibleChars(0);
    let idx = 0;
    const text = selectedSpot.explanation;
    const interval = window.setInterval(() => {
      idx += 1;
      setVisibleChars(idx);
      const ch = text[idx - 1];
      if (ch && idx % 3 === 1 && /[a-zA-Z0-9]/.test(ch)) {
        audioEngine.playTalkBlip(selectedSpot.chirpHz, false);
      }
      if (idx >= text.length) {
        window.clearInterval(interval);
      }
    }, 22);

    return () => {
      window.clearInterval(interval);
    };
  }, [selectedSpot, replayNonce]);

  useEffect(() => {
    if (mode !== 'codex') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape' && selectedSpot) {
        e.preventDefault();
        audioEngine.stopSpeech();
        setSelectedId(null);
      } else if (e.code === 'ArrowLeft' && currentIdx > 0) {
        e.preventDefault();
        selectHotspot(CHEMISTRY_INTERACTIVE_HOTSPOTS[currentIdx - 1]);
      } else if (e.code === 'ArrowRight') {
        if (currentIdx >= 0 && currentIdx < CHEMISTRY_INTERACTIVE_HOTSPOTS.length - 1) {
          e.preventDefault();
          selectHotspot(CHEMISTRY_INTERACTIVE_HOTSPOTS[currentIdx + 1]);
        } else if (!selectedSpot) {
          e.preventDefault();
          selectHotspot(recommendedNextSpot);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, selectedSpot, currentIdx, selectHotspot, recommendedNextSpot]);

  useEffect(() => {
    return () => {
      audioEngine.stopSpeech();
    };
  }, []);

  const isTyping = Boolean(selectedSpot && visibleChars < selectedSpot.explanation.length);

  // Determine active path ancestry from selected node back to root
  const activeBranchSet = useMemo(() => {
    const set = new Set<string>();
    let cur = selectedId ? SKILL_TREE_NODES.find((n) => n.id === selectedId) : undefined;
    while (cur) {
      set.add(cur.id);
      cur = cur.parentId ? SKILL_TREE_NODES.find((n) => n.id === cur!.parentId) : undefined;
    }
    return set;
  }, [selectedId]);

  const handleTreePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button[data-skill-node="true"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingTreeRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: treePan.x,
      origPanY: treePan.y,
      moved: false,
    };
  };

  const handleTreePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingTreeRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 3) drag.moved = true;
    setTreePan({
      x: drag.origPanX + dx,
      y: drag.origPanY + dy,
    });
  };

  const handleTreePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingTreeRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      draggingTreeRef.current = null;
    }
  };

  const handlePosterPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (posterZoom <= 1.02) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingPosterRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: posterPan.x,
      origPanY: posterPan.y,
    };
  };

  const handlePosterPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingPosterRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setPosterPan({
      x: drag.origPanX + (e.clientX - drag.startX),
      y: drag.origPanY + (e.clientY - drag.startY),
    });
  };

  const handlePosterPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingPosterRef.current;
    if (drag && drag.pointerId === e.pointerId) {
      draggingPosterRef.current = null;
    }
  };

  const resetTreeView = () => {
    audioEngine.playUiClick();
    const vp = treeViewportRef.current;
    if (!vp) return;
    const rect = vp.getBoundingClientRect();
    const fitZ = Math.max(0.55, Math.min(0.92, (rect.width - 24) / TREE_CANVAS_W));
    setTreeZoom(fitZ);
    setTreePan({
      x: (rect.width - TREE_CANVAS_W * fitZ) * 0.5,
      y: 12,
    });
  };

  const body = (
    <div className="flex flex-col gap-3 h-full">
      {/* Compact Header Toolbar */}
      <div className="coco-panel rounded-none flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 bg-emerald-500/20 border-2 border-[#090612] flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4 text-emerald-300" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-crest text-base sm:text-lg font-bold text-[#FAF5EE] truncate">
                {CHEMISTRY_ANATOMY_EXHIBIT.title} · Apothecary Archive
              </h3>
              {isRelicEarned ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Sealed</span>
                </span>
              ) : visitedIds.size >= 3 ? (
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playRelicUnlock();
                    onCompleteExhibit();
                  }}
                  className="coco-cta px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                >
                  Claim Seal
                </button>
              ) : null}
            </div>
            <p className="text-[11px] text-amber-100/75 truncate">
              Sacred Apothecary Codex · Keepers Adam &amp; Ali ·{' '}
              <span className="font-mono-num text-emerald-300 font-bold">
                {visitedIds.size}/{CHEMISTRY_INTERACTIVE_HOTSPOTS.length} Studied
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <div className="flex items-center border-2 border-[#090612] bg-[#120B24] p-0.5">
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                audioEngine.playUiClick();
                setSelectedId(null);
                setMode('game');
              }}
              className={`px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
                mode === 'game' ? 'bg-amber-400 text-[#150D29]' : 'text-[#FAF5EE]/80 hover:text-white'
              }`}
            >
              Alchemy Trial
            </button>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setMode('codex');
              }}
              className={`px-2.5 py-1 text-xs font-bold whitespace-nowrap cursor-pointer ${
                mode === 'codex' ? 'bg-amber-400 text-[#150D29]' : 'text-[#FAF5EE]/80 hover:text-white'
              }`}
            >
              Poster &amp; Codex
            </button>
          </div>

          {mode === 'codex' && (
            <>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  selectHotspot(recommendedNextSpot);
                }}
                className="coco-cta flex items-center gap-1.5 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>{selectedSpot ? 'Next Entry' : 'Begin Codex'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setShowPinsOnPoster((v) => !v);
                }}
                title="Toggle anatomical markers"
                className="coco-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {showPinsOnPoster ? (
                  <EyeOff className="w-3.5 h-3.5 text-amber-300" />
                ) : (
                  <Eye className="w-3.5 h-3.5 text-emerald-300" />
                )}
                <span>{showPinsOnPoster ? 'Hide Markers' : 'Show Markers'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  audioEngine.playUiClick();
                  setTreeCollapsed((v) => !v);
                }}
                title={treeCollapsed ? 'Show Codex Tree' : 'Expand Manuscript'}
                className="coco-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                {treeCollapsed ? (
                  <Minimize2 className="w-3.5 h-3.5 text-emerald-300" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-amber-300" />
                )}
                <span>{treeCollapsed ? 'Show Tree' : 'Full Scroll'}</span>
              </button>
            </>
          )}

          {onOpenStageCutscene && (
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                audioEngine.playUiClick();
                onOpenStageCutscene();
              }}
              className="coco-btn flex items-center gap-1.5 px-2.5 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-300" />
              <span className="hidden sm:inline">Plaza Stage</span>
            </button>
          )}

          {onClose && (
            <button
              type="button"
              onClick={() => {
                audioEngine.stopSpeech();
                onClose();
              }}
              title="Close"
              className="coco-btn p-1.5 rounded-none text-[#FAF5EE]/90 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {mode === 'game' ? (
        <ChemistryForgeGame
          isRelicEarned={isRelicEarned}
          onCompleteForge={onCompleteExhibit}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 flex-1 min-h-0">
        <div
          className={`${
            treeCollapsed ? 'lg:col-span-12' : 'lg:col-span-8'
          } relative rounded-none border-[3px] border-[#090612] bg-[#07050D] shadow-[4px_4px_0_#090612] overflow-hidden flex flex-col min-h-[420px] ${
            embedded ? 'h-[70vh]' : 'h-full'
          }`}
        >
          <div className="absolute top-2.5 right-2.5 z-20 flex items-center gap-1 coco-panel rounded-none px-2 py-1">
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setPosterZoom((z) => {
                  const next = Math.max(1, Number((z - 0.25).toFixed(2)));
                  if (next <= 1) setPosterPan({ x: 0, y: 0 });
                  return next;
                });
              }}
              title="Zoom Out Poster"
              className="p-1 text-[#FAF5EE]/85 hover:text-amber-300 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono-num text-[11px] font-bold text-amber-200 px-1">
              {Math.round(posterZoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => {
                audioEngine.playUiClick();
                setPosterZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))));
              }}
              title="Zoom In Poster"
              className="p-1 text-[#FAF5EE]/85 hover:text-amber-300 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            {posterZoom > 1 && (
              <button
                type="button"
                onClick={() => {
                  setPosterZoom(1);
                  setPosterPan({ x: 0, y: 0 });
                }}
                title="Reset Poster Zoom"
                className="p-1 text-[#FAF5EE]/75 hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            )}
          </div>

          <div
            onPointerDown={handlePosterPointerDown}
            onPointerMove={handlePosterPointerMove}
            onPointerUp={handlePosterPointerUp}
            onPointerCancel={handlePosterPointerUp}
            className={`w-full h-full flex items-center justify-center p-2 overflow-hidden select-none ${
              posterZoom > 1 ? 'cursor-grab active:cursor-grabbing' : ''
            }`}
          >
            <div
              className="relative inline-flex items-center justify-center max-w-full max-h-full transition-transform duration-100"
              style={{
                transform: `translate(${posterPan.x}px, ${posterPan.y}px) scale(${posterZoom})`,
                transformOrigin: 'center center',
              }}
            >
              <img
                src={CHEMISTRY_ANATOMY_EXHIBIT.posterImageUrl}
                alt="My Avatar's Anatomy — Skeleton, Joints, Muscles, and Embalming Process"
                className="block max-w-full max-h-full w-auto h-auto object-contain select-none"
                style={{ maxHeight: embedded ? '66vh' : '78vh' }}
                draggable={false}
              />

              {/* Pixel Diamond Markers */}
              {showPinsOnPoster &&
                CHEMISTRY_INTERACTIVE_HOTSPOTS.map((spot) => {
                  const isSelected = spot.id === selectedId;
                  const isVisited = visitedIds.has(spot.id);
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => selectHotspot(spot)}
                      title={`${spot.label} — ${spot.speakerName}`}
                      style={{
                        left: `${spot.xPct}%`,
                        top: `${spot.yPct}%`,
                        transform: 'translate(-50%, -50%) rotate(45deg)',
                        backgroundColor: isSelected
                          ? spot.accentColor
                          : isVisited
                          ? '#10B981'
                          : '#FBBF24',
                        borderColor: '#090612',
                      }}
                      className={`group absolute rounded-none border-2 transition-transform cursor-pointer ${
                        isSelected
                          ? 'w-4 h-4 z-20 shadow-[0_0_0_2px_#FFFDF7]'
                          : 'w-3 h-3 z-10 opacity-90 hover:opacity-100 hover:scale-125 shadow-[2px_2px_0_#090612]'
                      }`}
                    >
                      <span className="sr-only">{spot.label}</span>
                    </button>
                  );
                })}
            </div>
          </div>
        </div>

        {/* RIGHT: Anatomical Codex Tree */}
        {!treeCollapsed && (
          <div
            className={`lg:col-span-4 coco-panel rounded-none flex flex-col overflow-hidden min-h-[380px] ${
              embedded ? 'h-[70vh]' : 'h-full'
            }`}
          >
            {/* Codex Tree Header */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#120B24] border-b-2 border-[#090612] shrink-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <Move className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span className="text-xs font-bold text-[#FAF5EE] truncate">
                  Anatomical Codex
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setTreeZoom((z) => Math.max(0.45, Number((z - 0.12).toFixed(2))));
                  }}
                  title="Zoom Out"
                  className="coco-btn p-1 rounded-none cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playUiClick();
                    setTreeZoom((z) => Math.min(1.4, Number((z + 0.12).toFixed(2))));
                  }}
                  title="Zoom In"
                  className="coco-btn p-1 rounded-none cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={resetTreeView}
                  title="Reset View"
                  className="coco-btn px-2 py-0.5 rounded-none text-[10px] font-bold text-amber-200 cursor-pointer"
                >
                  Fit
                </button>
              </div>
            </div>

            {/* Draggable / Pannable Interactive Node Graph Viewport */}
            <div
              ref={treeViewportRef}
              onPointerDown={handleTreePointerDown}
              onPointerMove={handleTreePointerMove}
              onPointerUp={handleTreePointerUp}
              onPointerCancel={handleTreePointerUp}
              onWheel={(e) => {
                e.preventDefault();
                const delta = e.deltaY < 0 ? 0.08 : -0.08;
                setTreeZoom((z) => Math.max(0.45, Math.min(1.4, Number((z + delta).toFixed(2)))));
              }}
              className="relative flex-1 overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none"
              style={{
                backgroundImage:
                  'radial-gradient(circle at 1px 1px, rgba(251, 191, 36, 0.14) 1px, transparent 0)',
                backgroundSize: '22px 22px',
              }}
            >
              <div
                className="absolute top-0 left-0 origin-top-left"
                style={{
                  width: TREE_CANVAS_W,
                  height: TREE_CANVAS_H,
                  transform: `translate(${treePan.x}px, ${treePan.y}px) scale(${treeZoom})`,
                }}
              >
                {/* Glowing Branch Connector Lines */}
                <svg
                  width={TREE_CANVAS_W}
                  height={TREE_CANVAS_H}
                  className="absolute inset-0 pointer-events-none"
                >
                  {SKILL_TREE_NODES.map((node) => {
                    if (!node.parentId) return null;
                    const parent = SKILL_TREE_NODES.find((p) => p.id === node.parentId);
                    if (!parent) return null;
                    const midY = (parent.y + node.y) * 0.5;
                    const d = `M ${parent.x} ${parent.y} C ${parent.x} ${midY}, ${node.x} ${midY}, ${node.x} ${node.y}`;
                    const isActiveBranch =
                      activeBranchSet.has(node.id) && activeBranchSet.has(parent.id);
                    const isVisitedEdge =
                      (node.hotspotId ? visitedIds.has(node.hotspotId) : true) &&
                      (parent.hotspotId ? visitedIds.has(parent.hotspotId) : true);
                    const isNextGuide = recommendedNextSpot.id === node.hotspotId;

                    return (
                      <path
                        key={`${parent.id}-${node.id}`}
                        d={d}
                        fill="none"
                        stroke={
                          isActiveBranch
                            ? '#FEF08A'
                            : isNextGuide
                            ? '#34D399'
                            : isVisitedEdge
                            ? node.branchColor
                            : 'rgba(255,255,255,0.22)'
                        }
                        strokeWidth={isActiveBranch || isNextGuide ? 4 : isVisitedEdge ? 3 : 2}
                        strokeDasharray={isNextGuide && !isActiveBranch ? '8 6' : undefined}
                        opacity={isActiveBranch || isNextGuide ? 1 : isVisitedEdge ? 0.8 : 0.65}
                      />
                    );
                  })}
                </svg>

                {/* Skill Tree Interactive Nodes */}
                {SKILL_TREE_NODES.map((node) => {
                  const hotspot = node.hotspotId
                    ? CHEMISTRY_INTERACTIVE_HOTSPOTS.find((h) => h.id === node.hotspotId)
                    : undefined;
                  const isRoot = node.id === 'root';
                  const isSelected = Boolean(node.hotspotId && node.hotspotId === selectedId);
                  const isVisited = Boolean(node.hotspotId && visitedIds.has(node.hotspotId));
                  const isRecommended = Boolean(
                    node.hotspotId && recommendedNextSpot.id === node.hotspotId && !isSelected
                  );

                  return (
                    <button
                      key={node.id}
                      type="button"
                      data-skill-node="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isRoot) {
                          selectHotspot(recommendedNextSpot);
                        } else if (hotspot) {
                          selectHotspot(hotspot);
                        }
                      }}
                      style={{
                        left: node.x,
                        top: node.y,
                        transform: 'translate(-50%, -50%)',
                        borderColor: isSelected
                          ? '#FEF08A'
                          : isRecommended
                          ? '#34D399'
                          : isVisited
                          ? node.branchColor
                          : 'rgba(251, 191, 36, 0.35)',
                      }}
                      className={`absolute w-[196px] text-left px-3 py-2 rounded-none border-[3px] shadow-[4px_4px_0_#090612] transition-transform cursor-pointer ${
                        isRoot
                          ? 'bg-[#78350F] text-[#FAF5EE]'
                          : isSelected
                          ? 'bg-[#2B2144] text-[#FAF5EE] scale-105'
                          : isVisited
                          ? 'bg-[#122925] text-[#ECFDF5] hover:scale-105'
                          : isRecommended
                          ? 'bg-[#1E1538] text-[#FAF5EE] hover:scale-105'
                          : 'bg-[#150D29] text-[#FAF5EE]/90 hover:scale-105'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-xs font-bold leading-tight truncate">
                          {node.title}
                        </span>
                        {isVisited && !isSelected && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                        {isRecommended && (
                          <span className="text-[10px] font-mono-num font-black text-emerald-300 shrink-0">
                            NEXT
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] opacity-80 truncate mt-0.5">{node.subtitle}</div>
                    </button>
                  );
                })}
              </div>

              <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 pointer-events-none">
                <span className="px-2.5 py-1 bg-[#120B24] border-2 border-[#090612] text-[10px] font-mono-num font-semibold text-amber-200/85">
                  Apothecary Branch Map
                </span>
                <button
                  type="button"
                  onClick={() => selectHotspot(recommendedNextSpot)}
                  className="pointer-events-auto coco-cta flex items-center gap-1 px-2.5 py-1 rounded-none text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Next: {recommendedNextSpot.label}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>
        )}
        </div>
      )}

      {/* Appearing Pixel-RPG Dialogue Box + Live 3D Keeper */}
      {selectedSpot && (
        <div className="fixed bottom-3 inset-x-0 z-50 px-3 sm:px-6 flex justify-center pointer-events-none">
          <div className="pointer-events-auto coco-panel coco-ornate rounded-none w-full max-w-4xl relative p-3 sm:p-3.5 flex flex-col sm:flex-row items-center gap-3.5">
            <ChemistryNpc3DViewer
              activeNpc={selectedSpot.speakerId}
              isSpeaking={isTyping}
              accentColor={selectedSpot.accentColor}
            />

            <div className="flex-1 min-w-0 w-full">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <div className="flex flex-wrap items-center gap-2 min-w-0 text-xs">
                  <span
                    className="px-2.5 py-0.5 font-mono-num font-bold uppercase tracking-wider text-white border-2 border-[#090612]"
                    style={{ backgroundColor: selectedSpot.accentColor }}
                  >
                    {selectedSpot.speakerName} ({selectedSpot.speakerRole})
                  </span>
                  <span className="font-bold text-[#FAF5EE]">{selectedSpot.label}</span>
                  <span className="text-amber-200/75">· {selectedSpot.summaryTag}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setReplayNonce((n) => n + 1);
                      audioEngine.speakDialogue(
                        selectedSpot.explanation,
                        selectedSpot.chirpHz,
                        selectedSpot.voicePitch,
                        0.96,
                        'en-US'
                      );
                    }}
                    title="Replay Voice"
                    className="coco-btn p-1.5 rounded-none text-amber-200 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      audioEngine.stopSpeech();
                      setSelectedId(null);
                    }}
                    title="Close"
                    className="coco-btn p-1.5 rounded-none text-rose-300 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p
                onClick={() => setVisibleChars(selectedSpot.explanation.length)}
                className="text-sm sm:text-base font-semibold text-[#FAF5EE] leading-relaxed min-h-[3.1rem] cursor-pointer"
              >
                {selectedSpot.explanation.slice(0, visibleChars)}
                {isTyping && (
                  <span
                    className="inline-block w-2 h-4 ml-1 align-middle"
                    style={{ backgroundColor: selectedSpot.accentColor }}
                  />
                )}
              </p>

              <div className="mt-2 pt-2 border-t-2 border-[#090612] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono-num font-semibold text-amber-200/80">
                  Apothecary Codex · Entry {currentIdx + 1}/{CHEMISTRY_INTERACTIVE_HOTSPOTS.length}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentIdx <= 0}
                    onClick={() => {
                      if (currentIdx > 0) {
                        selectHotspot(CHEMISTRY_INTERACTIVE_HOTSPOTS[currentIdx - 1]);
                      }
                    }}
                    className="coco-btn flex items-center gap-1 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={currentIdx >= CHEMISTRY_INTERACTIVE_HOTSPOTS.length - 1}
                    onClick={() => {
                      if (currentIdx < CHEMISTRY_INTERACTIVE_HOTSPOTS.length - 1) {
                        selectHotspot(CHEMISTRY_INTERACTIVE_HOTSPOTS[currentIdx + 1]);
                      }
                    }}
                    className="coco-cta flex items-center gap-1 px-3 py-1.5 rounded-none text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                  >
                    <span>Next Entry</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (embedded) {
    return body;
  }

  return (
    <div className="fixed inset-0 z-30 bg-[#090612]/90 flex items-center justify-center p-0 sm:p-4">
      <div className="coco-panel coco-ornate rounded-none w-full h-[100dvh] sm:w-[97vw] sm:max-w-[1480px] sm:h-[94dvh] p-2 sm:p-4 flex flex-col overflow-y-auto sm:overflow-hidden studio-scroll">
        {body}
      </div>
    </div>
  );
};
