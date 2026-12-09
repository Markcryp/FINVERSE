
import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'

const currency = new Intl.NumberFormat('en-KE', {
  style: 'currency',
  currency: 'KES',
  maximumFractionDigits: 0,
})

function formatMoney(value) {
  return currency.format(Number(value) || 0)
}

function FinancialCard({
  position,
  label,
  value,
  subtitle,
  color,
  delay = 0,
}) {
  const cardRef = useRef(null)
  const scanRef = useRef(null)
  const glowRef = useRef(null)
  const statusRef = useRef(null)

  const displayValue = String(value)

  const valueFontSize =
    displayValue.length > 17
      ? 0.115
      : displayValue.length > 13
        ? 0.145
        : 0.18

  useFrame(({ clock }) => {
    if (!cardRef.current) return

    const time = clock.getElapsedTime() + delay

    cardRef.current.position.y =
      position[1] + Math.sin(time * 0.7) * 0.09

    cardRef.current.rotation.y =
      Math.sin(time * 0.45) * 0.055

    cardRef.current.rotation.x =
      Math.sin(time * 0.35) * 0.025

    if (scanRef.current) {
      scanRef.current.position.x =
        -0.95 + ((time * 0.5) % 1.9)
    }

    if (glowRef.current) {
      glowRef.current.material.opacity =
        0.045 + Math.sin(time * 1.5) * 0.02
    }

    if (statusRef.current) {
      statusRef.current.material.opacity =
        0.6 + Math.sin(time * 2.5) * 0.35
    }
  })

  return (
    <group ref={cardRef} position={position}>

      {/* Outer holographic glow */}
      <RoundedBox
        args={[2.35, 1.16, 0.12]}
        radius={0.14}
        smoothness={8}
      >
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.12}
        />
      </RoundedBox>

      {/* Main glass body */}
      <RoundedBox
        args={[2.25, 1.06, 0.09]}
        radius={0.12}
        smoothness={8}
        position={[0, 0, 0.015]}
      >
        <meshPhysicalMaterial
          color="#09172b"
          metalness={0.7}
          roughness={0.17}
          transparent
          opacity={0.96}
          clearcoat={1}
          clearcoatRoughness={0.08}
          emissive={color}
          emissiveIntensity={0.13}
        />
      </RoundedBox>

      {/* Inner glass layer */}
      <RoundedBox
        args={[2.12, 0.94, 0.012]}
        radius={0.09}
        smoothness={8}
        position={[0, 0, 0.065]}
      >
        <meshBasicMaterial
          color="#10243d"
          transparent
          opacity={0.35}
        />
      </RoundedBox>

      {/* Left glowing border */}
      <mesh position={[-1.09, 0, 0.08]}>
        <boxGeometry args={[0.025, 0.78, 0.018]} />
        <meshBasicMaterial color={color} />
      </mesh>

      {/* Top accent */}
      <mesh position={[-0.15, 0.5, 0.075]}>
        <boxGeometry args={[1.65, 0.012, 0.012]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Animated scanning light */}
      <mesh
        ref={scanRef}
        position={[-0.95, 0.39, 0.09]}
      >
        <boxGeometry args={[0.2, 0.012, 0.008]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.6}
        />
      </mesh>

      {/* Soft background glow */}
      <mesh
        ref={glowRef}
        position={[0.7, -0.2, 0.078]}
      >
        <circleGeometry args={[0.48, 32]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.05}
          depthWrite={false}
        />
      </mesh>

      {/* Label */}
      <Text
        position={[-0.91, 0.3, 0.095]}
        fontSize={0.105}
        color="#a6bdd5"
        anchorX="left"
        anchorY="middle"
        letterSpacing={0.08}
      >
        {label}
      </Text>

      {/* Financial value */}
      <Text
        position={[-0.91, 0.015, 0.095]}
        fontSize={valueFontSize}
        fontWeight="bold"
        color="#ffffff"
        anchorX="left"
        anchorY="middle"
        maxWidth={1.95}
      >
        {displayValue}
      </Text>

      {/* Subtitle */}
      <Text
        position={[-0.91, -0.31, 0.095]}
        fontSize={0.085}
        color={color}
        anchorX="left"
        anchorY="middle"
      >
        {subtitle}
      </Text>

      {/* Animated status light */}
      <mesh position={[0.94, 0.4, 0.1]}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshBasicMaterial color={color} />
      </mesh>

      <mesh
        ref={statusRef}
        position={[0.94, 0.4, 0.09]}
      >
        <sphereGeometry args={[0.09, 16, 16]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.7}
        />
      </mesh>

      {/* Bottom data indicators */}
      {[-0.9, -0.8, -0.7, -0.6, -0.5].map((x, index) => (
        <mesh
          key={index}
          position={[x, -0.46, 0.09]}
        >
          <boxGeometry
            args={[
              0.05,
              index === 4 ? 0.025 : 0.012,
              0.008,
            ]}
          />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.7}
          />
        </mesh>
      ))}
    </group>
  )
}

export default function FloatingCards({
  summary = {},
  loading = false,
}) {
  const cards = [
    {
      position: [-3.75, 1.35, 0.15],
      label: 'TOTAL BALANCE',
      value: formatMoney(summary.balance),
      subtitle: 'Available balance',
      color: '#38e8f5',
      delay: 0,
    },
    {
      position: [3.75, 1.35, 0.15],
      label: 'TOTAL INCOME',
      value: formatMoney(summary.income),
      subtitle: 'Recorded income',
      color: '#35e6a0',
      delay: 1.5,
    },
    {
      position: [-3.75, -1.35, 0.15],
      label: 'TOTAL EXPENSES',
      value: formatMoney(summary.expenses),
      subtitle: 'Recorded expenses',
      color: '#ff829c',
      delay: 3,
    },
    {
      position: [3.75, -1.35, 0.15],
      label: 'TOTAL SAVINGS',
      value: formatMoney(summary.total_saved),
      subtitle: 'Saved towards goals',
      color: '#9475ff',
      delay: 4.5,
    },
  ]

  return (
    <group>
      {cards.map((card) => (
        <FinancialCard
          key={card.label}
          {...card}
          value={loading ? 'Loading...' : card.value}
        />
      ))}
    </group>
  )
}
