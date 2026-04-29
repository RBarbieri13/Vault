import React, { useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragStartEvent,
  DragEndEvent,
  DragOverEvent,
} from '@dnd-kit/core';
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable';
import { useApp } from '@/lib/store';
import { Tool, ToolStatus, ToolType, isWithinDateRange } from '@/lib/data';
import { KanbanColumn } from './KanbanColumn';
import { KanbanCard } from './KanbanCard';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';
import './KanbanView.css';

// Column configuration for status-based kanban
const STATUS_COLUMNS: { id: ToolStatus; title: string; color: string }[] = [
  { id: 'active', title: 'Active', color: '#22c55e' },
  { id: 'beta', title: 'Beta / Evaluating', color: '#f59e0b' },
  { id: 'inactive', title: 'Inactive', color: '#6b7280' },
  { id: 'deprecated', title: 'Archived', color: '#ef4444' },
];

// Column configuration for type-based kanban
const TYPE_COLUMNS: { id: ToolType; title: string; color: string }[] = [
  { id: 'CHATBOT', title: 'Chatbots', color: '#FF90E8' },
  { id: 'IMAGE', title: 'Image Gen', color: '#8B5CF6' },
  { id: 'CODE', title: 'Code Tools', color: '#3b82f6' },
  { id: 'DEV', title: 'Dev Tools', color: '#3b82f6' },
  { id: 'WRITING', title: 'Writing', color: '#22c55e' },
  { id: 'VIDEO', title: 'Video', color: '#06b6d4' },
  { id: 'AUDIO', title: 'Audio', color: '#f43f5e' },
  { id: 'CREATIVE', title: 'Creative', color: '#ec4899' },
  { id: 'RESEARCH', title: 'Research', color: '#a855f7' },
  { id: 'AGENT', title: 'Agents', color: '#f97316' },
  { id: 'SEARCH', title: 'Search', color: '#6366f1' },
];

interface KanbanViewProps {
  groupBy?: 'status' | 'type';
  onToolClick?: (toolId: string) => void;
  onToolDoubleClick?: (toolId: string) => void;
  className?: string;
}

export function KanbanView({
  groupBy = 'status',
  onToolClick,
  onToolDoubleClick,
  className,
}: KanbanViewProps) {
  const { state, apiMutations } = useApp();
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // Filter and group tools
  const filteredTools = useMemo(() => {
    let tools = Object.values(state.tools);

    // Apply search filter
    if (state.searchQuery) {
      const query = state.searchQuery.toLowerCase();
      tools = tools.filter(
        (tool) =>
          tool.name.toLowerCase().includes(query) ||
          tool.summary.toLowerCase().includes(query) ||
          tool.tags?.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    // Apply type filter
    if (state.typeFilter !== 'all') {
      tools = tools.filter((tool) => tool.type === state.typeFilter);
    }

    // Apply status filter
    if (state.statusFilter !== 'all') {
      tools = tools.filter((tool) => tool.status === state.statusFilter);
    }

    // Apply date filter
    if (state.dateFilter !== 'all') {
      tools = tools.filter((tool) =>
        isWithinDateRange(tool.createdAt, state.dateFilter)
      );
    }

    // Apply tag filters
    if (state.tagFilters.length > 0) {
      tools = tools.filter((tool) =>
        state.tagFilters.some((tag) => tool.tags?.includes(tag))
      );
    }

    // Apply category filter
    if (state.categoryFilter) {
      tools = tools.filter((tool) => tool.categoryId === state.categoryFilter);
    }

    return tools;
  }, [state.tools, state.searchQuery, state.typeFilter, state.statusFilter, state.dateFilter, state.tagFilters, state.categoryFilter]);

  // Group tools by column
  const columns = useMemo(() => {
    const columnConfig = groupBy === 'status' ? STATUS_COLUMNS : TYPE_COLUMNS;

    return columnConfig.map((col) => ({
      ...col,
      tools: filteredTools.filter((tool) =>
        groupBy === 'status'
          ? tool.status === col.id
          : tool.type === col.id
      ),
    }));
  }, [filteredTools, groupBy]);

  // Get active tool for drag overlay
  const activeTool = activeId ? state.tools[activeId] : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = (event: DragOverEvent) => {
    // Handle drag over for visual feedback (optional)
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;

    setActiveId(null);

    if (!over) return;

    const toolId = active.id as string;
    const tool = state.tools[toolId];

    if (!tool) return;

    // Determine the target column
    let targetColumnId = over.id as string;

    // If dropped on another card, get the column from the card's status/type
    if (state.tools[targetColumnId]) {
      const targetTool = state.tools[targetColumnId];
      targetColumnId = groupBy === 'status' ? targetTool.status : targetTool.type;
    }

    // Check if we're moving to a different column
    const currentValue = groupBy === 'status' ? tool.status : tool.type;

    if (currentValue === targetColumnId) {
      return; // No change needed
    }

    // Update the tool via API
    try {
      if (groupBy === 'status') {
        await apiMutations.updateTool(toolId, { status: targetColumnId as ToolStatus });
        toast({
          title: 'Status Updated',
          description: `${tool.name} moved to ${targetColumnId}`,
        });
      } else {
        await apiMutations.updateTool(toolId, { type: targetColumnId as ToolType });
        toast({
          title: 'Type Updated',
          description: `${tool.name} changed to ${targetColumnId}`,
        });
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update tool',
      });
    }
  };

  // Filter to only show columns that have tools or are primary columns
  const visibleColumns = columns.filter(
    (col) => col.tools.length > 0 || (groupBy === 'status')
  );

  return (
    <div className={cn('kanban-view', className)}>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
      >
        <div className="kanban-container">
          {visibleColumns.map((column) => (
            <KanbanColumn
              key={column.id}
              id={column.id}
              title={column.title}
              tools={column.tools}
              color={column.color}
              onToolClick={onToolClick}
              onToolDoubleClick={onToolDoubleClick}
            />
          ))}
        </div>

        <DragOverlay>
          {activeTool ? (
            <div className="kanban-drag-overlay">
              <KanbanCard tool={activeTool} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
    </div>
  );
}
