import dedent from 'dedent'
import { z } from 'zod'
import { BaseNode, nodeType, objectId } from '../base'

export const RackingType = z.enum(['flush-mount', 'fixed-tilt'])
export type RackingType = z.infer<typeof RackingType>

export const ModuleOrientation = z.enum(['portrait', 'landscape'])
export type ModuleOrientation = z.infer<typeof ModuleOrientation>

export const FieldSegmentNode = BaseNode.extend({
  id: objectId('field-segment'),
  type: nodeType('field-segment'),
  // Polygon boundary in [x, z] coordinates (same convention as ZoneNode)
  polygon: z.array(z.tuple([z.number(), z.number()])).default([]),
  // Solar panel configuration
  tilt: z.number().min(0).max(60).default(20),           // degrees
  azimuth: z.number().min(0).max(360).default(180),      // degrees (180 = south)
  rackingType: RackingType.default('flush-mount'),
  orientation: ModuleOrientation.default('portrait'),
  setback: z.number().min(0).default(1.2),               // meters (~4ft fire code)
  rowSpacing: z.number().min(0).default(0.5),            // meters edge-to-edge
  moduleId: z.string().default('rec-alpha-405w'),
  color: z.string().default('#f59e0b'),                  // amber
}).describe(
  dedent`
  FieldSegmentNode - defines a solar panel placement area on a roof or ground surface.
  - polygon: [x, z] points defining the boundary
  - tilt: panel tilt angle in degrees (0 = flat, 20 = typical residential)
  - azimuth: panel facing direction in degrees (180 = south)
  - rackingType: flush-mount (roof-attached) or fixed-tilt (commercial ground/flat roof)
  - orientation: portrait or landscape panel orientation
  - setback: perimeter setback in meters (fire code buffer)
  - rowSpacing: row-to-row spacing in meters
  - moduleId: selected module from the module database
  `,
)

export type FieldSegmentNode = z.infer<typeof FieldSegmentNode>
