import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

interface MobileArrowPadProps {
  onMove: (x: number, z: number) => void;
  size?: 'normal' | 'compact';
  horizontalOnly?: boolean;
}

export const MobileArrowPad: React.FC<MobileArrowPadProps> = ({
  onMove,
  size = 'normal',
  horizontalOnly = false,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const onMoveRef = useRef(onMove);
  onMoveRef.current = onMove;
  const [dir, setDir] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const dirRef = useRef<{ x: number; z: number }>({ x: 0, z: 0 });

  useEffect(() => {
    const clearPad = () => {
      pointerIdRef.current = null;
      dirRef.current = { x: 0, z: 0 };
      setDir({ x: 0, z: 0 });
      onMoveRef.current(0, 0);
    };
    const onWindowPointerEnd = (e: PointerEvent) => {
      if (pointerIdRef.current !== null && e.pointerId === pointerIdRef.current) {
        clearPad();
      }
    };
    window.addEventListener('blur', clearPad);
    window.addEventListener('pointerup', onWindowPointerEnd);
    window.addEventListener('pointercancel', onWindowPointerEnd);
    return () => {
      window.removeEventListener('blur', clearPad);
      window.removeEventListener('pointerup', onWindowPointerEnd);
      window.removeEventListener('pointercancel', onWindowPointerEnd);
      pointerIdRef.current = null;
      dirRef.current = { x: 0, z: 0 };
      onMoveRef.current(0, 0);
    };
  }, []);

  const updateFromClientPos = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((clientY - rect.top) / rect.height) * 2 - 1;

    const deadzone = horizontalOnly ? 0.08 : 0.14;
    const outX = Math.abs(nx) > deadzone ? (nx > 0 ? 1 : -1) : 0;
    const outZ = horizontalOnly ? 0 : Math.abs(ny) > deadzone ? (ny > 0 ? 1 : -1) : 0;

    if (dirRef.current.x === outX && dirRef.current.z === outZ) return;
    const next = { x: outX, z: outZ };
    dirRef.current = next;
    setDir(next);
    onMoveRef.current(outX, outZ);
  };

  const handleRelease = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e && pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current) return;
    pointerIdRef.current = null;
    if (dirRef.current.x !== 0 || dirRef.current.z !== 0) {
      dirRef.current = { x: 0, z: 0 };
      setDir({ x: 0, z: 0 });
    }
    onMoveRef.current(0, 0);
  };

  // Comfortable >=44px mobile thumb cells
  const btnSize = size === 'compact' ? 'w-11 h-11 sm:w-11 sm:h-11' : 'w-11 h-11 sm:w-12 sm:h-12';
  const iconSize = size === 'compact' ? 'w-4 h-4' : 'w-5 h-5';

  const cellClass = (active: boolean) =>
    `${btnSize} rounded-none flex items-center justify-center border-2 border-[#090612] transition-colors pointer-events-none ${
      active
        ? 'bg-amber-400 text-[#090612] shadow-inner'
        : 'bg-[#1f1636]/95 text-[#FAF5EE] shadow-[2px_2px_0_#090612]'
    }`;

  if (horizontalOnly) {
    return (
      <div
        ref={padRef}
        role="group"
        aria-label="Left Right Touch Controls"
        onPointerDown={(e) => {
          e.stopPropagation();
          e.preventDefault();
          pointerIdRef.current = e.pointerId;
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Ignore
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
        onPointerLeave={(e) => {
          if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
            handleRelease(e);
          }
        }}
        onLostPointerCapture={() => handleRelease()}
        className="pointer-events-auto touch-none select-none flex items-center gap-1.5 p-1 bg-[#090612]/65 border-2 border-amber-300/45"
      >
        <div className="w-14 h-12 sm:w-16 sm:h-12 rounded-none flex items-center justify-center border-2 border-[#090612] pointer-events-none bg-[#1f1636]/95 text-[#FAF5EE] shadow-[2px_2px_0_#090612]">
          <ArrowLeft className={`w-6 h-6 ${dir.x < 0 ? 'text-amber-300 scale-110' : ''}`} />
        </div>
        <div className="w-14 h-12 sm:w-16 sm:h-12 rounded-none flex items-center justify-center border-2 border-[#090612] pointer-events-none bg-[#1f1636]/95 text-[#FAF5EE] shadow-[2px_2px_0_#090612]">
          <ArrowRight className={`w-6 h-6 ${dir.x > 0 ? 'text-amber-300 scale-110' : ''}`} />
        </div>
      </div>
    );
  }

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
      onPointerLeave={(e) => {
        if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) {
          handleRelease(e);
        }
      }}
      onLostPointerCapture={() => handleRelease()}
      className="pointer-events-auto touch-none select-none grid grid-cols-3 gap-0.5 sm:gap-1 p-1 bg-[#090612]/60 border-2 border-amber-300/45"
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
        className={`${btnSize} bg-[#120B24]/85 border-2 border-[#090612] flex items-center justify-center pointer-events-none`}
      >
        <span className="w-2.5 h-2.5 bg-amber-300/70" />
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
