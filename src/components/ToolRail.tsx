import type { Tool } from '../types';
import { Icon } from './icons';
import { TOOL_GROUPS } from './toolGroups';

interface ToolRailProps {
  activeTool: Tool;
  onSelectTool: (tool: Tool) => void;
  disabled: boolean;
}

export function ToolRail({ activeTool, onSelectTool, disabled }: ToolRailProps) {
  return (
    <nav className="tool-rail" aria-label="Outils">
      {TOOL_GROUPS.map((group) => (
        <div key={group.name} className="tool-rail-group">
          <span className="tool-rail-group-name">{group.name}</span>
          {group.tools.map((tool) => {
            const isActive = tool.id === activeTool;
            return (
              <button
                key={tool.id}
                type="button"
                className={`tool-rail-btn${isActive ? ' tool-rail-btn--active' : ''}`}
                onClick={() => onSelectTool(tool.id)}
                disabled={disabled}
                aria-pressed={isActive}
                aria-label={tool.label}
                title={tool.label}
              >
                <Icon name={tool.icon} />
                <span className="tool-rail-btn-label">{tool.short}</span>
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
