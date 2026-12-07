"use client";

import { useEffect, useMemo, useRef } from "react";
import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { scrollStore } from "@/modules/experience/scroll-store";

/**
 * Node mapping for /public/models/headphone.glb (and fallback procedural groups):
 * - Object_4 (RoughPlastic): Outer cup & frame -> expands along -Z / outward
 * - Object_5 (Silver): Metal headband rails -> expands upward (+Y)
 * - Object_6 (Plastic): Inner driver housing -> expands slightly forward (+Z)
 * - Object_7 (Logo): Ear-cup emblem (magenta emissive) -> expands outward (-X)
 * - Object_8 (Black_Leather): Cushions & headband pad -> expands inward/forward (+X/+Z)
 * - Object_9 (material): Mic / lower port accent -> expands down-forward (-Y/+Z)
 * - Object_10 (material_6): Top indicator LED (magenta emissive) -> expands up (+Y)
 */
interface HeadphoneModelProps {
  hasGlbModel: boolean;
}

const EXPLODE_OFFSETS: Record<string, [number, number, number]> = {
  // Real GLB nodes (wireless_gaming_headset.glb -> headphone.glb)
  Object_4: [0, 0, -0.45],
  Object_5: [0, 0.55, 0],
  Object_6: [0, 0, 0.35],
  Object_7: [-0.55, 0, 0],
  Object_8: [0.45, 0.15, 0.25],
  Object_9: [0.25, -0.45, 0.35],
  Object_10: [0, 0.65, 0.15],
  // Fallback procedural group names
  headband: [0, 0.45, 0],
  cup_left: [-0.45, 0, 0],
  cup_right: [0.45, 0, 0],
  driver_left: [-0.22, 0, 0.15],
  driver_right: [0.22, 0, 0.15],
  cushion_left: [-0.1, 0, 0.35],
  cushion_right: [0.1, 0, 0.35],
  mic_boom: [-0.35, -0.3, 0.35],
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
        mat.color.set("#343444");
        mat.roughness = 0.42;
        mat.metalness = 0.52;
      } else if (name === "Silver") {
        mat.color.set("#9494ad");
        mat.roughness = 0.22;
        mat.metalness = 0.9;
      } else if (name === "Plastic") {
        mat.color.set("#262632");
        mat.roughness = 0.36;
        mat.metalness = 0.45;
      } else if (name === "Black_Leather") {
        mat.color.set("#181822");
        mat.roughness = 0.78;
        mat.metalness = 0.08;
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

    // Center & normalize scale to ~2.15 units height so framing matches Hero camera
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const scaleFactor = 2.15 / maxDim;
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

function ProceduralHeadphone({
  nodesRef,
}: {
  nodesRef: React.MutableRefObject<ExplodableNode[]>;
}) {
  const groupRef = useRef<THREE.Group>(null);

  const matteBody = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#363646",
        roughness: 0.34,
        metalness: 0.65,
      }),
    []
  );

  const brushedMetal = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#64647a",
        roughness: 0.24,
        metalness: 0.88,
      }),
    []
  );

  const memoryFoam = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1c1c26",
        roughness: 0.78,
        metalness: 0.12,
      }),
    []
  );

  const driverCone = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#4a4a5c",
        roughness: 0.32,
        metalness: 0.9,
      }),
    []
  );

  const magentaRing = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#d9209f",
        emissive: "#ff5fd2",
        emissiveIntensity: 0.95,
        roughness: 0.22,
        metalness: 0.35,
      }),
    []
  );

  useEffect(() => {
    const list: ExplodableNode[] = [];
    if (groupRef.current) {
      groupRef.current.traverse((obj) => {
        const offset = EXPLODE_OFFSETS[obj.name];
        if (offset) {
          list.push({
            obj,
            basePos: obj.position.clone(),
            offset: new THREE.Vector3(offset[0], offset[1], offset[2]),
          });
        }
      });
    }
    nodesRef.current = list;

    return () => {
      matteBody.dispose();
      brushedMetal.dispose();
      memoryFoam.dispose();
      driverCone.dispose();
      magentaRing.dispose();
    };
  }, [matteBody, brushedMetal, memoryFoam, driverCone, magentaRing, nodesRef]);

  return (
    <group ref={groupRef}>
      <group name="headband" position={[0, -0.05, 0]}>
        <mesh material={matteBody}>
          <torusGeometry args={[0.92, 0.085, 24, 64, Math.PI]} />
        </mesh>
        <mesh material={brushedMetal} position={[0, 0.93, 0]}>
          <boxGeometry args={[0.58, 0.05, 0.15]} />
        </mesh>
      </group>

      <group name="cup_left" position={[-0.92, -0.05, 0]}>
        <mesh material={matteBody} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.42, 0.46, 0.24, 40]} />
        </mesh>
        <mesh
          name="emissive_ring"
          material={magentaRing}
          position={[-0.13, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <torusGeometry args={[0.32, 0.022, 16, 48]} />
        </mesh>
      </group>

      <group name="driver_left" position={[-0.77, -0.05, 0]}>
        <mesh material={driverCone} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.26, 0.3, 0.06, 32]} />
        </mesh>
      </group>

      <group name="cushion_left" position={[-0.7, -0.05, 0]}>
        <mesh material={memoryFoam} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.35, 0.11, 20, 48]} />
        </mesh>
      </group>

      <group name="cup_right" position={[0.92, -0.05, 0]}>
        <mesh material={matteBody} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.46, 0.42, 0.24, 40]} />
        </mesh>
        <mesh
          name="emissive_ring"
          material={magentaRing}
          position={[0.13, 0, 0]}
          rotation={[0, Math.PI / 2, 0]}
        >
          <torusGeometry args={[0.32, 0.022, 16, 48]} />
        </mesh>
      </group>

      <group name="driver_right" position={[0.77, -0.05, 0]}>
        <mesh material={driverCone} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.3, 0.26, 0.06, 32]} />
        </mesh>
      </group>

      <group name="cushion_right" position={[0.7, -0.05, 0]}>
        <mesh material={memoryFoam} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.35, 0.11, 20, 48]} />
        </mesh>
      </group>

      <group name="mic_boom" position={[-0.94, -0.34, 0.26]}>
        <mesh material={brushedMetal} rotation={[0.6, 0.2, 0.45]}>
          <cylinderGeometry args={[0.022, 0.022, 0.68, 16]} />
        </mesh>
        <mesh material={memoryFoam} position={[0.2, -0.22, 0.36]}>
          <capsuleGeometry args={[0.045, 0.09, 8, 16]} />
        </mesh>
      </group>
    </group>
  );
}

export function HeadphoneModel({ hasGlbModel }: HeadphoneModelProps) {
  const rootRef = useRef<THREE.Group>(null);
  const explodableNodesRef = useRef<ExplodableNode[]>([]);

  useFrame((state, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const p = scrollStore.progress;
    const isMobile = scrollStore.isMobile;
    const reduced = scrollStore.reducedMotion;

    const exitFade = 1 - smootherstep(0.85, 1.0, p);
    const baseScale = isMobile ? 0.68 : 0.96;
    const targetScale = baseScale * exitFade;

    const heroX = isMobile ? 0 : 1.05;
    const heroY = isMobile ? -0.32 : -0.14;

    const t = state.clock.elapsedTime;
    const idleY = reduced ? 0 : Math.sin(t * 1.4) * 0.05;
    const idleRotY = reduced ? 0 : Math.sin(t * 0.7) * 0.07;
    const parallaxX = reduced ? 0 : scrollStore.pointerY * 0.12;
    const parallaxY = reduced ? 0 : scrollStore.pointerX * 0.18;

    const targetX = THREE.MathUtils.lerp(
      heroX,
      isMobile ? 0 : -0.95,
      THREE.MathUtils.clamp(p / 0.35, 0, 1)
    );
    const targetRotY = -0.4 + idleRotY + parallaxY + p * 2.0;

    root.position.x = THREE.MathUtils.damp(root.position.x, targetX, 6, delta);
    root.position.y = THREE.MathUtils.damp(root.position.y, heroY + idleY, 6, delta);
    root.rotation.x = THREE.MathUtils.damp(root.rotation.x, 0.12 + parallaxX, 6, delta);
    root.rotation.y = THREE.MathUtils.damp(root.rotation.y, targetRotY, 6, delta);

    const nextScale = THREE.MathUtils.damp(root.scale.x, targetScale, 8, delta);
    root.scale.setScalar(Math.max(0, nextScale));
    root.visible = nextScale > 0.01;

    // Exploded view factor: ramps up 0.42 -> 0.56, holds/reassembles 0.56 -> 0.72
    const explodeIn = smootherstep(0.42, 0.56, p);
    const explodeOut = 1 - smootherstep(0.62, 0.74, p);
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
    <group ref={rootRef} position={[1.05, -0.14, 0]} rotation={[0.12, -0.4, 0]}>
      {hasGlbModel ? (
        <GlbHeadphone url="/models/headphone.glb" nodesRef={explodableNodesRef} />
      ) : (
        <ProceduralHeadphone nodesRef={explodableNodesRef} />
      )}
    </group>
  );
}
