"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollStore } from "@/modules/experience/scroll-store";

interface HeadphoneModelProps {
  hasGlbModel?: boolean;
}

const EXPLODE_OFFSETS: Record<string, [number, number, number]> = {
  Object_4: [0, 0, -0.45],
  Object_5: [0, 0.55, 0],
  Object_6: [0, 0, 0.35],
  Object_7: [-0.55, 0, 0],
  Object_8: [0.45, 0.15, 0.25],
  Object_9: [0.25, -0.45, 0.35],
  Object_10: [0, 0.65, 0.15],
};

function smootherstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
}

interface ExplodableNode {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  offset: THREE.Vector3;
}

function tuneGlbMaterials(root: THREE.Object3D) {
  root.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    const mats = Array.isArray(child.material) ? child.material : [child.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial)) continue;
      const name = mat.name;
      if (name === "RoughPlastic") {
        mat.color.set("#38384a");
        mat.roughness = 0.4;
        mat.metalness = 0.52;
      } else if (name === "Silver") {
        mat.color.set("#9a9ab4");
        mat.roughness = 0.22;
        mat.metalness = 0.9;
      } else if (name === "Plastic") {
        mat.color.set("#282836");
        mat.roughness = 0.35;
        mat.metalness = 0.45;
      } else if (name === "Black_Leather") {
        mat.color.set("#1c1c26");
        mat.roughness = 0.75;
        mat.metalness = 0.1;
      } else if (name === "Logo" || name === "material_6") {
        mat.color.set("#d9209f");
        mat.emissive.set("#ff5fd2");
        mat.emissiveIntensity = 1.25;
        mat.roughness = 0.2;
        mat.metalness = 0.3;
      } else if (name === "material") {
        mat.color.set("#d9209f");
        mat.emissive.set("#ff5fd2");
        mat.emissiveIntensity = 0.65;
      }
      mat.needsUpdate = true;
    }
  });
}

function GlbHeadphone({
  url,
  nodesRef,
}: {
  url: string;
  nodesRef: React.MutableRefObject<ExplodableNode[]>;
}) {
  const { scene } = useGLTF(url);

  const normalized = useMemo(() => {
    const clone = scene.clone(true);
    tuneGlbMaterials(clone);

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scaleFactor = 2.05 / maxDim;
    clone.scale.setScalar(scaleFactor);
    clone.position.set(
      -center.x * scaleFactor,
      -center.y * scaleFactor,
      -center.z * scaleFactor
    );
    return clone;
  }, [scene]);

  useEffect(() => {
    const list: ExplodableNode[] = [];
    normalized.traverse((obj) => {
      const offset = EXPLODE_OFFSETS[obj.name];
      if (offset) {
        list.push({
          obj,
          basePos: obj.position.clone(),
          offset: new THREE.Vector3(offset[0], offset[1], offset[2]),
        });
      }
    });
    nodesRef.current = list;
  }, [normalized, nodesRef]);

  return <primitive object={normalized} />;
}

export function HeadphoneModel(_props: HeadphoneModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const explodableNodesRef = useRef<ExplodableNode[]>([]);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const p = scrollStore.progress;
    const isMobile = scrollStore.isMobile;
    const reduced = scrollStore.reducedMotion;

    const targetScale = isMobile ? 0.68 : 0.96;

    const heroX = isMobile ? 0 : 1.05;
    const heroY = isMobile ? -0.25 : -0.14;

    const t = state.clock.elapsedTime;
    const idleY = reduced ? 0 : Math.sin(t * 1.4) * 0.05;
    const idleRotY = reduced ? 0 : Math.sin(t * 0.7) * 0.07;
    const parallaxX = reduced ? 0 : scrollStore.pointerY * 0.12;
    const parallaxY = reduced ? 0 : scrollStore.pointerX * 0.18;

    const targetX = THREE.MathUtils.lerp(
      heroX,
      isMobile ? 0 : -0.9,
      THREE.MathUtils.clamp(p / 0.5, 0, 1)
    );
    const targetRotY = -0.45 + idleRotY + parallaxY + p * 2.4;

    root.position.x = THREE.MathUtils.damp(root.position.x, targetX, 6, delta);
    root.position.y = THREE.MathUtils.damp(root.position.y, heroY + idleY, 6, delta);
    root.rotation.x = THREE.MathUtils.damp(root.rotation.x, 0.1 + parallaxX, 6, delta);
    root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetRotY, 6, delta);

    const nextScale = THREE.MathUtils.damp(root.scale.x, targetScale, 8, delta);
    root.scale.setScalar(nextScale);
    root.visible = true;

    const explodeIn = smootherstep(0.35, 0.55, p);
    const explodeOut = 1 - smootherstep(0.65, 0.85, p);
    const explodeAmount = reduced ? 0 : explodeIn * explodeOut;

    for (const node of explodableNodesRef.current) {
      const targetPosX = node.basePos.x + node.offset.x * explodeAmount;
      const targetPosY = node.basePos.y + node.offset.y * explodeAmount;
      const targetPosZ = node.basePos.z + node.offset.z * explodeAmount;
      node.obj.position.x = THREE.MathUtils.damp(node.obj.position.x, targetPosX, 6, delta);
      node.obj.position.y = THREE.MathUtils.damp(node.obj.position.y, targetPosY, 6, delta);
      node.obj.position.z = THREE.MathUtils.damp(node.obj.position.z, targetPosZ, 6, delta);
    }
  });

  return (
    <group ref={rootRef} position={[1.05, -0.14, 0]} rotation={[0.1, -0.45, 0]}>
      <GlbHeadphone url="/models/headphone.glb" nodesRef={explodableNodesRef} />
    </group>
  );
}

useGLTF.preload("/models/headphone.glb");
