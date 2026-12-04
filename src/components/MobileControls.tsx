import React, { useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface MobileArrowPadProps {
  onMove: (x: number, z: number) => void;
  size?: 'normal' | 'compact';
}

export const MobileArrowPad: React.FC<MobileArrowPadProps> = ({ onMove, size = 'normal' }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [dir, setDir] = useState<{ x: number; z: number }>({ x: 0, z: 0 });

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;

    const deadzone = 0.22;
    const outX = Math.abs(nx) > deadzone ? (nx > 0 ? 1 : -1) : 0;
    const outZ = Math.abs(ny) > deadzone ? (ny > 0 ? 1 : -1) : 0;

    setDir((prev) => {
      if (prev.x === outX && prev.z === outZ) return prev;
      onMove(outX, outZ);
      return { x: outX, z: outZ };
    });
  };

  const handleRelease = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e && pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current) return;
    pointerIdRef.current = null;
    setDir({ x: 0, z: 0 });
    onMove(0, 0);
  };

  const btnSize = size === 'compact' ? 'w-7 h-7 sm:w-9 sm:h-9' : 'w-8 h-8 sm:w-10 sm:h-10';
  const iconSize = size === 'compact' ? 'w-3 h-3 sm:w-4 sm:h-4' : 'w-3.5 h-3.5 sm:w-4 sm:h-4';

  const cellClass = (active: boolean) =>
    `${btnSize} rounded-none flex items-center justify-center border-2 border-[#090612] transition-colors pointer-events-none ${
      active
        ? 'bg-amber-400 text-[#090612] shadow-inner'
        : 'bg-[#1f1636]/90 text-[#FAF5EE] shadow-[2px_2px_0_#090612]'
    }`;

  return (
    <div
      ref={padRef}
      role="group"
      aria-label="Directional Arrow Controls"
      onPointerDown={(e) => {
        e.stopPropagation();
        e.preventDefault();
        pointerIdRef.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if capture is blocked
        }
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        e.stopPropagation();
        updateFromClientPos(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        e.stopPropagation();
        handleRelease(e);
      }}
      onPointerCancel={(e) => {
        e.stopPropagation();
        handleRelease(e);
      }}
      onLostPointerCapture={() => handleRelease()}
      className="pointer-events-auto touch-none select-none grid grid-cols-3 gap-0.5 sm:gap-1 p-0.5 sm:p-1 bg-[#090612]/55 border-2 border-amber-300/40"
    >
      <div />
      <div className={cellClass(dir.z < 0)} aria-label="Move Forward">
        <ArrowUp className={iconSize} />
      </div>
      <div />

      <div className={cellClass(dir.x < 0)} aria-label="Move Left">
        <ArrowLeft className={iconSize} />
      </div>
      <div
        className={`${btnSize} bg-[#120B24]/80 border-2 border-[#090612] flex items-center justify-center pointer-events-none`}
      >
        <span className="w-2 h-2 bg-amber-300/70" />
      </div>
      <div className={cellClass(dir.x > 0)} aria-label="Move Right">
        <ArrowRight className={iconSize} />
      </div>

      <div />
      <div className={cellClass(dir.z > 0)} aria-label="Move Backward">
        <ArrowDown className={iconSize} />
      </div>
      <div />
    </div>
  );
};
