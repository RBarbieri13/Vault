import React, { useState, useMemo, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderPlus,
  MoreHorizontal,
  Edit,
  Trash2,
  FolderOpen,
  Plus,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Category, Tool } from '@/lib/data';

interface CategoryNode {
  id: string;
  name: string;
  icon?: string;
  parentId?: string;
  collapsed: boolean;
  toolIds: string[];
  sortOrder: number;
  children: CategoryNode[];
  toolCount: number;
}

interface CategoryTreeProps {
  categories: Category[];
  tools: Record<string, Tool>;
  selectedCategoryId?: string | null;
  onSelectCategory: (categoryId: string | null) => void;
  onCreateCategory?: (name: string, parentId: string | null) => void;
  onRenameCategory?: (categoryId: string, newName: string) => void;
  onDeleteCategory?: (categoryId: string) => void;
  onMoveCategory?: (categoryId: string, newParentId: string | null) => void;
  className?: string;
}

// Build tree structure from flat categories
function buildCategoryTree(
  categories: Category[],
  tools: Record<string, Tool>
): CategoryNode[] {
  const categoryMap = new Map<string, CategoryNode>();

  // First pass: create all nodes
  categories.forEach(cat => {
    categoryMap.set(cat.id, {
      ...cat,
      children: [],
      toolCount: 0,
    });
  });

  // Count tools per category
  Object.values(tools).forEach(tool => {
    const node = categoryMap.get(tool.categoryId);
    if (node) {
      node.toolCount++;
    }
  });

  // Second pass: build tree structure
  const rootNodes: CategoryNode[] = [];

  categories.forEach(cat => {
    const node = categoryMap.get(cat.id)!;
    if (cat.parentId && categoryMap.has(cat.parentId)) {
      const parent = categoryMap.get(cat.parentId)!;
      parent.children.push(node);
      // Add child tool count to parent
      parent.toolCount += node.toolCount;
    } else {
      rootNodes.push(node);
    }
  });

  // Sort children by sortOrder
  const sortNodes = (nodes: CategoryNode[]) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder);
    nodes.forEach(node => sortNodes(node.children));
  };
  sortNodes(rootNodes);

  return rootNodes;
}

interface TreeNodeProps {
  node: CategoryNode;
  depth: number;
  selectedId?: string | null;
  expandedIds: Set<string>;
  onSelect: (id: string | null) => void;
  onToggle: (id: string) => void;
  onAddSubcategory?: (parentId: string) => void;
  onRename?: (id: string) => void;
  onDelete?: (id: string) => void;
}

function TreeNode({
  node,
  depth,
  selectedId,
  expandedIds,
  onSelect,
  onToggle,
  onAddSubcategory,
  onRename,
  onDelete,
}: TreeNodeProps) {
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedId === node.id;
  const hasChildren = node.children.length > 0;
  const paddingLeft = 8 + depth * 16;

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-1.5 py-1 pr-1 cursor-pointer transition-all duration-100 group",
          "text-[11px] leading-[1.4] font-normal",
          "hover:bg-sidebar-accent/50",
          isSelected && "bg-sidebar-accent text-white font-medium"
        )}
        style={{ paddingLeft }}
        onClick={() => onSelect(node.id)}
      >
        {/* Expand/collapse button */}
        <button
          className={cn(
            "w-4 h-4 flex items-center justify-center transition-transform duration-150 flex-shrink-0",
            "hover:bg-white/10 rounded",
            !hasChildren && "invisible"
          )}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(node.id);
          }}
        >
          {isExpanded ? (
            <ChevronDown className="w-3 h-3" />
          ) : (
            <ChevronRight className="w-3 h-3" />
          )}
        </button>

        {/* Folder icon */}
        {isExpanded && hasChildren ? (
          <FolderOpen className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
        ) : (
          <Folder className="w-3.5 h-3.5 text-sidebar-foreground/60 flex-shrink-0" />
        )}

        {/* Category name */}
        <span className="truncate flex-1">{node.name}</span>

        {/* Tool count */}
        <span className={cn(
          "text-[9px] px-1.5 py-0.5 rounded-full flex-shrink-0",
          isSelected ? "bg-white/20" : "bg-sidebar-foreground/10"
        )}>
          {node.toolCount}
        </span>

        {/* Actions menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              className={cn(
                "w-5 h-5 flex items-center justify-center rounded",
                "opacity-0 group-hover:opacity-100 transition-opacity",
                "hover:bg-white/10"
              )}
              onClick={(e) => e.stopPropagation()}
            >
              <MoreHorizontal className="w-3 h-3" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            {depth < 2 && ( // Allow max 3 levels
              <DropdownMenuItem
                className="text-[10px]"
                onClick={() => onAddSubcategory?.(node.id)}
              >
                <FolderPlus className="w-3 h-3 mr-2" />
                Add Subcategory
              </DropdownMenuItem>
            )}
            <DropdownMenuItem
              className="text-[10px]"
              onClick={() => onRename?.(node.id)}
            >
              <Edit className="w-3 h-3 mr-2" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-[10px] text-red-400"
              onClick={() => onDelete?.(node.id)}
            >
              <Trash2 className="w-3 h-3 mr-2" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Children */}
      {isExpanded && hasChildren && (
        <div className="relative">
          {/* Indent line */}
          <div
            className="absolute left-0 top-0 bottom-0 w-px bg-sidebar-border/30"
            style={{ left: paddingLeft + 7 }}
          />
          {node.children.map(child => (
            <TreeNode
              key={child.id}
              node={child}
              depth={depth + 1}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onSelect={onSelect}
              onToggle={onToggle}
              onAddSubcategory={onAddSubcategory}
              onRename={onRename}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </>
  );
}

export function CategoryTree({
  categories,
  tools,
  selectedCategoryId,
  onSelectCategory,
  onCreateCategory,
  onRenameCategory,
  onDeleteCategory,
  onMoveCategory,
  className,
}: CategoryTreeProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<'create' | 'rename'>('create');
  const [dialogParentId, setDialogParentId] = useState<string | null>(null);
  const [dialogCategoryId, setDialogCategoryId] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const tree = useMemo(
    () => buildCategoryTree(categories, tools),
    [categories, tools]
  );

  const handleToggle = useCallback((id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const handleAddSubcategory = useCallback((parentId: string) => {
    setDialogMode('create');
    setDialogParentId(parentId);
    setInputValue('');
    setDialogOpen(true);
  }, []);

  const handleRename = useCallback((categoryId: string) => {
    const category = categories.find(c => c.id === categoryId);
    if (category) {
      setDialogMode('rename');
      setDialogCategoryId(categoryId);
      setInputValue(category.name);
      setDialogOpen(true);
    }
  }, [categories]);

  const handleDelete = useCallback((categoryId: string) => {
    if (confirm('Are you sure you want to delete this category? Tools in this category will become uncategorized.')) {
      onDeleteCategory?.(categoryId);
    }
  }, [onDeleteCategory]);

  const handleDialogSubmit = useCallback(() => {
    if (!inputValue.trim()) return;

    if (dialogMode === 'create') {
      onCreateCategory?.(inputValue.trim(), dialogParentId);
    } else if (dialogMode === 'rename' && dialogCategoryId) {
      onRenameCategory?.(dialogCategoryId, inputValue.trim());
    }

    setDialogOpen(false);
    setInputValue('');
  }, [dialogMode, inputValue, dialogParentId, dialogCategoryId, onCreateCategory, onRenameCategory]);

  const handleAddRootCategory = useCallback(() => {
    setDialogMode('create');
    setDialogParentId(null);
    setInputValue('');
    setDialogOpen(true);
  }, []);

  // Calculate total tool count
  const totalToolCount = Object.keys(tools).length;

  return (
    <div className={cn("flex flex-col", className)}>
      {/* All Tools */}
      <div
        className={cn(
          "flex items-center gap-1.5 py-1 px-2 cursor-pointer transition-all duration-100",
          "text-[11px] leading-[1.4] font-normal",
          "hover:bg-sidebar-accent/50",
          selectedCategoryId === null && "bg-sidebar-accent text-white font-medium"
        )}
        onClick={() => onSelectCategory(null)}
      >
        <Folder className="w-3.5 h-3.5 text-sidebar-foreground/60" />
        <span className="flex-1">All Tools</span>
        <span className={cn(
          "text-[9px] px-1.5 py-0.5 rounded-full",
          selectedCategoryId === null ? "bg-white/20" : "bg-sidebar-foreground/10"
        )}>
          {totalToolCount}
        </span>
      </div>

      {/* Category tree */}
      {tree.map(node => (
        <TreeNode
          key={node.id}
          node={node}
          depth={0}
          selectedId={selectedCategoryId}
          expandedIds={expandedIds}
          onSelect={onSelectCategory}
          onToggle={handleToggle}
          onAddSubcategory={handleAddSubcategory}
          onRename={handleRename}
          onDelete={handleDelete}
        />
      ))}

      {/* Add Category button */}
      <button
        className={cn(
          "flex items-center gap-1.5 py-1 px-2 mt-1 cursor-pointer transition-all duration-100",
          "text-[11px] leading-[1.4] font-normal text-sidebar-foreground/60",
          "hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
        )}
        onClick={handleAddRootCategory}
      >
        <Plus className="w-3.5 h-3.5" />
        <span>Add Category</span>
      </button>

      {/* Dialog for create/rename */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-[350px] bg-card">
          <DialogHeader>
            <DialogTitle className="text-sm">
              {dialogMode === 'create' ? 'New Category' : 'Rename Category'}
            </DialogTitle>
          </DialogHeader>
          <Input
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Category name..."
            className="text-sm"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleDialogSubmit();
              }
            }}
          />
          <DialogFooter>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleDialogSubmit}
              disabled={!inputValue.trim()}
            >
              {dialogMode === 'create' ? 'Create' : 'Rename'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
