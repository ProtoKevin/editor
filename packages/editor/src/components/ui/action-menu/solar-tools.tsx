'use client'

import { Sun } from 'lucide-react'
import { cn } from '../../../lib/utils'
import useEditor, { type SolarTool } from '../../../store/use-editor'
import { ActionButton } from './action-button'

type SolarToolConfig = {
  id: SolarTool
  label: string
  shortcut: string
}

const solarTools: SolarToolConfig[] = [
  { id: 'field-segment', label: 'Field Segment', shortcut: 'F' },
]

export function SolarTools() {
  const activeTool = useEditor((state) => state.tool)
  const setTool = useEditor((state) => state.setTool)

  return (
    <div className="flex items-center gap-1.5 px-1">
      {solarTools.map((tool) => {
        const isActive = activeTool === tool.id
        return (
          <ActionButton
            className={cn(
              'gap-1.5 rounded-lg px-3 text-sm duration-300',
              isActive
                ? 'bg-amber-500/20 text-amber-400'
                : 'text-muted-foreground opacity-70 hover:bg-amber-500/10 hover:text-amber-400 hover:opacity-100',
            )}
            key={tool.id}
            label={tool.label}
            onClick={() => {
              setTool(tool.id)
              if (useEditor.getState().mode !== 'build') {
                useEditor.getState().setMode('build')
              }
            }}
            shortcut={tool.shortcut}
            size="sm"
            variant="ghost"
          >
            <Sun className="h-4 w-4" />
            {tool.label}
          </ActionButton>
        )
      })}
    </div>
  )
}
