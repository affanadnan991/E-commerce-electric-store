"use client";

import { Suspense, useState } from "react";
import { Environment, Lightformer, PerformanceMonitor } from "@react-three/drei";
import { Canvas } from "@react-three/fiber";
import { HeadphoneModel } from "@/components/experience/HeadphoneModel";

interface ExperienceCanvasProps {
  hasGlbModel: boolean;
}

export default function ExperienceCanvas({ hasGlbModel }: ExperienceCanvasProps) {
  const [dpr, setDpr] = useState<[number, number]>([1, 1.75]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none sticky top-0 h-[100svh] w-full overflow-hidden"
    >
      <Canvas
        dpr={dpr}
        camera={{ position: [0, 0.28, 5.6], fov: 38 }}
        gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      >
        <PerformanceMonitor
          onIncline={() => setDpr([1, 1.75])}
          onDecline={() => setDpr([1, 1.15])}
        />

        {/* Soft Key, Fill & Magenta Behind-Left Rim Lighting */}
        <ambientLight intensity={0.55} />
        <directionalLight position={[3.5, 4.5, 5]} intensity={2.4} color="#f8fafc" />
        <directionalLight position={[-3.2, 1.2, 4]} intensity={1.1} color="#e2e8f0" />
        <spotLight
          position={[-4.2, 3.4, -2.6]}
          intensity={12}
          angle={0.62}
          penumbra={0.85}
          color="#ff5fd2"
        />
        <pointLight position={[2.4, -0.8, -2]} intensity={3.5} color="#d9209f" />

        <Environment resolution={256} frames={1} environmentIntensity={0.45}>
          <Lightformer
            form="rect"
            intensity={1.8}
            color="#ffffff"
            position={[0, 4, 3]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={[6, 2, 1]}
          />
          <Lightformer
            form="ring"
            intensity={2.2}
            color="#ff5fd2"
            position={[-4, 1, -2]}
            rotation={[0, Math.PI / 2, 0]}
            scale={[3, 3, 1]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            color="#7c3aed"
            position={[4, -2, -2]}
            rotation={[0, -Math.PI / 2, 0]}
            scale={[4, 2, 1]}
          />
        </Environment>

        <Suspense fallback={null}>
          <HeadphoneModel hasGlbModel={hasGlbModel} />
        </Suspense>
      </Canvas>

      <div className="vg-vignette pointer-events-none absolute inset-0" />
      <div className="vg-grain pointer-events-none absolute inset-0" />
    </div>
  );
}
