'use client';

/* eslint-disable react-hooks/immutability -- The frame loop mutates simulation state (the flake
   buffer, the shared controls ref) in useFrame, as React Three Fiber intends: per-frame values never
   go through React state. */

import { Canvas, useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';

// The snow globe in 3D. Loaded lazily, after the illustrated globe has painted, and only where
// WebGL works and motion is welcome. Drag to turn it; a tap (or a shake of the phone) swirls the snow.

const CENTER_Y = 0.22;
const RADIUS = 1;
const FLAKES = 650;

export type GlobeControls = {
  /** Horizontal drag, in radians to add. */
  spin: number;
  /** Vertical drag tilt, clamped. */
  tilt: number;
  dragging: boolean;
  /** 0..1, how stirred up the snow is. Decays on its own. */
  energy: number;
  /** Wobble when shaken. */
  wobble: number;
};

const glassVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vView = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }
`;
const glassFragment = /* glsl */ `
  uniform vec3 uRim;
  varying vec3 vNormal;
  varying vec3 vView;
  void main() {
    float facing = abs(dot(normalize(vNormal), normalize(vView)));
    float fresnel = pow(1.0 - facing, 2.6);
    // A window-shaped highlight, top left, as if a lamp were in the room.
    vec3 light = normalize(vec3(-0.55, 0.65, 0.55));
    float spec = pow(max(dot(reflect(-light, normalize(vNormal)), normalize(vView)), 0.0), 48.0);
    float alpha = fresnel * 0.8 + spec * 0.9;
    gl_FragColor = vec4(uRim * fresnel + vec3(spec), alpha);
  }
`;

function roundSprite(): THREE.Texture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.9)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 32, 32);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** Flakes scattered through the globe, with a fall speed and a height to rise to when stirred. */
function createFlakes() {
  const positions = new Float32Array(FLAKES * 3);
  const speeds = new Float32Array(FLAKES);
  // Where each flake rises to when stirred, so a swirl fills the globe instead of forming a band.
  const lifts = new Float32Array(FLAKES);
  for (let i = 0; i < FLAKES; i++) {
    const r = Math.cbrt(Math.random()) * RADIUS * 0.9;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() * 1.5 - 0.55) * RADIUS;
    const ring = Math.sqrt(Math.max(0, r * r - y * y * 0.4));
    positions.set([Math.cos(theta) * ring, y, Math.sin(theta) * ring], i * 3);
    speeds[i] = 0.08 + Math.random() * 0.12;
    lifts[i] = -0.35 + Math.random() * 1.15;
  }
  return { positions, speeds, lifts };
}

function Snow({ controls }: { controls: MutableRefObject<GlobeControls> }) {
  const points = useRef<THREE.Points>(null);
  const sprite = useMemo(() => roundSprite(), []);
  const [{ positions, speeds, lifts }] = useState(createFlakes);

  useFrame((_, delta) => {
    const geometry = points.current?.geometry;
    if (!geometry) return;
    const c = controls.current;
    const dt = Math.min(delta, 1 / 20);
    c.energy *= Math.exp(-0.7 * dt);
    const e = c.energy;
    const p = positions;
    for (let i = 0; i < FLAKES; i++) {
      const ix = i * 3;
      let x = p[ix]!;
      let y = p[ix + 1]!;
      let z = p[ix + 2]!;
      // Swirl around the vertical axis, lift with the energy, drift down when calm.
      const swirl = e * 2.6 * (1.2 - y);
      const nx = x - z * swirl * dt;
      const nz = z + x * swirl * dt;
      x = nx;
      z = nz;
      y += (e * 1.6 * (lifts[i]! - y) - speeds[i]! * (1 - e)) * dt;
      x += Math.sin(y * 7 + i) * 0.02 * dt;
      // Stay inside the glass.
      const d = Math.hypot(x, y, z);
      if (d > RADIUS * 0.94) {
        const k = (RADIUS * 0.94) / d;
        x *= k;
        y *= k;
        z *= k;
      }
      // Settled on the ground: start again at the top when it's calm.
      if (y < -0.62 * RADIUS && e < 0.15) {
        const theta = Math.random() * Math.PI * 2;
        const ring = Math.random() * 0.6;
        x = Math.cos(theta) * ring;
        y = 0.78 * RADIUS;
        z = Math.sin(theta) * ring;
      }
      p[ix] = x;
      p[ix + 1] = y;
      p[ix + 2] = z;
    }
    geometry.attributes.position!.needsUpdate = true;
  });

  return (
    <points ref={points} position={[0, CENTER_Y, 0]}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.045}
        sizeAttenuation
        transparent
        depthWrite={false}
        color="#ffffff"
      />
    </points>
  );
}

function House({ accent }: { accent: string }) {
  const lit = useMemo(() => new THREE.Color(accent), [accent]);
  const y = CENTER_Y - 0.43;
  return (
    <group position={[0, y, 0.05]} rotation={[0, -0.35, 0]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.5, 0.34, 0.4]} />
        <meshStandardMaterial color="#f1e3c8" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.3, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[0.42, 0.28, 4]} />
        <meshStandardMaterial color="#f2f6fd" roughness={0.9} />
      </mesh>
      <mesh position={[0.13, 0.34, -0.06]}>
        <boxGeometry args={[0.06, 0.16, 0.06]} />
        <meshStandardMaterial color="#5a4552" />
      </mesh>
      {[-0.12, 0.12].map((x) => (
        <mesh key={x} position={[x, 0.02, 0.201]}>
          <planeGeometry args={[0.1, 0.1]} />
          <meshBasicMaterial color={lit} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, -0.09, 0.201]}>
        <planeGeometry args={[0.08, 0.15]} />
        <meshStandardMaterial color="#6b3a2c" />
      </mesh>
      <pointLight
        position={[0, 0.02, 0.45]}
        color={lit}
        intensity={2.2}
        distance={1.8}
        decay={1.6}
      />
      <pointLight position={[0, 0.05, 0]} color={lit} intensity={0.6} distance={0.6} />
    </group>
  );
}

function Tree({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.12, 0]}>
        <coneGeometry args={[0.15, 0.3, 7]} />
        <meshStandardMaterial color="#1f5a45" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.27, 0]}>
        <coneGeometry args={[0.1, 0.2, 7]} />
        <meshStandardMaterial color="#e9f1ff" roughness={1} />
      </mesh>
    </group>
  );
}

function Globe({
  accent,
  controls,
}: {
  accent: string;
  controls: MutableRefObject<GlobeControls>;
}) {
  const group = useRef<THREE.Group>(null);
  const turn = useRef({ y: -0.4, x: 0, z: 0, zVelocity: 0 });
  const glass = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uRim: { value: new THREE.Color('#cfe3ff') } },
        vertexShader: glassVertex,
        fragmentShader: glassFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );

  useFrame((_, delta) => {
    const g = group.current;
    if (!g) return;
    const dt = Math.min(delta, 1 / 20);
    const c = controls.current;
    const t = turn.current;
    if (!c.dragging) c.spin += dt * 0.18; // a slow turn on the shelf
    const follow = 1 - Math.exp(-7 * dt);
    t.y += (c.spin - t.y) * follow;
    t.x += (c.tilt - t.x) * follow;
    // Shake: a damped spring on the roll.
    t.zVelocity += c.wobble;
    c.wobble = 0;
    t.zVelocity += (-t.z * 55 - t.zVelocity * 5) * dt;
    t.z += t.zVelocity * dt;
    g.rotation.set(t.x, t.y, t.z);
  });

  return (
    <group ref={group}>
      <mesh position={[0, CENTER_Y, 0]}>
        <sphereGeometry args={[RADIUS, 48, 32]} />
        <meshBasicMaterial
          color="#21407e"
          transparent
          opacity={0.22}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, CENTER_Y - 0.62, 0]} scale={[0.93, 0.2, 0.93]}>
        <sphereGeometry args={[1, 48, 24]} />
        <meshStandardMaterial color="#eef4ff" roughness={1} />
      </mesh>
      <House accent={accent} />
      <Tree position={[-0.5, CENTER_Y - 0.47, 0.12]} />
      <Tree position={[0.48, CENTER_Y - 0.47, -0.18]} scale={1.25} />
      <Tree position={[0.26, CENTER_Y - 0.46, 0.5]} scale={0.7} />
      <Snow controls={controls} />
      <mesh position={[0, CENTER_Y, 0]} material={glass}>
        <sphereGeometry args={[RADIUS, 64, 48]} />
      </mesh>

      <mesh position={[0, CENTER_Y - RADIUS - 0.17, 0]}>
        <cylinderGeometry args={[0.84, 1.0, 0.42, 64]} />
        <meshStandardMaterial color="#8c2239" roughness={0.45} metalness={0.1} />
      </mesh>
      <mesh position={[0, CENTER_Y - RADIUS + 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.84, 0.03, 12, 64]} />
        <meshStandardMaterial color="#e3b867" roughness={0.3} metalness={0.9} />
      </mesh>
      <mesh position={[0, CENTER_Y - RADIUS - 0.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.0, 0.035, 12, 64]} />
        <meshStandardMaterial color="#e3b867" roughness={0.3} metalness={0.9} />
      </mesh>
    </group>
  );
}

export default function GlobeScene({
  accent,
  controls,
  active,
  onReady,
}: {
  accent: string;
  controls: MutableRefObject<GlobeControls>;
  active: boolean;
  onReady: () => void;
}) {
  const ready = useRef(onReady);
  useEffect(() => {
    ready.current = onReady;
  }, [onReady]);

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: [0, 0.2, 5.1], fov: 32 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      frameloop={active ? 'always' : 'never'}
      onCreated={() => requestAnimationFrame(() => ready.current())}
      aria-hidden
    >
      <ambientLight intensity={0.55} color="#aabbee" />
      <directionalLight position={[3, 4, 3]} intensity={1.3} color="#dfe8ff" />
      <directionalLight position={[-3, 1, -2]} intensity={0.4} color="#ffcf9a" />
      <Globe accent={accent} controls={controls} />
    </Canvas>
  );
}
