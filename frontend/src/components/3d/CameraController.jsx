
import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'

export default function CameraController({
  position = [0, 0, 7.5],
  lookAt = [0, 0, 0],
  enabled = true,
}) {
  const { camera } = useThree()

  useEffect(() => {
    if (!enabled) return

    camera.position.set(...position)
    camera.lookAt(...lookAt)
    camera.updateProjectionMatrix()
  }, [camera, position, lookAt, enabled])

  return null
}
