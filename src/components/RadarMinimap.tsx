import React, { useMemo } from 'react';
import { Crosshair, Volume2, VolumeX } from 'lucide-react';
import { NPC_PROFILES } from '../data/projectContent';
import { SIDE_QUESTS } from '../data/sideQuests';
import { DOOR_PORTALS, ROOM_WALK_RECTS } from '../engine/cityLayout';
import { BRIDGE_CENTER_Z, mathXToWorldX } from '../engine/mathPath';
import { SideQuestId, SubjectId, TelemetrySnapshot } from '../types/game';

interface RadarMinimapProps {
  telemetry: TelemetrySnapshot;
  activeQuestId: SubjectId;
  completedRelics: Set<SubjectId>;
  completedSideQuests?: Set<SideQuestId>;
  muted: boolean;
  onToggleShiftLock: () => void;
  onToggleMute: () => void;
}

const RADAR_SIZE = 112;
const RADAR_RADIUS = RADAR_SIZE / 2;
const RADAR_RANGE_WORLD = 58;

function worldToRadar(
  tx: number,
  tz: number,
  px: number,
  pz: number,
  camYaw: number
): { sx: number; sy: number; distRatio: number } {
  const dx = tx - px;
  const dz = tz - pz;
  const cosY = Math.cos(camYaw);
  const sinY = Math.sin(camYaw);
  const sx = dx * cosY - dz * sinY;
  const sy = dx * sinY + dz * cosY;
  const dist = Math.hypot(sx, sy);
  return { sx, sy, distRatio: dist / RADAR_RANGE_WORLD };
}

export const RadarMinimap: React.FC<RadarMinimapProps> = React.memo(({
  telemetry,
  activeQuestId,
  completedRelics,
  completedSideQuests,
  muted,
  onToggleShiftLock,
  onToggleMute,
}) => {
  const { currentRoom, playerX, playerZ, playerYaw, camYaw, marigoldPositions } = telemetry;

  const scale = (RADAR_RADIUS - 14) / RADAR_RANGE_WORLD;
  const maxDotRadius = RADAR_RADIUS - 10;

  const staticMapLayer = useMemo(() => {
    const roomRects = ROOM_WALK_RECTS[currentRoom] ?? [];
    return (
      <>
        {roomRects.map((rect) => (
          <rect
            key={rect.id}
            x={(rect.minX * scale).toFixed(2)}
            y={(rect.minZ * scale).toFixed(2)}
            width={((rect.maxX - rect.minX) * scale).toFixed(2)}
            height={((rect.maxZ - rect.minZ) * scale).toFixed(2)}
            rx={1.5}
            fill={
              currentRoom === 'outside' && rect.id === 'pueblo_zocalo'
                ? 'rgba(180, 118, 42, 0.38)'
                : 'rgba(109, 64, 184, 0.36)'
            }
            stroke="rgba(251, 191, 36, 0.52)"
            strokeWidth="1"
          />
        ))}

        {/* School Building Footprint on Outside Map */}
        {currentRoom === 'outside' && (
          <rect
            x={(-24 * scale).toFixed(2)}
            y={(-56 * scale).toFixed(2)}
            width={(48 * scale).toFixed(2)}
            height={(24 * scale).toFixed(2)}
            rx={1.5}
            fill="rgba(217, 155, 38, 0.25)"
            stroke="rgba(253, 224, 71, 0.72)"
            strokeWidth="1.2"
          />
        )}

        {/* Math Catwalk Span inside Math Classroom only */}
        {currentRoom === 'math' && (
          <line
            x1={(mathXToWorldX(0) * scale).toFixed(2)}
            y1={(BRIDGE_CENTER_Z * scale).toFixed(2)}
            x2={(mathXToWorldX(44) * scale).toFixed(2)}
            y2={(BRIDGE_CENTER_Z * scale).toFixed(2)}
            stroke="rgba(56, 189, 248, 0.85)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        )}
      </>
    );
  }, [currentRoom, scale]);

  const roomDoors = useMemo(
    () => DOOR_PORTALS.filter((d) => d.fromRoom === currentRoom),
    [currentRoom]
  );

  const npcInRoom = useMemo(
    () => NPC_PROFILES.filter((npc) => npc.id === currentRoom),
    [currentRoom]
  );

  const unlockedSideQuests = useMemo(
    () =>
      currentRoom === 'outside'
        ? SIDE_QUESTS.filter((sq) => completedRelics.size >= sq.unlockAfterCount)
        : [],
    [currentRoom, completedRelics.size]
  );

  const camYawDeg = (camYaw * 180) / Math.PI;
  const northX = Math.sin(camYaw);
  const northY = -Math.cos(camYaw);

  const cardinals = [
    { label: 'N', x: northX, y: northY, primary: true },
    { label: 'E', x: -northY, y: northX, primary: false },
    { label: 'S', x: -northX, y: -northY, primary: false },
    { label: 'W', x: northY, y: -northX, primary: false },
  ];

  const arrowAngRad = Math.atan2(
    Math.sin(playerYaw - camYaw),
    -Math.cos(playerYaw - camYaw)
  );

  // Active objective beacon scoped to the current room & selected subject
  const activeNpc = NPC_PROFILES.find((n) => n.id === activeQuestId) ?? NPC_PROFILES[0];

  const questBeaconTarget: { x: number; z: number; color: string } | null = useMemo(() => {
    if (!activeNpc) return null;
    if (currentRoom === activeNpc.id) {
      return { x: activeNpc.position.x, z: activeNpc.position.z, color: activeNpc.accentColor };
    }
    if (currentRoom === 'outside') {
      const schoolDoor = DOOR_PORTALS.find((d) => d.id === 'school_entrance');
      return schoolDoor ? { x: schoolDoor.x, z: schoolDoor.z, color: '#F59E0B' } : null;
    }
    if (currentRoom === 'hallway') {
      const targetDoor = DOOR_PORTALS.find(
        (d) => d.fromRoom === 'hallway' && d.toRoom === activeNpc.id
      );
      return targetDoor ? { x: targetDoor.x, z: targetDoor.z, color: targetDoor.accentColor } : null;
    }
    const roomExit = DOOR_PORTALS.find((d) => d.fromRoom === currentRoom);
    return roomExit ? { x: roomExit.x, z: roomExit.z, color: '#FBBF24' } : null;
  }, [activeNpc, currentRoom]);

  const questMarker = questBeaconTarget
    ? (() => {
        const { sx, sy } = worldToRadar(
          questBeaconTarget.x,
          questBeaconTarget.z,
          playerX,
          playerZ,
          camYaw
        );
        let rx = sx * scale;
        let ry = sy * scale;
        const r = Math.hypot(rx, ry);
        const clamped = r > maxDotRadius;
        if (clamped && r > 0.001) {
          rx = (rx / r) * maxDotRadius;
          ry = (ry / r) * maxDotRadius;
        }
        return {
          x: RADAR_RADIUS + rx,
          y: RADAR_RADIUS + ry,
          clamped,
          color: questBeaconTarget.color,
        };
      })()
    : null;

  return (
    <div className="pointer-events-auto flex items-end gap-1 sm:gap-2 select-none shrink-0">
      <div className="flex flex-col gap-1 sm:gap-1.5 mb-0.5 sm:mb-1">
        <button
          onClick={onToggleShiftLock}
          title="Camera Lock"
          className={`w-6 h-6 sm:w-8 sm:h-8 rounded-none flex items-center justify-center cursor-pointer ${
            telemetry.shiftLock ? 'coco-cta' : 'coco-btn'
          }`}
        >
          <Crosshair className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
        </button>

        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute Audio' : 'Mute Audio'}
          className={`w-6 h-6 sm:w-8 sm:h-8 rounded-none flex items-center justify-center coco-btn cursor-pointer ${
            muted ? 'text-rose-300' : 'text-[#FAF5EE]'
          }`}
        >
          {muted ? (
            <VolumeX className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          ) : (
            <Volume2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
          )}
        </button>
      </div>

      <div
        className="relative w-[74px] h-[74px] sm:w-[112px] sm:h-[112px] rounded-none overflow-hidden border-[3px] border-[#090612]"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, #28194c 0%, #160d30 68%, #0c061b 100%)',
          boxShadow:
            'inset 0 0 0 2px #d99b26, inset 0 0 0 4px #3c2f5e, 4px 4px 0 #090612',
        }}
      >
        <svg
          viewBox={`0 0 ${RADAR_SIZE} ${RADAR_SIZE}`}
          className="block w-full h-full"
        >
          <defs>
            <clipPath id="pueblo-radar-clip">
              <rect x={4} y={4} width={RADAR_SIZE - 8} height={RADAR_SIZE - 8} />
            </clipPath>
          </defs>

          <g clipPath="url(#pueblo-radar-clip)">
            <g
              transform={`translate(${RADAR_RADIUS} ${RADAR_RADIUS}) rotate(${camYawDeg.toFixed(
                1
              )}) translate(${(-playerX * scale).toFixed(2)} ${(-playerZ * scale).toFixed(2)})`}
            >
              {staticMapLayer}
            </g>
          </g>

          <rect
            x={10}
            y={10}
            width={RADAR_SIZE - 20}
            height={RADAR_SIZE - 20}
            fill="none"
            stroke="rgba(251, 191, 36, 0.14)"
            strokeWidth="0.8"
          />

          <rect
            x={4}
            y={4}
            width={RADAR_SIZE - 8}
            height={RADAR_SIZE - 8}
            fill="none"
            stroke="rgba(253, 224, 71, 0.34)"
            strokeWidth="1"
          />

          {/* Uncollected Marigolds in current room */}
          {marigoldPositions.map((m, idx) => {
            if (m.collected || m.room !== currentRoom) return null;
            const { sx, sy } = worldToRadar(m.x, m.z, playerX, playerZ, camYaw);
            const rx = sx * scale;
            const ry = sy * scale;
            if (Math.hypot(rx, ry) > maxDotRadius - 2) return null;
            return (
              <circle
                key={idx}
                cx={RADAR_RADIUS + rx}
                cy={RADAR_RADIUS + ry}
                r="1.75"
                fill="#FBBF24"
                opacity="0.88"
              />
            );
          })}

          {/* Central Zócalo Altar Crest (outside only) */}
          {currentRoom === 'outside' &&
            (() => {
              const { sx, sy } = worldToRadar(0, 0, playerX, playerZ, camYaw);
              let rx = sx * scale;
              let ry = sy * scale;
              const r = Math.hypot(rx, ry);
              if (r > maxDotRadius) {
                rx = (rx / r) * maxDotRadius;
                ry = (ry / r) * maxDotRadius;
              }
              return (
                <circle
                  cx={RADAR_RADIUS + rx}
                  cy={RADAR_RADIUS + ry}
                  r="3.2"
                  fill="rgba(245, 158, 11, 0.25)"
                  stroke="#FDE68A"
                  strokeWidth="1.2"
                />
              );
            })()}

          {/* Door Portals in Current Room */}
          {roomDoors.map((door) => {
            const { sx, sy } = worldToRadar(door.x, door.z, playerX, playerZ, camYaw);
            const rx = sx * scale;
            const ry = sy * scale;
            if (Math.hypot(rx, ry) > maxDotRadius - 1) return null;
            return (
              <rect
                key={door.id}
                x={RADAR_RADIUS + rx - 2.4}
                y={RADAR_RADIUS + ry - 2.4}
                width="4.8"
                height="4.8"
                fill={door.accentColor}
                stroke="#090612"
                strokeWidth="1"
              />
            );
          })}

          {/* Teacher Marker (Current Classroom only) */}
          {npcInRoom.map((npc) => {
            const { sx, sy } = worldToRadar(
              npc.position.x,
              npc.position.z,
              playerX,
              playerZ,
              camYaw
            );
            const rx = sx * scale;
            const ry = sy * scale;
            if (Math.hypot(rx, ry) > maxDotRadius - 1) return null;
            const done = completedRelics.has(npc.id);
            return (
              <circle
                key={npc.id}
                cx={RADAR_RADIUS + rx}
                cy={RADAR_RADIUS + ry}
                r="3.2"
                fill={done ? '#34D399' : npc.accentColor}
                stroke="#140B2A"
                strokeWidth="1"
              />
            );
          })}

          {/* Unlocked Outdoor Side Quest Shrines */}
          {unlockedSideQuests.map((sq) => {
            const { sx, sy } = worldToRadar(sq.x, sq.z, playerX, playerZ, camYaw);
            const rx = sx * scale;
            const ry = sy * scale;
            if (Math.hypot(rx, ry) > maxDotRadius - 1) return null;
            const done = Boolean(completedSideQuests?.has(sq.id));
            return (
              <rect
                key={sq.id}
                x={RADAR_RADIUS + rx - 2.6}
                y={RADAR_RADIUS + ry - 2.6}
                width="5.2"
                height="5.2"
                fill={done ? '#34D399' : '#FBBF24'}
                stroke="#090612"
                strokeWidth="1"
              />
            );
          })}

          {/* Active Objective Diamond Beacon */}
          {questMarker && (
            <g transform={`translate(${questMarker.x.toFixed(1)}, ${questMarker.y.toFixed(1)})`}>
              <polygon
                points="0,-5.4 5.4,0 0,5.4 -5.4,0"
                fill={questMarker.color}
                stroke="#FFFDF7"
                strokeWidth="1.2"
              />
            </g>
          )}

          {/* Player Arrow */}
          <g
            transform={`translate(${RADAR_RADIUS}, ${RADAR_RADIUS}) rotate(${(
              (arrowAngRad * 180) /
              Math.PI
            ).toFixed(1)})`}
          >
            <polygon
              points="0,-6.8 4.6,4.8 0,2.3 -4.6,4.8"
              fill="#FDE68A"
              stroke="#140B2A"
              strokeWidth="1.1"
            />
          </g>
        </svg>

        {cardinals.map((c) => (
          <div
            key={c.label}
            className={`pointer-events-none absolute font-mono-num font-bold leading-none ${
              c.primary
                ? 'text-[9.5px] text-amber-300'
                : 'text-[8px] text-[#FAF5EE]/50'
            }`}
            style={{
              left: `${RADAR_RADIUS + c.x * (RADAR_RADIUS - 8)}px`,
              top: `${RADAR_RADIUS + c.y * (RADAR_RADIUS - 8)}px`,
              transform: 'translate(-50%, -50%)',
            }}
          >
            {c.label}
          </div>
        ))}
      </div>
    </div>
  );
});
