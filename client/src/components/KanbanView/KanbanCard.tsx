import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Tool, getTypeColor, getStatusColor } from '@/lib/data';
import { MiniSparkline } from '@/components/Sparkline';
import { cn } from '@/lib/utils';
import { GripVertical, ExternalLink } from 'lucide-react';

interface KanbanCardProps {
  tool: Tool;
  onClick?: () => void;
  onDoubleClick?: () => void;
}

export function KanbanCard({ tool, onClick, onDoubleClick }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: tool.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const typeColor = getTypeColor(tool.type);

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "group relative bg-card border-2 border-border rounded-xl p-3",
        "hover:border-primary/50 hover:shadow-lg hover:shadow-primary/10",
        "transition-all duration-200 cursor-pointer",
        isDragging && "opacity-50 shadow-2xl shadow-primary/20 rotate-2 scale-105 z-50"
      )}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
    >
      {/* Drag Handle */}
      <div
        {...attributes}
        {...listeners}
        className={cn(
          "absolute top-2 right-2 p-1 rounded cursor-grab",
          "opacity-0 group-hover:opacity-100 transition-opacity",
          "hover:bg-muted text-muted-foreground hover:text-foreground"
        )}
      >
        <GripVertical className="w-4 h-4" />
      </div>

      {/* Tool Icon & Name */}
      <div className="flex items-start gap-2 mb-2 pr-6">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 border-2"
          style={{
            backgroundColor: `${typeColor.bg}20`,
            borderColor: typeColor.bg,
            color: typeColor.text,
          }}
        >
          {tool.icon || tool.name.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-sm text-foreground truncate">
            {tool.name}
          </h4>
          <p className="text-xs text-muted-foreground truncate">{tool.summary}</p>
        </div>
      </div>

      {/* Type Badge */}
      <div className="flex items-center gap-2 mb-2">
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase tracking-wide"
          style={{
            backgroundColor: typeColor.bg,
            color: typeColor.text,
          }}
        >
          {tool.type}
        </span>
        {tool.isPinned && (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-primary/20 text-primary">
            Pinned
          </span>
        )}
      </div>

      {/* Tags */}
      {tool.tags && tool.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {tool.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground"
            >
              {tag}
            </span>
          ))}
          {tool.tags.length > 3 && (
            <span className="text-[9px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
              +{tool.tags.length - 3}
            </span>
          )}
        </div>
      )}

      {/* Usage Sparkline */}
      <div className="flex items-center justify-between pt-2 border-t border-border">
        <div className="flex items-center gap-2">
          <MiniSparkline data={tool.trend} />
          <span className="text-[10px] text-muted-foreground tabular-nums">
            {tool.usage}% usage
          </span>
        </div>
        <a
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => e.stopPropagation()}
          className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-primary transition-colors"
        >
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    </div>
  );
}
