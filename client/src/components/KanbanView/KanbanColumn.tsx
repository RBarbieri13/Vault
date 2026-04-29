import React, { useState } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Tool } from '@/lib/data';
import { KanbanCard } from './KanbanCard';
import { cn } from '@/lib/utils';
import { ChevronDown, ChevronRight } from 'lucide-react';

interface KanbanColumnProps {
  id: string;
  title: string;
  tools: Tool[];
  color?: string;
  onToolClick?: (toolId: string) => void;
  onToolDoubleClick?: (toolId: string) => void;
}

export function KanbanColumn({
  id,
  title,
  tools,
  color = '#FF90E8',
  onToolClick,
  onToolDoubleClick,
}: KanbanColumnProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  return (
    <div
      className={cn(
        "flex flex-col min-w-[280px] max-w-[320px] w-full",
        "bg-muted/30 rounded-xl border-2 border-border",
        "transition-all duration-200",
        isOver && "border-primary bg-primary/5"
      )}
    >
      {/* Column Header */}
      <button
        onClick={() => setIsCollapsed(!isCollapsed)}
        className={cn(
          "flex items-center justify-between p-3 rounded-t-xl",
          "hover:bg-muted/50 transition-colors cursor-pointer",
          "border-b-2 border-border"
        )}
        style={{ borderBottomColor: color }}
      >
        <div className="flex items-center gap-2">
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
          <span
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: color }}
          />
          <h3 className="font-bold text-sm uppercase tracking-wide text-foreground">
            {title}
          </h3>
        </div>
        <span
          className="text-xs font-bold px-2 py-1 rounded-lg"
          style={{
            backgroundColor: `${color}20`,
            color: color,
          }}
        >
          {tools.length}
        </span>
      </button>

      {/* Column Content */}
      {!isCollapsed && (
        <div
          ref={setNodeRef}
          className={cn(
            "flex-1 p-2 space-y-2 overflow-y-auto thin-scrollbar",
            "min-h-[200px] max-h-[calc(100vh-280px)]"
          )}
        >
          <SortableContext
            items={tools.map((t) => t.id)}
            strategy={verticalListSortingStrategy}
          >
            {tools.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground text-sm italic">
                Drop tools here
              </div>
            ) : (
              tools.map((tool) => (
                <KanbanCard
                  key={tool.id}
                  tool={tool}
                  onClick={() => onToolClick?.(tool.id)}
                  onDoubleClick={() => onToolDoubleClick?.(tool.id)}
                />
              ))
            )}
          </SortableContext>
        </div>
      )}
    </div>
  );
}
