import { type FieldSegmentNode, useRegistry } from '@pascal-app/core'
import { useMemo, useRef } from 'react'
import { DoubleSide, type Group, Shape } from 'three'
import { ZONE_LAYER } from '../../../lib/layers'

const Y_OFFSET = 0.03

export const FieldSegmentRenderer = ({ node }: { node: FieldSegmentNode }) => {
  const ref = useRef<Group>(null!)
  useRegistry(node.id, 'field-segment' as never, ref)

  const floorShape = useMemo(() => {
    if (!node.polygon || node.polygon.length < 3) return null
    const shape = new Shape()
    const first = node.polygon[0]!
    shape.moveTo(first[0], -first[1])
    for (let i = 1; i < node.polygon.length; i++) {
      const pt = node.polygon[i]!
      shape.lineTo(pt[0], -pt[1])
    }
    shape.closePath()
    return shape
  }, [node.polygon])

  if (!floorShape) return null

  return (
    <group ref={ref}>
      {/* Filled area */}
      <mesh
        layers={ZONE_LAYER}
        position={[0, Y_OFFSET, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <shapeGeometry args={[floorShape]} />
        <meshBasicMaterial
          color={node.color}
          depthTest={false}
          depthWrite={false}
          opacity={0.25}
          side={DoubleSide}
          transparent
        />
      </mesh>

      {/* Outline — rendered as a second slightly raised mesh with wireframe */}
      <mesh
        layers={ZONE_LAYER}
        position={[0, Y_OFFSET + 0.001, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <shapeGeometry args={[floorShape]} />
        <meshBasicMaterial
          color={node.color}
          depthTest={false}
          depthWrite={false}
          opacity={0.7}
          side={DoubleSide}
          transparent
          wireframe
        />
      </mesh>
    </group>
  )
}
