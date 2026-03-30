import { emitter, FieldSegmentNode, type GridEvent, type LevelNode, useScene } from '@pascal-app/core'
import { useViewer } from '@pascal-app/viewer'
import { useEffect, useMemo, useRef, useState } from 'react'
import { BufferGeometry, DoubleSide, type Group, type Line, Shape, Vector3 } from 'three'
import { EDITOR_LAYER } from '../../../lib/constants'
import { CursorSphere } from '../shared/cursor-sphere'

const Y_OFFSET = 0.03

const snapPoint = (
  last: [number, number],
  current: [number, number],
): [number, number] => {
  const [x1, z1] = last
  const [x, z] = current
  const dx = x - x1
  const dz = z - z1
  const absDx = Math.abs(dx)
  const absDz = Math.abs(dz)
  const hDist = absDz
  const vDist = absDx
  const dDist = Math.abs(absDx - absDz)
  const min = Math.min(hDist, vDist, dDist)
  if (min === dDist) {
    const len = Math.min(absDx, absDz)
    return [x1 + Math.sign(dx) * len, z1 + Math.sign(dz) * len]
  }
  if (min === hDist) return [x, z1]
  return [x1, z]
}

const isValid = (pt: [number, number] | null | undefined): pt is [number, number] =>
  !!pt && Number.isFinite(pt[0]) && Number.isFinite(pt[1])

const commitFieldSegment = (levelId: LevelNode['id'], points: Array<[number, number]>) => {
  const { createNode, nodes } = useScene.getState()
  const count = Object.values(nodes).filter((n) => n.type === 'field-segment').length
  const node = FieldSegmentNode.parse({
    name: `Field Segment ${count + 1}`,
    polygon: points,
  })
  createNode(node, levelId)
  useViewer.getState().setSelection({ selectedIds: [node.id] })
}

type PreviewState = {
  points: Array<[number, number]>
  cursorPoint: [number, number] | null
  levelY: number
}

export const FieldSegmentTool: React.FC = () => {
  const cursorRef = useRef<Group>(null)
  const mainLineRef = useRef<Line>(null!)
  const closingLineRef = useRef<Line>(null!)
  const pointsRef = useRef<Array<[number, number]>>([])
  const levelYRef = useRef(0)
  const currentLevelId = useViewer((state) => state.selection.levelId)

  const [preview, setPreview] = useState<PreviewState>({
    points: [],
    cursorPoint: null,
    levelY: 0,
  })

  useEffect(() => {
    if (!currentLevelId) return

    let cursorPosition: [number, number] = [0, 0]
    mainLineRef.current.geometry = new BufferGeometry()
    closingLineRef.current.geometry = new BufferGeometry()

    const updateLines = () => {
      const pts = pointsRef.current
      const y = levelYRef.current + Y_OFFSET
      if (pts.length === 0) {
        mainLineRef.current.visible = false
        closingLineRef.current.visible = false
        return
      }

      const linePoints: Vector3[] = pts.map(([x, z]) => new Vector3(x, y, z))
      const last = pts[pts.length - 1]
      if (last) {
        const snapped = snapPoint(last, cursorPosition)
        if (isValid(snapped)) linePoints.push(new Vector3(snapped[0], y, snapped[1]))
      }

      if (linePoints.length >= 2) {
        mainLineRef.current.geometry.dispose()
        mainLineRef.current.geometry = new BufferGeometry().setFromPoints(linePoints)
        mainLineRef.current.visible = true
      } else {
        mainLineRef.current.visible = false
      }

      const first = pts[0]
      if (pts.length >= 2 && last && isValid(first)) {
        const snapped = snapPoint(last, cursorPosition)
        if (isValid(snapped)) {
          closingLineRef.current.geometry.dispose()
          closingLineRef.current.geometry = new BufferGeometry().setFromPoints([
            new Vector3(snapped[0], y, snapped[1]),
            new Vector3(first[0], y, first[1]),
          ])
          closingLineRef.current.visible = true
        }
      } else {
        closingLineRef.current.visible = false
      }
    }

    const updatePreview = () => {
      const pts = pointsRef.current
      const last = pts[pts.length - 1]
      let cursorPt: [number, number] | null = null
      if (last) cursorPt = snapPoint(last, cursorPosition)
      else if (pts.length === 0) cursorPt = cursorPosition
      setPreview({ points: [...pts], cursorPoint: cursorPt, levelY: levelYRef.current })
      updateLines()
    }

    const onGridMove = (event: GridEvent) => {
      if (!cursorRef.current) return
      const gx = Math.round(event.position[0] * 2) / 2
      const gz = Math.round(event.position[2] * 2) / 2
      cursorPosition = [gx, gz]
      levelYRef.current = event.position[1]
      const last = pointsRef.current[pointsRef.current.length - 1]
      if (last) {
        const snapped = snapPoint(last, cursorPosition)
        cursorRef.current.position.set(snapped[0], event.position[1], snapped[1])
      } else {
        cursorRef.current.position.set(gx, event.position[1], gz)
      }
      updatePreview()
    }

    const onGridClick = (event: GridEvent) => {
      if (!currentLevelId) return
      const gx = Math.round(event.position[0] * 2) / 2
      const gz = Math.round(event.position[2] * 2) / 2
      let pt: [number, number] = [gx, gz]
      const last = pointsRef.current[pointsRef.current.length - 1]
      if (last) pt = snapPoint(last, pt)

      // Click first point to close polygon (need 3+ points)
      const first = pointsRef.current[0]
      if (
        pointsRef.current.length >= 3 &&
        first &&
        Math.abs(pt[0] - first[0]) < 0.25 &&
        Math.abs(pt[1] - first[1]) < 0.25
      ) {
        commitFieldSegment(currentLevelId, pointsRef.current)
        pointsRef.current = []
        setPreview({ points: [], cursorPoint: null, levelY: levelYRef.current })
        mainLineRef.current.visible = false
        closingLineRef.current.visible = false
      } else {
        pointsRef.current = [...pointsRef.current, pt]
        updatePreview()
      }
    }

    const onGridDoubleClick = () => {
      if (!currentLevelId || pointsRef.current.length < 3) return
      commitFieldSegment(currentLevelId, pointsRef.current)
      pointsRef.current = []
      setPreview({ points: [], cursorPoint: null, levelY: levelYRef.current })
      mainLineRef.current.visible = false
      closingLineRef.current.visible = false
    }

    emitter.on('grid:move', onGridMove)
    emitter.on('grid:click', onGridClick)
    emitter.on('grid:double-click', onGridDoubleClick)

    return () => {
      emitter.off('grid:move', onGridMove)
      emitter.off('grid:click', onGridClick)
      emitter.off('grid:double-click', onGridDoubleClick)
      pointsRef.current = []
    }
  }, [currentLevelId])

  const { points, cursorPoint, levelY } = preview

  const previewShape = useMemo(() => {
    if (points.length < 3) return null
    const all = [...points]
    if (isValid(cursorPoint)) all.push(cursorPoint)
    const first = all[0]
    if (!isValid(first)) return null
    const shape = new Shape()
    shape.moveTo(first[0], -first[1])
    for (let i = 1; i < all.length; i++) {
      const pt = all[i]
      if (isValid(pt)) shape.lineTo(pt[0], -pt[1])
    }
    shape.closePath()
    return shape
  }, [points, cursorPoint])

  return (
    <group>
      <CursorSphere color="#f59e0b" ref={cursorRef} />

      {previewShape && (
        <mesh
          frustumCulled={false}
          layers={EDITOR_LAYER}
          position={[0, levelY + Y_OFFSET, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <shapeGeometry args={[previewShape]} />
          <meshBasicMaterial
            color="#f59e0b"
            depthTest={false}
            opacity={0.2}
            side={DoubleSide}
            transparent
          />
        </mesh>
      )}

      {/* @ts-ignore */}
      <line frustumCulled={false} layers={EDITOR_LAYER} ref={mainLineRef} renderOrder={1} visible={false}>
        <bufferGeometry />
        {/* @ts-expect-error */}
        <lineBasicNodeMaterial color="#f59e0b" depthTest={false} depthWrite={false} linewidth={3} />
      </line>

      {/* @ts-ignore */}
      <line frustumCulled={false} layers={EDITOR_LAYER} ref={closingLineRef} renderOrder={1} visible={false}>
        <bufferGeometry />
        {/* @ts-expect-error */}
        <lineBasicNodeMaterial color="#f59e0b" depthTest={false} depthWrite={false} linewidth={2} opacity={0.5} transparent />
      </line>

      {points.map(([x, z], i) =>
        isValid([x, z]) ? (
          <CursorSphere
            color="#f59e0b"
            height={0}
            key={i}
            position={[x, levelY + Y_OFFSET + 0.01, z]}
            showTooltip={false}
          />
        ) : null,
      )}
    </group>
  )
}
