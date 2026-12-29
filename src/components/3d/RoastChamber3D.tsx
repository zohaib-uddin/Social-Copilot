import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { audioEngine } from '../../lib/audioEngine';
import { Flame, Thermometer, Sparkles } from 'lucide-react';

export type RoastLevel = 'blonde' | 'medium' | 'dark' | 'obsidian';

interface RoastChamber3DProps {
  onRoastChange?: (level: RoastLevel) => void;
}

const ROAST_CONFIGS: Record<RoastLevel, { name: string; temp: number; color: number; label: string; notes: string }> = {
  blonde: { name: 'Blonde Artisan', temp: 205, color: 0xca985d, label: 'Light Roast', notes: 'Floral • Citrus • Honey Crisp' },
  medium: { name: 'Caramel Velvet', temp: 218, color: 0x824b22, label: 'Medium Roast', notes: 'Toasted Hazelnut • Milk Chocolate' },
  dark: { name: 'Obsidian Reserve', temp: 232, color: 0x3d2012, label: 'Dark Espresso', notes: 'Smoked Oak • Dark Cacao • Molasses' },
  obsidian: { name: 'Midnight French', temp: 245, color: 0x1a0c06, label: 'Ultra Dark', notes: 'Charred Hickory • Black Pepper • Truffle' },
};

export const RoastChamber3D: React.FC<RoastChamber3DProps> = ({ onRoastChange }) => {
  const [selectedRoast, setSelectedRoast] = useState<RoastLevel>('dark');
  const containerRef = useRef<HTMLDivElement>(null);
  const beanMaterialRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const heatLightRef = useRef<THREE.PointLight | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 0.1, 100);
    camera.position.set(0, 0, 4.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    container.appendChild(renderer.domElement);

    // Lights
    const amb = new THREE.AmbientLight(0x2d1d17, 1.5);
    scene.add(amb);

    const heatLight = new THREE.PointLight(0xff5500, 3, 5);
    heatLight.position.set(0, -0.5, 0);
    scene.add(heatLight);
    heatLightRef.current = heatLight;

    const topLight = new THREE.DirectionalLight(0xffeedd, 2);
    topLight.position.set(2, 4, 3);
    scene.add(topLight);

    // Roasting Glass Chamber
    const glassGeo = new THREE.CylinderGeometry(1.2, 1.2, 2.2, 32, 1, true);
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.25,
      roughness: 0.1,
      transmission: 0.85,
      ior: 1.5,
    });
    const glassMesh = new THREE.Mesh(glassGeo, glassMat);
    scene.add(glassMesh);

    // Metallic Metal Caps
    const capGeo = new THREE.CylinderGeometry(1.25, 1.25, 0.2, 32);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd49b54, metalness: 0.9, roughness: 0.2 });

    const topCap = new THREE.Mesh(capGeo, capMat);
    topCap.position.y = 1.15;
    scene.add(topCap);

    const bottomCap = new THREE.Mesh(capGeo, capMat);
    bottomCap.position.y = -1.15;
    scene.add(bottomCap);

    // Tumbling Bean Swarm inside Chamber
    const beanCount = 60;
    const beanGeo = new THREE.SphereGeometry(0.1, 12, 12);
    beanGeo.scale(1, 1.5, 0.7);

    const beanMat = new THREE.MeshStandardMaterial({
      color: ROAST_CONFIGS[selectedRoast].color,
      roughness: 0.4,
      metalness: 0.1,
    });
    beanMaterialRef.current = beanMat;

    const beanMesh = new THREE.InstancedMesh(beanGeo, beanMat, beanCount);
    const dummy = new THREE.Object3D();
    const beanPositions: { radius: number; angle: number; y: number; speed: number }[] = [];

    for (let i = 0; i < beanCount; i++) {
      const radius = 0.2 + Math.random() * 0.8;
      const angle = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 1.8;
      const speed = 0.02 + Math.random() * 0.03;

      beanPositions.push({ radius, angle, y, speed });
      dummy.position.set(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
      dummy.rotation.set(Math.random(), Math.random(), Math.random());
      dummy.updateMatrix();
      beanMesh.setMatrixAt(i, dummy.matrix);
    }
    beanMesh.instanceMatrix.needsUpdate = true;
    scene.add(beanMesh);

    // Ember Sparks
    const sparkCount = 25;
    const sparkGeo = new THREE.BufferGeometry();
    const sparkPositions = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      sparkPositions[i * 3] = (Math.random() - 0.5) * 1.6;
      sparkPositions[i * 3 + 1] = -1.0 + Math.random() * 2.0;
      sparkPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
    }
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xffaa00,
      size: 0.06,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    scene.add(sparks);

    // Render loop
    let reqId: number;
    const animate = () => {
      reqId = requestAnimationFrame(animate);

      // Rotate beans in drum
      for (let i = 0; i < beanCount; i++) {
        const p = beanPositions[i];
        p.angle += p.speed;
        dummy.position.set(Math.cos(p.angle) * p.radius, p.y, Math.sin(p.angle) * p.radius);
        dummy.rotation.x += 0.03;
        dummy.rotation.y += 0.02;
        dummy.updateMatrix();
        beanMesh.setMatrixAt(i, dummy.matrix);
      }
      beanMesh.instanceMatrix.needsUpdate = true;

      // Tumbling Sparks
      const sPos = sparks.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < sparkCount; i++) {
        sPos[i * 3 + 1] += 0.015;
        if (sPos[i * 3 + 1] > 1.0) sPos[i * 3 + 1] = -1.0;
      }
      sparks.geometry.attributes.position.needsUpdate = true;

      glassMesh.rotation.y += 0.005;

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

  const handleSelectRoast = (level: RoastLevel) => {
    setSelectedRoast(level);
    audioEngine.playGrindSound();
    if (onRoastChange) onRoastChange(level);

    if (beanMaterialRef.current) {
      beanMaterialRef.current.color.setHex(ROAST_CONFIGS[level].color);
    }
    if (heatLightRef.current) {
      heatLightRef.current.intensity = ROAST_CONFIGS[level].temp > 230 ? 5 : 3;
    }
  };

  const current = ROAST_CONFIGS[selectedRoast];

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-8 items-center glass-coffee-card p-6 md:p-10 rounded-3xl">
      {/* 3D Chamber Canvas */}
      <div className="relative h-[360px] md:h-[420px] w-full flex items-center justify-center">
        <div ref={containerRef} className="w-full h-full" />
        <div className="absolute top-4 right-4 flex items-center gap-2 bg-[#120b09]/80 border border-[#d49b54]/30 px-3.5 py-1.5 rounded-full text-xs font-mono text-[#d49b54]">
          <Thermometer className="w-4 h-4 text-amber-500 animate-pulse" />
          <span>{current.temp}°C Roasting Drum</span>
        </div>
      </div>

      {/* Controls & Metrics */}
      <div className="flex flex-col gap-6">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#d49b54] mb-2">
            <Flame className="w-4 h-4 text-orange-500" />
            <span>Interactive 3D Roast Drum</span>
          </div>
          <h3 className="font-serif text-3xl md:text-4xl text-cream-foam font-bold">
            {current.name}
          </h3>
          <p className="text-sm text-cream-soft/70 mt-2 font-mono">
            Flavor Notes: <span className="text-[#d49b54] font-semibold">{current.notes}</span>
          </p>
        </div>

        {/* Roast Level Buttons */}
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(ROAST_CONFIGS) as RoastLevel[]).map((level) => {
            const config = ROAST_CONFIGS[level];
            const isSelected = selectedRoast === level;
            return (
              <button
                key={level}
                onClick={() => handleSelectRoast(level)}
                className={`flex flex-col p-3.5 rounded-xl border text-left transition-all duration-300 ${
                  isSelected
                    ? 'bg-[#d49b54]/20 border-[#d49b54] text-cream-foam shadow-lg shadow-[#d49b54]/10 scale-[1.02]'
                    : 'bg-[#120b09]/40 border-[#d49b54]/15 text-cream-soft/60 hover:border-[#d49b54]/40 hover:text-cream-soft'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-mono font-bold tracking-wider">{config.label}</span>
                  {isSelected && <Sparkles className="w-3.5 h-3.5 text-[#d49b54]" />}
                </div>
                <span className="text-[11px] opacity-70 mt-1">{config.temp}°C Peak</span>
              </button>
            );
          })}
        </div>

        {/* Live Heat Gauge Bar */}
        <div className="flex flex-col gap-2 bg-[#080504]/50 p-4 rounded-xl border border-[#d49b54]/15">
          <div className="flex justify-between text-xs font-mono text-cream-soft/80">
            <span>Crack Stage Progress</span>
            <span className="text-[#d49b54] font-bold">{Math.round((current.temp - 180) / 0.8)}%</span>
          </div>
          <div className="w-full h-2.5 bg-[#1f1410] rounded-full overflow-hidden p-0.5 border border-[#d49b54]/20">
            <div
              className="h-full bg-gradient-to-r from-amber-600 via-orange-500 to-red-600 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, Math.max(10, ((current.temp - 180) / 75) * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
