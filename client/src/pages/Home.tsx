import React, { useState, useCallback } from 'react';
import { Sidebar } from '@/components/Sidebar';
import { DataGrid } from '@/components/DataGrid';
import { Toolbar } from '@/components/Toolbar';
import { StatusBar } from '@/components/StatusBar';
import { ToolDetails } from '@/components/ToolDetails';
import { AddToolWizard } from '@/components/AddToolWizard';
import { Breadcrumb } from '@/components/Breadcrumb';
import { KeyboardShortcutsBar } from '@/components/KeyboardShortcutsBar';
import { SelectionToolbar, CompareIndicator } from '@/components/SelectionToolbar';
import { CompareDrawer } from '@/components/CompareDrawer';
import { ToolDetailCard } from '@/components/ToolDetailCard';
import { CompareView } from '@/components/CompareView';
import { KanbanView } from '@/components/KanbanView';
import { ResizablePanelGroup, ResizablePanel, ResizableHandle } from "@/components/ui/resizable";
import { Menu, Loader2 } from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Button } from '@/components/ui/button';
import { useApp } from '@/lib/store';
import { useQueryClient } from '@tanstack/react-query';
import { useKeyboardShortcuts } from '@/hooks/use-keyboard-shortcuts';
import { toast } from '@/hooks/use-toast';

export default function Home() {
  const { state, isLoading, dispatch, apiMutations } = useApp();
  const queryClient = useQueryClient();
  const [isAddToolOpen, setIsAddToolOpen] = useState(false);
  const [showDetails, setShowDetails] = useState(true);
  const [viewMode, setViewMode] = useState<'table' | 'grid' | 'list' | 'kanban'>('table');
  const [selectedRows, setSelectedRows] = useState<Set<string>>(new Set());
  const [detailCardToolId, setDetailCardToolId] = useState<string | null>(null);

  const handleRefresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['categories'] });
    queryClient.invalidateQueries({ queryKey: ['tools'] });
  }, [queryClient]);

  // Delete handler for keyboard shortcut
  const handleDeleteTool = useCallback(async () => {
    if (state.selectedToolId) {
      const tool = state.tools[state.selectedToolId];
      if (tool && confirm(`Delete "${tool.name}"?`)) {
        try {
          await apiMutations.deleteTool(tool.id);
          toast({ title: 'Deleted', description: `${tool.name} has been removed.` });
        } catch {
          toast({ variant: "destructive", title: "Error", description: "Failed to delete tool." });
        }
      }
    }
  }, [state.selectedToolId, state.tools, apiMutations]);

  // Delete selected rows
  const handleDeleteSelected = useCallback(async () => {
    if (selectedRows.size === 0) return;
    if (!confirm(`Delete ${selectedRows.size} selected items?`)) return;

    try {
      const ids = Array.from(selectedRows);
      for (const id of ids) {
        await apiMutations.deleteTool(id);
      }
      setSelectedRows(new Set());
      toast({ title: 'Deleted', description: `${selectedRows.size} items have been removed.` });
    } catch {
      toast({ variant: "destructive", title: "Error", description: "Failed to delete some tools." });
    }
  }, [selectedRows, apiMutations]);

  // Initialize keyboard shortcuts
  useKeyboardShortcuts({
    onAddTool: () => setIsAddToolOpen(true),
    onRefresh: handleRefresh,
    onDeleteTool: handleDeleteTool,
  });

  const handleSelectTool = useCallback((id: string) => {
    dispatch({ type: 'SELECT_TOOL', payload: { id } });
    setShowDetails(true);
  }, [dispatch]);

  // Handle double-click to open full detail card
  const handleToolDoubleClick = useCallback((id: string) => {
    setDetailCardToolId(id);
  }, []);

  // Close the detail card
  const handleCloseDetailCard = useCallback(() => {
    setDetailCardToolId(null);
  }, []);

  const selectedTool = state.selectedToolId ? state.tools[state.selectedToolId] : null;
  const detailCardTool = detailCardToolId ? state.tools[detailCardToolId] : null;

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading AI Vault...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-background">
      {/* Mobile Sidebar */}
      <div className="md:hidden absolute top-2 left-2 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="h-8 w-8 bg-sidebar border-border">
              <Menu className="h-4 w-4 text-muted-foreground" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="p-0 w-[240px] bg-sidebar border-border">
            <Sidebar className="h-full border-none w-full" />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Layout - Dark Sidebar (fixed width) */}
      <div className="hidden md:flex h-full flex-shrink-0">
        <Sidebar className="h-full" />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-background">
        {/* Navigation Tabs */}
        <Breadcrumb />

        {/* Toolbar with dropdown filters */}
        <Toolbar
          onAddTool={() => setIsAddToolOpen(true)}
          onRefresh={handleRefresh}
          onDeleteSelected={handleDeleteSelected}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          selectedCount={selectedRows.size}
        />

        {/* Content with optional details panel */}
        <div className="flex-1 flex overflow-hidden">
          {viewMode === 'kanban' ? (
            /* Kanban View */
            <KanbanView
              groupBy="status"
              onToolClick={handleSelectTool}
              onToolDoubleClick={handleToolDoubleClick}
              className="flex-1"
            />
          ) : selectedTool && showDetails ? (
            <ResizablePanelGroup direction="horizontal" className="flex-1">
              {/* Data Grid */}
              <ResizablePanel defaultSize={70} minSize={50}>
                <DataGrid
                  onSelectTool={handleSelectTool}
                  onDoubleClickTool={handleToolDoubleClick}
                  selectedToolId={state.selectedToolId}
                  selectedRows={selectedRows}
                  onSelectionChange={setSelectedRows}
                  className="h-full"
                />
              </ResizablePanel>

              {/* Resize Handle */}
              <ResizableHandle
                withHandle
                className="w-[3px] bg-border hover:bg-primary transition-colors"
              />

              {/* Details Panel */}
              <ResizablePanel defaultSize={30} minSize={20} maxSize={40}>
                <div className="h-full overflow-auto bg-background border-l border-border">
                  <ToolDetails
                    tool={selectedTool}
                    onClose={() => setShowDetails(false)}
                  />
                </div>
              </ResizablePanel>
            </ResizablePanelGroup>
          ) : (
            <DataGrid
              onSelectTool={handleSelectTool}
              onDoubleClickTool={handleToolDoubleClick}
              selectedToolId={state.selectedToolId}
              selectedRows={selectedRows}
              onSelectionChange={setSelectedRows}
              className="flex-1"
            />
          )}
        </div>

        {/* Keyboard Shortcuts Bar */}
        <KeyboardShortcutsBar />

        {/* Status Bar */}
        <StatusBar selectedCount={selectedRows.size} />
      </main>

      {/* Add Tool Wizard */}
      <AddToolWizard isOpen={isAddToolOpen} onClose={() => setIsAddToolOpen(false)} />

      {/* Selection Toolbar - appears when rows are selected */}
      <SelectionToolbar
        selectedRows={selectedRows}
        onClearSelection={() => setSelectedRows(new Set())}
      />

      {/* Compare Indicator - floating button when compare tools exist */}
      <CompareIndicator />

      {/* Compare Drawer - side-by-side comparison panel (legacy) */}
      <CompareDrawer />

      {/* Enhanced Compare View - full modal comparison */}
      <CompareView />

      {/* Tool Detail Card - slide-in panel for full tool profile */}
      <ToolDetailCard
        tool={detailCardTool}
        isOpen={!!detailCardTool}
        onClose={handleCloseDetailCard}
      />
    </div>
  );
}
