
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import { Vector3 } from 'three'

const CITY_POINTS = [
  [20, 10], [45, 25], [70, -15], [100, 35],
  [130, -25], [155, 12], [185, -30], [215, 25],
  [245, -10], [275, 35], [310, -25], [340, 15],
  [30, -40], [85, 45], [145, 50], [200, -45],
  [260, 50], [320, 45], [115, -5], [230, 5],
]

function surfacePosition(longitude, latitude, radius = 1.315) {
  const lon = longitude * Math.PI / 180
  const lat = latitude * Math.PI / 180

  return [
    radius * Math.cos(lat) * Math.cos(lon),
    radius * Math.sin(lat),
    radius * Math.cos(lat) * Math.sin(lon),
  ]
}

function OrbitalRing({
  radius,
  tube,
  color,
  rotation,
  speed = 0.04,
  opacity = 0.85,
}) {
  const ringRef = useRef(null)

  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * speed
    }
  })

  return (
    <group ref={ringRef} rotation={rotation}>
      <mesh>
        <torusGeometry args={[radius, tube, 16, 180]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={opacity}
        />
      </mesh>

      <mesh>
        <torusGeometry args={[radius, tube * 2.8, 8, 180]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.07}
        />
      </mesh>
    </group>
  )
}

function CityNetwork() {
  return (
    <group>
      {CITY_POINTS.map(([longitude, latitude], index) => (
        <mesh
          key={index}
          position={surfacePosition(longitude, latitude)}
        >
          <sphereGeometry args={[0.018 + (index % 3) * 0.006, 12, 12]} />
          <meshBasicMaterial
            color={index % 3 === 0 ? '#ffffff' : '#39edff'}
          />
        </mesh>
      ))}

      {[
        [[20, 10], [45, 25], [70, -15]],
        [[100, 35], [130, -25], [155, 12]],
        [[185, -30], [215, 25], [245, -10]],
        [[275, 35], [310, -25], [340, 15]],
        [[30, -40], [85, 45], [145, 50]],
      ].map((route, index) => (
        <Line
          key={index}
          points={route.map(([lon, lat]) => (
            new Vector3(...surfacePosition(lon, lat, 1.319))
          ))}
          color="#21dfff"
          transparent
          opacity={0.48}
          lineWidth={1}
        />
      ))}
    </group>
  )
}

function OrbitingNode({ radius, speed, color, offset = 0 }) {
  const nodeRef = useRef(null)

  useFrame((state) => {
    if (!nodeRef.current) return

    const angle = state.clock.elapsedTime * speed + offset

    nodeRef.current.position.set(
      Math.cos(angle) * radius,
      Math.sin(angle * 0.7) * 0.35,
      Math.sin(angle) * radius
    )
  })

  return (
    <group ref={nodeRef}>
      <mesh>
        <sphereGeometry args={[0.075, 24, 24]} />
        <meshBasicMaterial color={color} />
      </mesh>

      <mesh>
        <sphereGeometry args={[0.15, 24, 24]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
        />
      </mesh>

      <pointLight
        color={color}
        intensity={1.5}
        distance={1.5}
      />
    </group>
  )
}

function EnergyCore() {
  const coreRef = useRef(null)
  const glowRef = useRef(null)

  useFrame((state) => {
    const pulse = 1 + Math.sin(state.clock.elapsedTime * 2) * 0.08

    if (coreRef.current) {
      coreRef.current.scale.setScalar(pulse)
    }

    if (glowRef.current) {
      glowRef.current.scale.setScalar(pulse * 1.5)
    }
  })

  return (
    <group>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.16, 32, 32]} />
        <meshBasicMaterial color="#b8ffff" />
      </mesh>

      <mesh ref={glowRef}>
        <sphereGeometry args={[0.22, 32, 32]} />
        <meshBasicMaterial
          color="#20eaff"
          transparent
          opacity={0.12}
        />
      </mesh>

      <pointLight
        color="#20eaff"
        intensity={4}
        distance={4}
      />
    </group>
  )
}

export default function MoneyGlobe() {
  const planetRef = useRef(null)
  const wireframeRef = useRef(null)
  const atmosphereRef = useRef(null)
  const gridRef = useRef(null)

  useFrame((state, delta) => {
    if (planetRef.current) {
      planetRef.current.rotation.y += delta * 0.11
    }

    if (wireframeRef.current) {
      wireframeRef.current.rotation.y -= delta * 0.075
      wireframeRef.current.rotation.x += delta * 0.018
    }

    if (gridRef.current) {
      gridRef.current.rotation.y += delta * 0.025
    }

    if (atmosphereRef.current) {
      const pulse = 1 + Math.sin(state.clock.elapsedTime * 1.4) * 0.018
      atmosphereRef.current.scale.setScalar(pulse)
    }
  })

  return (
    <group>
      {/* Planet body */}
      <mesh ref={planetRef}>
        <sphereGeometry args={[1.3, 128, 128]} />

        <meshPhysicalMaterial
          color="#071b35"
          metalness={0.72}
          roughness={0.3}
          emissive="#003e72"
          emissiveIntensity={0.8}
          clearcoat={1}
          clearcoatRoughness={0.12}
        />

        <CityNetwork />
      </mesh>

      {/* Planet wireframe */}
      <mesh ref={wireframeRef}>
        <sphereGeometry args={[1.308, 48, 48]} />

        <meshBasicMaterial
          color="#1acfff"
          wireframe
          transparent
          opacity={0.12}
        />
      </mesh>

      {/* Latitude and longitude grid */}
      <group ref={gridRef}>
        {[0.35, 0.7, 1.05].map((radius, index) => (
          <mesh
            key={index}
            rotation={[Math.PI / 2, 0, 0]}
          >
            <torusGeometry
              args={[
                1.3 * Math.cos(radius),
                0.003,
                8,
                120,
              ]}
            />
            <meshBasicMaterial
              color="#25cfff"
              transparent
              opacity={0.16}
            />
          </mesh>
        ))}
      </group>

      {/* Atmospheric shells */}
      <mesh ref={atmosphereRef}>
        <sphereGeometry args={[1.36, 64, 64]} />
        <meshBasicMaterial
          color="#087cba"
          transparent
          opacity={0.08}
          side={2}
        />
      </mesh>

      <mesh>
        <sphereGeometry args={[1.43, 64, 64]} />
        <meshBasicMaterial
          color="#20cfff"
          transparent
          opacity={0.025}
          side={2}
        />
      </mesh>

      {/* Main orbital systems */}
      <OrbitalRing
        radius={1.75}
        tube={0.018}
        color="#38e8f5"
        rotation={[Math.PI / 2.3, 0.2, 0]}
        speed={0.055}
      />

      <OrbitalRing
        radius={2}
        tube={0.012}
        color="#9475ff"
        rotation={[1.1, 0.5, 0.8]}
        speed={-0.038}
      />

      <OrbitalRing
        radius={2.25}
        tube={0.009}
        color="#20eaff"
        rotation={[0.5, 0.2, 1.2]}
        speed={0.025}
        opacity={0.65}
      />

      {/* Orbiting financial energy nodes */}
      <OrbitingNode
        radius={1.8}
        speed={0.48}
        color="#43edff"
      />

      <OrbitingNode
        radius={2.05}
        speed={-0.34}
        color="#a58aff"
        offset={2}
      />

      <OrbitingNode
        radius={2.3}
        speed={0.25}
        color="#49ffbd"
        offset={4}
      />

      {/* Central energy core */}
      <EnergyCore />

      {/* Planet illumination */}
      <pointLight
        position={[0, 0, 0]}
        color="#20eaff"
        intensity={2}
        distance={4}
      />
    </group>
  )
}
