import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface CoffeeScene3DProps {
  scrollProgress?: number;
}

export const CoffeeScene3D: React.FC<CoffeeScene3DProps> = ({ scrollProgress = 0 }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseRef = useRef({ x: 0, y: 0, targetX: 0, targetY: 0 });

  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;

    // Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 2.2, 5.5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;

    container.appendChild(renderer.domElement);

    // ----------------------------------------------------
    // LIGHTING SYSTEM
    // ----------------------------------------------------
    const ambientLight = new THREE.AmbientLight(0x2d1d17, 1.8);
    scene.add(ambientLight);

    const warmSpotlight = new THREE.SpotLight(0xf3a640, 6);
    warmSpotlight.position.set(3, 7, 4);
    warmSpotlight.angle = Math.PI / 4;
    warmSpotlight.penumbra = 0.6;
    warmSpotlight.castShadow = true;
    scene.add(warmSpotlight);

    const rimLight = new THREE.SpotLight(0xd49b54, 3);
    rimLight.position.set(-4, 3, -3);
    rimLight.angle = Math.PI / 3;
    scene.add(rimLight);

    const cupGlowLight = new THREE.PointLight(0xe28743, 2, 6);
    cupGlowLight.position.set(0, 0.8, 0);
    scene.add(cupGlowLight);

    // ----------------------------------------------------
    // COFFEE CUP GROUP
    // ----------------------------------------------------
    const cupGroup = new THREE.Group();
    scene.add(cupGroup);

    // Outer Ceramic Body
    const cupGeo = new THREE.CylinderGeometry(1.1, 0.75, 1.6, 64);
    const cupMat = new THREE.MeshPhysicalMaterial({
      color: 0x120b09,
      roughness: 0.25,
      metalness: 0.1,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      reflectivity: 0.9,
    });
    const cupMesh = new THREE.Mesh(cupGeo, cupMat);
    cupMesh.castShadow = true;
    cupMesh.receiveShadow = true;
    cupGroup.add(cupMesh);

    // Inner Liquid Surface
    const liquidGeo = new THREE.CylinderGeometry(1.05, 1.05, 0.05, 64);
    
    // Create Latte Art Procedural Canvas Texture
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      // Dark Espresso Base
      const grad = ctx.createRadialGradient(256, 256, 10, 256, 256, 250);
      grad.addColorStop(0, '#5c3a21');
      grad.addColorStop(0.5, '#3b2212');
      grad.addColorStop(1, '#211208');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 512);

      // Cream Foam Heart / Rosetta Swirls
      ctx.strokeStyle = '#f4eae1';
      ctx.lineWidth = 14;
      ctx.shadowColor = '#d49b54';
      ctx.shadowBlur = 12;

      ctx.beginPath();
      ctx.arc(256, 256, 120, 0, Math.PI * 2);
      ctx.stroke();

      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(256, 256, 70, 0, Math.PI * 2);
      ctx.stroke();

      // Delicate rosette leaf strokes
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        const x = 256 + Math.cos(angle) * 90;
        const y = 256 + Math.sin(angle) * 90;
        ctx.beginPath();
        ctx.arc(x, y, 16, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 234, 225, 0.85)';
        ctx.fill();
      }
    }

    const liquidTexture = new THREE.CanvasTexture(canvas);
    const liquidMat = new THREE.MeshStandardMaterial({
      map: liquidTexture,
      roughness: 0.15,
      metalness: 0.05,
    });
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    liquidMesh.position.y = 0.72;
    cupGroup.add(liquidMesh);

    // Cup Handle
    const handleGeo = new THREE.TorusGeometry(0.5, 0.11, 16, 32, Math.PI * 1.2);
    const handleMesh = new THREE.Mesh(handleGeo, cupMat);
    handleMesh.position.set(1.15, 0.1, 0);
    handleMesh.rotation.z = -Math.PI / 6;
    cupGroup.add(handleMesh);

    // Saucer Plate
    const saucerGeo = new THREE.CylinderGeometry(1.75, 1.1, 0.18, 64);
    const saucerMat = new THREE.MeshStandardMaterial({
      color: 0x1f1410,
      roughness: 0.3,
      metalness: 0.2,
    });
    const saucerMesh = new THREE.Mesh(saucerGeo, saucerMat);
    saucerMesh.position.y = -0.88;
    saucerMesh.receiveShadow = true;
    cupGroup.add(saucerMesh);

    // Golden Rim Accent
    const rimRingGeo = new THREE.TorusGeometry(1.11, 0.02, 16, 64);
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd49b54,
      roughness: 0.1,
      metalness: 0.9,
    });
    const rimRingMesh = new THREE.Mesh(rimRingGeo, goldMat);
    rimRingMesh.position.y = 0.79;
    rimRingMesh.rotation.x = Math.PI / 2;
    cupGroup.add(rimRingMesh);

    // ----------------------------------------------------
    // FLOATING COFFEE BEANS PARTICLE SYSTEM
    // ----------------------------------------------------
    const beanCount = 70;
    const beanGeo = new THREE.SphereGeometry(0.12, 16, 16);
    beanGeo.scale(1, 1.5, 0.6); // Oval bean shape

    const beanMat = new THREE.MeshStandardMaterial({
      color: 0x3f2a22,
      roughness: 0.5,
      metalness: 0.1,
    });

    const beanInstanced = new THREE.InstancedMesh(beanGeo, beanMat, beanCount);
    const dummy = new THREE.Object3D();
    const beanData: {
      x: number;
      y: number;
      z: number;
      rotX: number;
      rotY: number;
      rotZ: number;
      speed: number;
      radius: number;
      angle: number;
    }[] = [];

    for (let i = 0; i < beanCount; i++) {
      const radius = 2.0 + Math.random() * 3.5;
      const angle = Math.random() * Math.PI * 2;
      const y = (Math.random() - 0.5) * 4;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius;

      beanData.push({
        x,
        y,
        z,
        rotX: Math.random() * Math.PI,
        rotY: Math.random() * Math.PI,
        rotZ: Math.random() * Math.PI,
        speed: 0.002 + Math.random() * 0.004,
        radius,
        angle,
      });

      dummy.position.set(x, y, z);
      dummy.rotation.set(beanData[i].rotX, beanData[i].rotY, beanData[i].rotZ);
      dummy.updateMatrix();
      beanInstanced.setMatrixAt(i, dummy.matrix);
    }
    beanInstanced.instanceMatrix.needsUpdate = true;
    scene.add(beanInstanced);

    // ----------------------------------------------------
    // 3D STEAM PARTICLES
    // ----------------------------------------------------
    const steamCount = 40;
    const steamGeo = new THREE.BufferGeometry();
    const steamPositions = new Float32Array(steamCount * 3);
    const steamSpeeds = new Float32Array(steamCount);

    for (let i = 0; i < steamCount; i++) {
      steamPositions[i * 3] = (Math.random() - 0.5) * 1.2;
      steamPositions[i * 3 + 1] = 0.8 + Math.random() * 2.0;
      steamPositions[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
      steamSpeeds[i] = 0.006 + Math.random() * 0.008;
    }

    steamGeo.setAttribute('position', new THREE.BufferAttribute(steamPositions, 3));

    // Create Soft Steam Particle Texture
    const steamCanvas = document.createElement('canvas');
    steamCanvas.width = 64;
    steamCanvas.height = 64;
    const sCtx = steamCanvas.getContext('2d');
    if (sCtx) {
      const g = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(244, 234, 225, 0.4)');
      g.addColorStop(0.5, 'rgba(212, 155, 84, 0.15)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 64, 64);
    }

    const steamTexture = new THREE.CanvasTexture(steamCanvas);
    const steamMat = new THREE.PointsMaterial({
      size: 0.45,
      map: steamTexture,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      opacity: 0.6,
    });

    const steamParticles = new THREE.Points(steamGeo, steamMat);
    scene.add(steamParticles);

    // ----------------------------------------------------
    // MOUSE PARALLAX & RESIZE HANDLERS
    // ----------------------------------------------------
    const handleMouseMove = (e: MouseEvent) => {
      mouseRef.current.targetX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseRef.current.targetY = (e.clientY / window.innerHeight - 0.5) * 2;
    };

    const handleResize = () => {
      if (!containerRef.current) return;
      const width = containerRef.current.clientWidth;
      const height = containerRef.current.clientHeight;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    // ----------------------------------------------------
    // RENDER LOOP
    // ----------------------------------------------------
    let animationFrameId: number;

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);

      // Smooth Mouse Parallax
      mouseRef.current.x += (mouseRef.current.targetX - mouseRef.current.x) * 0.05;
      mouseRef.current.y += (mouseRef.current.targetY - mouseRef.current.y) * 0.05;

      // Cup Rotation & Tilt
      cupGroup.rotation.y = mouseRef.current.x * 0.4 + scrollProgress * Math.PI * 1.5;
      cupGroup.rotation.x = mouseRef.current.y * 0.2;
      cupGroup.position.y = Math.sin(Date.now() * 0.0015) * 0.08;

      // Floating Beans Animation
      for (let i = 0; i < beanCount; i++) {
        const data = beanData[i];
        data.angle += data.speed;
        data.y += Math.sin(Date.now() * 0.002 + i) * 0.002;
        data.rotX += 0.01;
        data.rotY += 0.01;

        dummy.position.set(
          Math.cos(data.angle) * data.radius,
          data.y,
          Math.sin(data.angle) * data.radius
        );
        dummy.rotation.set(data.rotX, data.rotY, data.rotZ);
        dummy.updateMatrix();
        beanInstanced.setMatrixAt(i, dummy.matrix);
      }
      beanInstanced.instanceMatrix.needsUpdate = true;

      // Steam Particle Rise
      const pos = steamParticles.geometry.attributes.position.array as Float32Array;
      for (let i = 0; i < steamCount; i++) {
        pos[i * 3 + 1] += steamSpeeds[i];
        pos[i * 3] += Math.sin(Date.now() * 0.003 + i) * 0.002;

        if (pos[i * 3 + 1] > 3.2) {
          pos[i * 3 + 1] = 0.8;
          pos[i * 3] = (Math.random() - 0.5) * 1.2;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 1.2;
        }
      }
      steamParticles.geometry.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [scrollProgress]);

  return (
    <div className="relative w-full h-full min-h-[500px]">
      <div ref={containerRef} className="w-full h-full absolute inset-0 cursor-grab active:cursor-grabbing" />
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 pointer-events-none text-xs font-mono tracking-widest text-[#d49b54]/60 uppercase bg-[#120b09]/60 px-4 py-1.5 rounded-full border border-[#d49b54]/20 backdrop-blur-md">
        ✦ Interactive 3D Canvas • Drag to Orbit ✦
      </div>
    </div>
  );
};
