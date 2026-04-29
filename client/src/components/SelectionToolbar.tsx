import React from 'react';
import { useApp } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Tool } from '@/lib/data';
import {
  X,
  Layers,
  Trash2,
  Tag,
  Pin,
  PinOff,
  Download,
  FolderInput,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from '@/hooks/use-toast';

interface SelectionToolbarProps {
  selectedRows: Set<string>;
  onClearSelection: () => void;
  className?: string;
}

export function SelectionToolbar({
  selectedRows,
  onClearSelection,
  className,
}: SelectionToolbarProps) {
  const { state, dispatch, apiMutations } = useApp();
  const selectedCount = selectedRows.size;
  const compareCount = state.compareToolIds.length;

  if (selectedCount === 0) {
    return null;
  }

  // Get selected tools
  const selectedTools = Array.from(selectedRows)
    .map(id => state.tools[id])
    .filter((t): t is Tool => !!t);

  const handleCompare = () => {
    // Add selected tools to compare (up to 4)
    const idsToAdd = Array.from(selectedRows).slice(0, 4 - compareCount);
    idsToAdd.forEach(id => {
      if (!state.compareToolIds.includes(id)) {
        dispatch({ type: 'ADD_TO_COMPARE', payload: { id } });
      }
    });
    dispatch({ type: 'OPEN_COMPARE_DRAWER' });

    if (selectedRows.size > 4) {
      toast({
        title: "Compare Limit",
        description: "Only the first 4 selected tools were added to compare.",
      });
    }
  };

  const handleBulkDelete = async () => {
    const count = selectedTools.length;
    if (!confirm(`Delete ${count} tool${count > 1 ? 's' : ''}? This cannot be undone.`)) {
      return;
    }

    try {
      await Promise.all(selectedTools.map(t => apiMutations.deleteTool(t.id)));
      onClearSelection();
      toast({
        title: "Deleted",
        description: `${count} tool${count > 1 ? 's' : ''} deleted.`,
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete some tools.",
      });
    }
  };

  const handleBulkPin = async (pin: boolean) => {
    try {
      await Promise.all(
        selectedTools.map(t => apiMutations.updateTool(t.id, { isPinned: pin }))
      );
      toast({
        title: pin ? "Pinned" : "Unpinned",
        description: `${selectedTools.length} tool${selectedTools.length > 1 ? 's' : ''} ${pin ? 'pinned' : 'unpinned'}.`,
      });
    } catch {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update some tools.",
      });
    }
  };

  const handleExportSelected = () => {
    const exportData = selectedTools.map(t => ({
      name: t.name,
      url: t.url,
      type: t.type,
      summary: t.summary,
      tags: t.tags,
      capabilities: t.capabilities,
      bestFor: t.bestFor,
      status: t.status,
    }));

    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vault-tools-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    toast({
      title: "Exported",
      description: `${selectedTools.length} tool${selectedTools.length > 1 ? 's' : ''} exported.`,
    });
  };

  // Check if we can add more to compare
  const canAddToCompare = compareCount < 4;
  const compareSpaceLeft = 4 - compareCount;

  return (
    <div
      className={cn(
        "fixed bottom-6 left-1/2 -translate-x-1/2 z-50",
        "flex items-center gap-2 px-4 py-2.5",
        "bg-card/95 backdrop-blur-sm border border-border rounded-xl shadow-lg",
        "animate-in slide-in-from-bottom-4 fade-in duration-200",
        className
      )}
    >
      {/* Selection count */}
      <div className="flex items-center gap-2 pr-3 border-r border-border">
        <span className="w-6 h-6 flex items-center justify-center bg-primary text-primary-foreground text-[11px] font-semibold rounded-full">
          {selectedCount}
        </span>
        <span className="text-[11px] text-muted-foreground">
          selected
        </span>
      </div>

      {/* Compare button */}
      <Button
        variant="default"
        size="sm"
        className="h-8 gap-1.5 text-[11px]"
        onClick={handleCompare}
        disabled={!canAddToCompare && selectedCount > 0}
      >
        <Layers className="w-3.5 h-3.5" />
        Compare
        {compareCount > 0 && (
          <span className="text-[9px] bg-primary-foreground/20 px-1 rounded">
            {compareCount}/4
          </span>
        )}
      </Button>

      {/* Pin/Unpin */}
      <div className="flex items-center">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          onClick={() => handleBulkPin(true)}
          title="Pin selected"
        >
          <Pin className="w-3.5 h-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          onClick={() => handleBulkPin(false)}
          title="Unpin selected"
        >
          <PinOff className="w-3.5 h-3.5" />
        </Button>
      </div>

      {/* Export */}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
        onClick={handleExportSelected}
        title="Export selected"
      >
        <Download className="w-3.5 h-3.5" />
      </Button>

      {/* Delete */}
      <Button
        variant="ghost"
        size="sm"
        className="h-8 w-8 p-0 text-red-500 hover:text-red-600 hover:bg-red-500/10"
        onClick={handleBulkDelete}
        title="Delete selected"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </Button>

      {/* Clear selection */}
      <div className="pl-2 border-l border-border">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          onClick={onClearSelection}
          title="Clear selection"
        >
          <X className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

// Floating compare indicator when tools are added to compare
export function CompareIndicator() {
  const { state, dispatch } = useApp();
  const { compareToolIds, tools } = state;

  if (compareToolIds.length === 0) {
    return null;
  }

  const compareTools = compareToolIds
    .map(id => tools[id])
    .filter((t): t is Tool => !!t);

  const handleOpen = () => {
    dispatch({ type: 'OPEN_COMPARE_DRAWER' });
  };

  const handleClear = () => {
    dispatch({ type: 'CLEAR_COMPARE' });
  };

  return (
    <div className="fixed bottom-6 right-6 z-40">
      <Button
        variant="default"
        size="sm"
        className="h-10 gap-2 pr-2 rounded-full shadow-lg"
        onClick={handleOpen}
      >
        <Layers className="w-4 h-4" />
        <span className="text-[11px]">
          Compare ({compareTools.length})
        </span>
        <div className="flex -space-x-1.5 ml-1">
          {compareTools.slice(0, 3).map(tool => (
            <div
              key={tool.id}
              className="w-6 h-6 rounded-full bg-background border-2 border-primary flex items-center justify-center text-[8px] font-bold"
              title={tool.name}
            >
              {tool.icon || tool.name.substring(0, 2)}
            </div>
          ))}
          {compareTools.length > 3 && (
            <div className="w-6 h-6 rounded-full bg-muted border-2 border-primary flex items-center justify-center text-[9px]">
              +{compareTools.length - 3}
            </div>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 ml-1 rounded-full hover:bg-primary-foreground/20"
          onClick={(e) => {
            e.stopPropagation();
            handleClear();
          }}
        >
          <X className="w-3 h-3" />
        </Button>
      </Button>
    </div>
  );
}
