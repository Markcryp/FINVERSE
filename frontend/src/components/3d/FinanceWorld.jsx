
import { Suspense, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'

import {
  Stars,
  Float,
  Sparkles,
  OrbitControls,
  Line,
} from '@react-three/drei'

import MoneyGlobe from './MoneyGlobe'
import FloatingCards from './FloatingCards'
import CameraController from './CameraController'

function EnergyPath({
  radius,
  color,
  speed,
  offset = 0,
  height = 0,
}) {
  const particleRef = useRef(null)
  const glowRef = useRef(null)

  const points = Array.from({ length: 121 }, (_, index) => {
    const angle = (index / 120) * Math.PI * 2

    return [
      Math.cos(angle) * radius,
      Math.sin(angle) * radius * 0.48 + height,
      Math.sin(angle) * 0.45,
    ]
  })

  useFrame((state) => {
    const angle =
      state.clock.elapsedTime * speed + offset

    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius * 0.48 + height
    const z = Math.sin(angle) * 0.45

    if (particleRef.current) {
      particleRef.current.position.set(x, y, z)
    }

    if (glowRef.current) {
      glowRef.current.position.set(x, y, z)
    }
  })

  return (
    <group>
      <Line
        points={points}
        color={color}
        transparent
        opacity={0.32}
        lineWidth={1}
      />

      <mesh ref={particleRef}>
        <sphereGeometry args={[0.045, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>

      <mesh ref={glowRef}>
        <sphereGeometry args={[0.11, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
        />
      </mesh>
    </group>
  )
}

function OrbitalHalo({
  radius,
  color,
  rotation,
  speed,
}) {
  const ref = useRef(null)

  useFrame((_, delta) => {
    if (ref.current) {
      ref.current.rotation.z += delta * speed
    }
  })

  return (
    <group ref={ref} rotation={rotation}>
      <mesh>
        <torusGeometry args={[radius, 0.009, 12, 180]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.38}
        />
      </mesh>

      <mesh>
        <torusGeometry args={[radius, 0.035, 8, 180]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.035}
        />
      </mesh>
    </group>
  )
}

function CosmicEnvironment() {
  return (
    <>
      <color attach="background" args={['#030711']} />

      <fog attach="fog" args={['#030711', 12, 25]} />

      <Stars
        radius={100}
        depth={65}
        count={3500}
        factor={4}
        saturation={0.8}
        fade
        speed={0.7}
      />

      <Sparkles
        count={220}
        scale={[16, 8, 8]}
        size={2.5}
        speed={0.3}
        opacity={0.75}
        color="#38dfff"
      />

      <Sparkles
        count={100}
        scale={[15, 7, 7]}
        size={3}
        speed={0.2}
        opacity={0.55}
        color="#9475ff"
      />

      <Sparkles
        count={55}
        scale={[14, 6, 6]}
        size={2}
        speed={0.15}
        opacity={0.5}
        color="#45ffbd"
      />

      <ambientLight intensity={0.65} />

      <pointLight
        position={[4, 5, 6]}
        intensity={55}
        color="#20cfff"
        distance={14}
      />

      <pointLight
        position={[-5, -3, -4]}
        intensity={35}
        color="#795cff"
        distance={13}
      />

      <pointLight
        position={[0, 5, 1]}
        intensity={18}
        color="#42ffc0"
        distance={9}
      />

      <directionalLight
        position={[-3, 2, 5]}
        intensity={1.8}
        color="#b6eaff"
      />
    </>
  )
}

function WorldScene({ summary, loading }) {
  return (
    <>
      <CosmicEnvironment />

      {/* Wide cinematic orbital systems */}
      <group scale={[1.65, 0.78, 1]}>
        <OrbitalHalo
          radius={2.65}
          color="#22dfff"
          rotation={[1.2, 0.3, 0.1]}
          speed={0.025}
        />

        <OrbitalHalo
          radius={2.95}
          color="#9475ff"
          rotation={[0.8, 0.6, 0.9]}
          speed={-0.018}
        />

        <OrbitalHalo
          radius={3.2}
          color="#35e6a0"
          rotation={[1.5, 0.2, 0.5]}
          speed={0.012}
        />

        <EnergyPath
          radius={2.55}
          color="#38e8f5"
          speed={0.42}
          height={0.1}
        />

        <EnergyPath
          radius={2.85}
          color="#9475ff"
          speed={-0.3}
          offset={2}
          height={-0.15}
        />

        <EnergyPath
          radius={3.05}
          color="#35e6a0"
          speed={0.25}
          offset={4}
          height={0.25}
        />
      </group>

      {/* Keep the central planet perfectly round */}
      <Float
        speed={1}
        rotationIntensity={0.035}
        floatIntensity={0.12}
      >
        <MoneyGlobe />
      </Float>

      {/* Financial holograms */}
      <FloatingCards
        summary={summary}
        loading={loading}
      />

      <CameraController position={[0, 0, 7.4]} />

      <OrbitControls
        enableZoom
        enablePan={false}
        enableRotate
        minDistance={6}
        maxDistance={9.5}
        rotateSpeed={0.38}
        zoomSpeed={0.55}
        minPolarAngle={Math.PI / 3.2}
        maxPolarAngle={Math.PI / 1.7}
        dampingFactor={0.06}
        enableDamping
      />
    </>
  )
}

export default function FinanceWorld({
  summary = {},
  loading = false,
}) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        minHeight: 480,
        overflow: 'hidden',
        borderRadius: 16,
        background: '#030711',
        position: 'relative',
      }}
    >
      <Canvas
        camera={{
          position: [0, 0, 7.4],
          fov: 38,
          near: 0.1,
          far: 100,
        }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          alpha: false,
          powerPreference: 'high-performance',
        }}
      >
        <Suspense fallback={null}>
          <WorldScene
            summary={summary}
            loading={loading}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
