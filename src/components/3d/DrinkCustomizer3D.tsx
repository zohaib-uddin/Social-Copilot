import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../lib/audioEngine';
import { Coffee, Droplets, Sparkles, Zap, Plus, Check } from 'lucide-react';

export type MilkType = 'oat' | 'almond' | 'whole' | 'coconut';
export type SyrupType = 'none' | 'vanilla' | 'maple' | 'caramel' | 'mocha';

interface DrinkConfig {
  shots: number;
  milk: MilkType;
  syrup: SyrupType;
  foam: 'low' | 'medium' | 'high';
  temperature: 'hot' | 'iced';
}

const MILK_COLORS: Record<MilkType, { color: number; label: string }> = {
  oat: { color: 0xede0d4, label: 'Artisanal Oat Milk' },
  almond: { color: 0xe6ccb2, label: 'Roasted Almond Milk' },
  whole: { color: 0xfff8f0, label: 'Organic Whole Milk' },
  coconut: { color: 0xf4f1de, label: 'Tropical Coconut Cream' },
};

const SYRUP_COLORS: Record<SyrupType, { color: number; label: string }> = {
  none: { color: 0x000000, label: 'Pure Espresso' },
  vanilla: { color: 0xd4a373, label: 'Madagascar Vanilla' },
  maple: { color: 0xbc6c25, label: 'Smoked Maple Wood' },
  caramel: { color: 0xdda15e, label: 'Salted Golden Caramel' },
  mocha: { color: 0x3d2012, label: 'Dark Cacao Mocha' },
};

export const DrinkCustomizer3D: React.FC = () => {
  const [config, setConfig] = useState<DrinkConfig>({
    shots: 2,
    milk: 'oat',
    syrup: 'vanilla',
    foam: 'medium',
    temperature: 'hot',
  });
  const [isPouring, setIsPouring] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const liquidMeshRef = useRef<THREE.Mesh | null>(null);
  const foamMeshRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 1.2, 4.0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    container.appendChild(renderer.domElement);

    // Lights
    const amb = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(amb);

    const spot = new THREE.SpotLight(0xd49b54, 4);
    spot.position.set(2, 5, 3);
    scene.add(spot);

    // Glass Tumbler Cup
    const cupGeo = new THREE.CylinderGeometry(0.9, 0.75, 1.8, 32, 1, true);
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.35,
      roughness: 0.05,
      transmission: 0.9,
      ior: 1.4,
    });
    const cupMesh = new THREE.Mesh(cupGeo, cupMat);
    scene.add(cupMesh);

    // Base Cup Bottom
    const bottomGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.1, 32);
    const bottomMat = new THREE.MeshStandardMaterial({ color: 0x120b09, roughness: 0.3 });
    const bottomMesh = new THREE.Mesh(bottomGeo, bottomMat);
    bottomMesh.position.y = -0.85;
    scene.add(bottomMesh);

    // Dynamic Liquid Layer
    const liquidGeo = new THREE.CylinderGeometry(0.82, 0.72, 1.2, 32);
    const liquidMat = new THREE.MeshStandardMaterial({
      color: 0x3f2a22,
      roughness: 0.2,
    });
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.position.y = -0.2;
    scene.add(liquidMesh);
    liquidMeshRef.current = liquidMesh;

    // Top Microfoam Layer
    const foamGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.2, 32);
    const foamMat = new THREE.MeshStandardMaterial({
      color: MILK_COLORS[config.milk].color,
      roughness: 0.6,
    });
    const foamMesh = new THREE.Mesh(foamGeo, foamMat);
    foamMesh.position.y = 0.45;
    scene.add(foamMesh);
    foamMeshRef.current = foamMesh;

    // Render loop
    let reqId: number;
    const animate = () => {
      reqId = requestAnimationFrame(animate);
      cupMesh.rotation.y += 0.008;
      liquidMesh.rotation.y += 0.008;
      foamMesh.rotation.y += 0.008;
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!containerRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(reqId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Update 3D Liquid Shaders & Color on Config Change
  useEffect(() => {
    if (liquidMeshRef.current && foamMeshRef.current) {
      // Calculate blend color based on shots & milk
      const milkCol = MILK_COLORS[config.milk].color;
      const mat = liquidMeshRef.current.material as THREE.MeshStandardMaterial;
      const foamMat = foamMeshRef.current.material as THREE.MeshStandardMaterial;

      // Darker if more shots, lighter if more milk
      mat.color.setHex(config.shots === 3 ? 0x221208 : config.shots === 1 ? milkCol : 0x4a2c1d);
      foamMat.color.setHex(milkCol);

      // Foam height adjustment
      const foamHeight = config.foam === 'high' ? 0.35 : config.foam === 'medium' ? 0.2 : 0.08;
      foamMeshRef.current.scale.set(1, foamHeight, 1);
    }
  }, [config]);

  const triggerPour = () => {
    setIsPouring(true);
    audioEngine.playSteamHiss();
    setTimeout(() => {
      audioEngine.playLiquidPour();
      setIsPouring(false);
    }, 600);
  };

  return (
    <div className="w-full glass-coffee-card p-6 md:p-10 rounded-3xl grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
      {/* 3D Glass Tumbler Canvas */}
      <div className="lg:col-span-5 relative h-[380px] flex items-center justify-center">
        <div ref={containerRef} className="w-full h-full" />

        {isPouring && (
          <div className="absolute top-10 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 animate-bounce">
            <Droplets className="w-6 h-6 text-[#d49b54]" />
            <span className="text-xs font-mono text-[#d49b54] bg-[#120b09] px-3 py-1 rounded-full border border-[#d49b54]/30">
              Extracting Craft Espresso...
            </span>
          </div>
        )}

        <button
          onClick={triggerPour}
          className="absolute bottom-4 bg-gradient-to-r from-[#d49b54] to-[#c85a32] text-[#080504] font-semibold text-xs font-mono uppercase tracking-widest px-6 py-2.5 rounded-full shadow-lg shadow-[#d49b54]/20 hover:scale-105 active:scale-95 transition-all flex items-center gap-2"
        >
          <Zap className="w-4 h-4 fill-current" />
          <span>Simulate 3D Pour</span>
        </button>
      </div>

      {/* Drink Customization Lab Controls */}
      <div className="lg:col-span-7 flex flex-col gap-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#d49b54] mb-1">
            <Coffee className="w-4 h-4" />
            <span>Interactive Beverage Lab</span>
          </div>
          <h3 className="font-serif text-3xl font-bold text-cream-foam">Craft Your Signature Cup</h3>
        </div>

        {/* Espresso Shots */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono text-cream-soft/70 uppercase">1. Espresso Ristretto Shots</label>
          <div className="flex gap-3">
            {[1, 2, 3].map((s) => (
              <button
                key={s}
                onClick={() => {
                  setConfig({ ...config, shots: s });
                  audioEngine.playClick(300 + s * 100);
                }}
                className={`flex-1 py-2.5 rounded-xl border text-xs font-mono font-bold transition-all ${
                  config.shots === s
                    ? 'bg-[#d49b54] text-[#080504] border-[#d49b54]'
                    : 'bg-[#120b09]/50 text-cream-soft/70 border-[#d49b54]/20 hover:border-[#d49b54]/50'
                }`}
              >
                {s === 1 ? 'Single Shot' : s === 2 ? 'Double Shot' : 'Triple Extraction'}
              </button>
            ))}
          </div>
        </div>

        {/* Milk Base */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono text-cream-soft/70 uppercase">2. Artisanal Milk Base</label>
          <div className="grid grid-cols-2 gap-2.5">
            {(Object.keys(MILK_COLORS) as MilkType[]).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setConfig({ ...config, milk: m });
                  audioEngine.playClick(500);
                }}
                className={`p-3 rounded-xl border text-left flex items-center justify-between text-xs font-mono transition-all ${
                  config.milk === m
                    ? 'bg-[#d49b54]/20 border-[#d49b54] text-cream-foam'
                    : 'bg-[#120b09]/40 border-[#d49b54]/15 text-cream-soft/60 hover:border-[#d49b54]/30'
                }`}
              >
                <span>{MILK_COLORS[m].label}</span>
                {config.milk === m && <Check className="w-3.5 h-3.5 text-[#d49b54]" />}
              </button>
            ))}
          </div>
        </div>

        {/* Syrup Infusion */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono text-cream-soft/70 uppercase">3. Natural Syrup Infusion</label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(SYRUP_COLORS) as SyrupType[]).map((syrup) => (
              <button
                key={syrup}
                onClick={() => {
                  setConfig({ ...config, syrup });
                  audioEngine.playClick(600);
                }}
                className={`py-2 px-2.5 rounded-lg border text-[11px] font-mono transition-all truncate ${
                  config.syrup === syrup
                    ? 'bg-[#d49b54]/30 border-[#d49b54] text-cream-foam'
                    : 'bg-[#120b09]/40 border-[#d49b54]/15 text-cream-soft/60'
                }`}
              >
                {SYRUP_COLORS[syrup].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
