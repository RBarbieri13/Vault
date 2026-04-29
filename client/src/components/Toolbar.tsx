import React, { useMemo } from 'react';
import { useApp } from '@/lib/store';
import { cn } from '@/lib/utils';
import { typeColors, statusColors, TOOL_TYPES, TOOL_STATUSES, SortField, SortDirection, GroupBy, VisibleColumns, Tool } from '@/lib/data';
import { Button } from '@/components/ui/button';
import {
  ChevronDown,
  ChevronRight,
  X,
  Table,
  Grid3x3,
  List,
  Columns,
  Filter,
  ArrowUpDown,
  Layers,
  Download,
  Bookmark,
  Plus,
  Check,
  Settings2,
  Eye,
  SlidersHorizontal,
  Kanban,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
} from "@/components/ui/dropdown-menu";

interface ToolbarProps {
  onAddTool?: () => void;
  onRefresh?: () => void;
  onDeleteSelected?: () => void;
  viewMode?: 'table' | 'grid' | 'list' | 'kanban';
  onViewModeChange?: (mode: 'table' | 'grid' | 'list' | 'kanban') => void;
  selectedCount?: number;
  className?: string;
}

export function Toolbar({
  onAddTool,
  onRefresh,
  onDeleteSelected,
  viewMode = 'table',
  onViewModeChange,
  selectedCount = 0,
  className,
}: ToolbarProps) {
  const { state, dispatch } = useApp();

  // Get unique tags from tools
  const allTags = useMemo(() => {
    const tagSet = new Set<string>();
    Object.values(state.tools).forEach(tool => {
      tool.tags?.forEach(tag => tagSet.add(tag));
    });
    return Array.from(tagSet).sort();
  }, [state.tools]);

  // Check if any filters are active
  const hasActiveFilters =
    state.typeFilter !== 'all' ||
    state.statusFilter !== 'all' ||
    state.tagFilters.length > 0 ||
    state.dateFilter !== 'all';

  const activeFilterCount = [
    state.typeFilter !== 'all' ? 1 : 0,
    state.statusFilter !== 'all' ? 1 : 0,
    state.tagFilters.length > 0 ? 1 : 0,
    state.dateFilter !== 'all' ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const handleClearFilters = () => {
    dispatch({ type: 'CLEAR_ALL_FILTERS' });
  };

  const handleSort = (field: SortField, direction: SortDirection) => {
    dispatch({ type: 'SET_SORT', payload: { field, direction } });
  };

  const handleGroupBy = (groupBy: GroupBy) => {
    dispatch({ type: 'SET_GROUP_BY', payload: { groupBy } });
  };

  const handleToggleColumn = (column: keyof VisibleColumns) => {
    dispatch({ type: 'TOGGLE_COLUMN', payload: { column } });
  };

  const handleExport = (format: 'csv' | 'json' | 'markdown') => {
    const tools = Object.values(state.tools);
    let content: string;
    let filename: string;
    let mimeType: string;

    switch (format) {
      case 'csv': {
        const headers = ['Name', 'Type', 'URL', 'Summary', 'Status', 'Tags'];
        const rows = tools.map(t => [
          t.name,
          t.type,
          t.url,
          t.summary.replace(/"/g, '""'),
          t.status,
          (t.tags || []).join('; ')
        ]);
        content = [headers.join(','), ...rows.map(r => r.map(c => `"${c}"`).join(','))].join('\n');
        filename = 'ai-tools-export.csv';
        mimeType = 'text/csv';
        break;
      }
      case 'json': {
        content = JSON.stringify(tools, null, 2);
        filename = 'ai-tools-export.json';
        mimeType = 'application/json';
        break;
      }
      case 'markdown': {
        const md = tools.map(t =>
          `## ${t.name}\n\n**Type:** ${t.type}\n**URL:** ${t.url}\n**Status:** ${t.status}\n\n${t.summary}\n\n---\n`
        ).join('\n');
        content = md;
        filename = 'ai-tools-export.md';
        mimeType = 'text/markdown';
        break;
      }
    }

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Current view mode info
  const viewModeInfo: Record<string, { icon: typeof Table; label: string }> = {
    table: { icon: Table, label: 'Table' },
    grid: { icon: Grid3x3, label: 'Grid' },
    list: { icon: List, label: 'List' },
    kanban: { icon: Kanban, label: 'Kanban' },
  };
  const CurrentViewIcon = viewModeInfo[viewMode].icon;

  return (
    <div className={cn(
      "flex items-center gap-2 px-3 h-[32px] min-h-[32px]",
      "bg-card border-b border-border",
      className
    )}>
      {/* Table Tools - Single Consolidated Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className={cn(
              "h-6 px-2.5 text-[10px] font-medium gap-1.5",
              "text-muted-foreground hover:text-foreground hover:bg-foreground/10",
              "transition-colors",
              hasActiveFilters && "text-primary"
            )}
          >
            <SlidersHorizontal className="w-3 h-3" />
            Table Tools
            {activeFilterCount > 0 && (
              <span className="text-[8px] px-1.5 py-0.5 bg-primary text-primary-foreground rounded-full font-semibold min-w-[18px] text-center">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown className="w-2.5 h-2.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56">
          {/* View Mode */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <Eye className="w-3 h-3 mr-2" />
              View Mode
              <span className="ml-auto text-[9px] text-muted-foreground capitalize">{viewMode}</span>
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-32">
                <DropdownMenuItem className="text-[10px]" onClick={() => onViewModeChange?.('table')}>
                  <Table className="w-3 h-3 mr-2" />
                  Table
                  {viewMode === 'table' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => onViewModeChange?.('grid')}>
                  <Grid3x3 className="w-3 h-3 mr-2" />
                  Grid
                  {viewMode === 'grid' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => onViewModeChange?.('list')}>
                  <List className="w-3 h-3 mr-2" />
                  List
                  {viewMode === 'list' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => onViewModeChange?.('kanban')}>
                  <Kanban className="w-3 h-3 mr-2" />
                  Kanban
                  {viewMode === 'kanban' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          {/* Columns */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <Columns className="w-3 h-3 mr-2" />
              Columns
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-36">
                {(Object.keys(state.visibleColumns) as Array<keyof VisibleColumns>).map((key) => (
                  <DropdownMenuCheckboxItem
                    key={key}
                    checked={state.visibleColumns[key]}
                    onCheckedChange={() => handleToggleColumn(key)}
                    className="text-[10px] capitalize"
                  >
                    {key === 'desc' ? 'Description' : key === 'categoryPath' ? 'Category' : key}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          <DropdownMenuSeparator />

          {/* Filter */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <Filter className="w-3 h-3 mr-2" />
              Filter
              {activeFilterCount > 0 && (
                <span className="ml-auto text-[8px] px-1.5 py-0.5 bg-primary text-primary-foreground rounded-full">
                  {activeFilterCount}
                </span>
              )}
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-48">
                <DropdownMenuLabel className="text-[9px] text-muted-foreground">By Type</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="text-[10px]"
                  onClick={() => dispatch({ type: 'SET_TYPE_FILTER', payload: { filter: 'all' } })}
                >
                  All Types
                  {state.typeFilter === 'all' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                {TOOL_TYPES.slice(0, 6).map(type => {
                  const color = typeColors[type];
                  return (
                    <DropdownMenuItem
                      key={type}
                      className="text-[10px]"
                      onClick={() => dispatch({ type: 'SET_TYPE_FILTER', payload: { filter: type } })}
                    >
                      <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: color?.text }} />
                      {type}
                      {state.typeFilter === type && <Check className="w-3 h-3 ml-auto" />}
                    </DropdownMenuItem>
                  );
                })}
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[9px] text-muted-foreground">By Status</DropdownMenuLabel>
                <DropdownMenuSeparator />
                {TOOL_STATUSES.map(status => {
                  const color = statusColors[status];
                  return (
                    <DropdownMenuItem
                      key={status}
                      className="text-[10px] capitalize"
                      onClick={() => dispatch({ type: 'SET_STATUS_FILTER', payload: { filter: status } })}
                    >
                      <span className="w-2 h-2 rounded-full mr-2" style={{ backgroundColor: color?.text }} />
                      {status}
                      {state.statusFilter === status && <Check className="w-3 h-3 ml-auto" />}
                    </DropdownMenuItem>
                  );
                })}
                {hasActiveFilters && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem className="text-[10px] text-red-500" onClick={handleClearFilters}>
                      <X className="w-3 h-3 mr-2" />
                      Clear All Filters
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          {/* Sort */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <ArrowUpDown className="w-3 h-3 mr-2" />
              Sort
              <span className="ml-auto text-[9px] text-muted-foreground capitalize">
                {state.sortField} {state.sortDirection === 'asc' ? '↑' : '↓'}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-40">
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('name', 'asc')}>
                  Name A-Z
                  {state.sortField === 'name' && state.sortDirection === 'asc' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('name', 'desc')}>
                  Name Z-A
                  {state.sortField === 'name' && state.sortDirection === 'desc' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('type', 'asc')}>
                  Type
                  {state.sortField === 'type' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('status', 'asc')}>
                  Status
                  {state.sortField === 'status' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('date', 'desc')}>
                  Date (Newest)
                  {state.sortField === 'date' && state.sortDirection === 'desc' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('date', 'asc')}>
                  Date (Oldest)
                  {state.sortField === 'date' && state.sortDirection === 'asc' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleSort('usage', 'desc')}>
                  Usage (High)
                  {state.sortField === 'usage' && state.sortDirection === 'desc' && <Check className="w-3 h-3 ml-auto" />}
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          {/* Group */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <Layers className="w-3 h-3 mr-2" />
              Group By
              <span className="ml-auto text-[9px] text-muted-foreground capitalize">
                {state.groupBy === 'none' ? 'None' : state.groupBy}
              </span>
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-36">
                <DropdownMenuItem className="text-[10px]" onClick={() => handleGroupBy('type')}>
                  {state.groupBy === 'type' && <Check className="w-3 h-3 mr-2" />}
                  {state.groupBy !== 'type' && <span className="w-3 mr-2" />}
                  By Type
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleGroupBy('status')}>
                  {state.groupBy === 'status' && <Check className="w-3 h-3 mr-2" />}
                  {state.groupBy !== 'status' && <span className="w-3 mr-2" />}
                  By Status
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleGroupBy('category')}>
                  {state.groupBy === 'category' && <Check className="w-3 h-3 mr-2" />}
                  {state.groupBy !== 'category' && <span className="w-3 mr-2" />}
                  By Category
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[10px]" onClick={() => handleGroupBy('none')}>
                  {state.groupBy === 'none' && <Check className="w-3 h-3 mr-2" />}
                  {state.groupBy !== 'none' && <span className="w-3 mr-2" />}
                  No Grouping
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          <DropdownMenuSeparator />

          {/* Quick Filters */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <Bookmark className="w-3 h-3 mr-2" />
              Quick Filters
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-40">
                <DropdownMenuItem
                  className="text-[10px]"
                  onClick={() => {
                    dispatch({ type: 'CLEAR_ALL_FILTERS' });
                    dispatch({ type: 'SET_ACTIVE_FILTER', payload: { filter: 'pinned' } });
                  }}
                >
                  Pinned Tools
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-[10px]"
                  onClick={() => {
                    dispatch({ type: 'CLEAR_ALL_FILTERS' });
                    dispatch({ type: 'SET_TYPE_FILTER', payload: { filter: 'CHATBOT' } });
                  }}
                >
                  LLM Chatbots
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-[10px]"
                  onClick={() => {
                    dispatch({ type: 'CLEAR_ALL_FILTERS' });
                    dispatch({ type: 'SET_TYPE_FILTER', payload: { filter: 'IMAGE' } });
                  }}
                >
                  Image Generation
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="text-[10px]"
                  onClick={() => {
                    dispatch({ type: 'CLEAR_ALL_FILTERS' });
                    dispatch({ type: 'SET_TYPE_FILTER', payload: { filter: 'CODE' } });
                  }}
                >
                  Code Assistants
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>

          {/* Export */}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="text-[10px]">
              <Download className="w-3 h-3 mr-2" />
              Export
            </DropdownMenuSubTrigger>
            <DropdownMenuPortal>
              <DropdownMenuSubContent className="w-36">
                <DropdownMenuItem className="text-[10px]" onClick={() => handleExport('csv')}>
                  Export CSV
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleExport('json')}>
                  Export JSON
                </DropdownMenuItem>
                <DropdownMenuItem className="text-[10px]" onClick={() => handleExport('markdown')}>
                  Export Markdown
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-[10px]" onClick={() => window.print()}>
                  Print View
                </DropdownMenuItem>
              </DropdownMenuSubContent>
            </DropdownMenuPortal>
          </DropdownMenuSub>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Current View Indicator */}
      <div className="flex items-center gap-1 px-2 text-[10px] text-muted-foreground">
        <CurrentViewIcon className="w-3 h-3" />
        <span className="capitalize">{viewMode}</span>
        {state.groupBy !== 'none' && (
          <span className="text-foreground/50">• Grouped by {state.groupBy}</span>
        )}
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bulk Actions (shown when items selected) */}
      {selectedCount > 0 && (
        <div className="flex items-center gap-1.5 mr-2">
          <span className="text-[10px] text-primary font-medium">
            {selectedCount} selected
          </span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground hover:bg-foreground/5"
          >
            Merge
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 text-[10px] text-muted-foreground hover:text-foreground hover:bg-foreground/5"
          >
            Tag
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onDeleteSelected}
            className="h-6 px-2 text-[10px] text-red-400 hover:text-red-500 hover:bg-red-500/10"
          >
            Delete
          </Button>
        </div>
      )}

      {/* Add Content Button - Direct Action */}
      <Button
        size="sm"
        onClick={onAddTool}
        className={cn(
          "h-6 px-3.5 text-[10px] font-semibold gap-1.5",
          "bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500",
          "text-white",
          "shadow-md shadow-blue-500/30",
          "transition-all duration-150",
          "hover:shadow-lg hover:shadow-blue-500/40 hover:-translate-y-0.5",
          "active:translate-y-0"
        )}
      >
        <Plus className="w-3.5 h-3.5" />
        Add Tool
      </Button>
    </div>
  );
}
