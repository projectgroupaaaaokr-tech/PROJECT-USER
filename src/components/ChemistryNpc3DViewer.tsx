import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  animateCharacterRig,
  CharacterRig,
  createRobloxAvatar,
  orientRigBillboardToCamera,
} from '../engine/characterRig';

interface ChemistryNpc3DViewerProps {
  activeNpc: 'chem_adam' | 'chem_ali';
  isSpeaking: boolean;
  accentColor: string;
}

export const ChemistryNpc3DViewer: React.FC<ChemistryNpc3DViewerProps> = ({
  activeNpc,
  isSpeaking,
  accentColor,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeNpcRef = useRef<'chem_adam' | 'chem_ali'>(activeNpc);
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  const spinOffsetRef = useRef<number>(0);

  activeNpcRef.current = activeNpc;
  isSpeakingRef.current = isSpeaking;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    const width = Math.max(136, container.clientWidth || 168);
    const height = Math.max(164, container.clientHeight || 196);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 1.52, 3.65);
    camera.lookAt(0, 1.15, 0);

    // Studio Día de los Muertos Lab Lighting
    const hemiLight = new THREE.HemisphereLight(0xfef3c7, 0x1e113a, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.65);
    keyLight.position.set(2.4, 4.2, 3.6);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x34d399, 1.15);
    rimLight.position.set(-2.6, 2.5, -1.8);
    scene.add(rimLight);

    // Glowing Alchemical Pedestal
    const pedestalGroup = new THREE.Group();
    const baseDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 1.08, 0.16, 28),
      new THREE.MeshStandardMaterial({
        color: 0x1e1136,
        roughness: 0.45,
        metalness: 0.3,
      })
    );
    baseDisc.position.y = -0.08;
    const rimRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.96, 0.032, 10, 36),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    rimRing.rotation.x = Math.PI / 2;
    rimRing.position.y = 0.01;
    pedestalGroup.add(baseDisc, rimRing);
    scene.add(pedestalGroup);

    // Pre-build both live 3D NPC rigs (Adam & Ali) inside a single WebGL context
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const adamRig: CharacterRig = createRobloxAvatar(
      {
        id: 'chem_adam',
        skinColor: '#DCA885',
        torsoColor: '#F8FAFC',
        accentColor: '#10B981',
        pantsColor: '#1E293B',
        shoeColor: '#064E3B',
        outfitStyle: 'lab',
      },
      maxAniso
    );
    const aliRig: CharacterRig = createRobloxAvatar(
      {
        id: 'chem_ali',
        skinColor: '#D49B78',
        torsoColor: '#9A3412',
        accentColor: '#EA580C',
        pantsColor: '#292524',
        shoeColor: '#431407',
        outfitStyle: 'lab',
      },
      maxAniso
    );

    adamRig.root.position.set(0, 0, 0);
    aliRig.root.position.set(0, 0, 0);
    scene.add(adamRig.root, aliRig.root);

    let dragging = false;
    let lastX = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      spinOffsetRef.current += dx * 0.014;
    };
    const onPointerUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container || !renderer) return;
      const nw = Math.max(136, container.clientWidth || 168);
      const nh = Math.max(164, container.clientHeight || 196);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let prevTime = performance.now();
    let elapsed = 0;

    const renderLoop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - prevTime) / 1000));
      prevTime = now;
      elapsed += dt;

      const who = activeNpcRef.current;
      const talking = isSpeakingRef.current;

      adamRig.root.visible = who === 'chem_adam';
      aliRig.root.visible = who === 'chem_ali';

      const activeRig = who === 'chem_adam' ? adamRig : aliRig;
      if (!dragging) {
        spinOffsetRef.current *= Math.max(0, 1 - dt * 1.4);
      }
      activeRig.root.rotation.y =
        -0.22 + Math.sin(elapsed * 0.85) * 0.14 + spinOffsetRef.current;

      rimRing.material.color.set(who === 'chem_adam' ? 0x10b981 : 0xf97316);
      rimLight.color.set(who === 'chem_adam' ? 0x34d399 : 0xfb923c);

      animateCharacterRig(activeRig, dt, 0, true, talking, elapsed);
      orientRigBillboardToCamera(activeRig, camera.position);
      renderer?.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };

    rafId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const disposeMat = (m: THREE.Material) => {
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            std.emissiveMap?.dispose();
            m.dispose();
          };
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(disposeMat);
          } else if (mesh.material) {
            disposeMat(mesh.material);
          }
        }
      });
      renderer?.dispose();
    };
  }, []);

  const isAdam = activeNpc === 'chem_adam';

  return (
    <div
      className="relative w-36 h-44 sm:w-44 sm:h-48 shrink-0 rounded-none border-[3px] border-[#090612] overflow-hidden select-none shadow-[4px_4px_0_#090612]"
      style={{
        boxShadow: `inset 0 0 0 2px ${accentColor}, 4px 4px 0 #090612`,
        background: isAdam
          ? 'radial-gradient(circle at 50% 35%, #065F46 0%, #0F172A 78%)'
          : 'radial-gradient(circle at 50% 35%, #9A3412 0%, #1C1917 78%)',
      }}
    >
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        title="Rotate 3D Keeper"
      />
      <div
        className="pointer-events-none absolute top-1.5 left-1.5 px-2 py-0.5 text-[10px] font-mono-num font-black uppercase tracking-wider text-white border-2 border-[#090612]"
        style={{ backgroundColor: accentColor }}
      >
        {isAdam ? 'Adam' : 'Ali'}
      </div>
    </div>
  );
};
