import React, { useState, useMemo, useCallback } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Check,
  Plus,
  Home,
} from 'lucide-react';
import { Category } from '@/lib/data';

interface CategoryNode {
  id: string;
  name: string;
  icon?: string;
  parentId: string | null;
  children: CategoryNode[];
  depth: number;
}

interface CategoryPickerProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelect: (categoryId: string) => void;
  onCreateCategory?: (name: string, parentId: string | null) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

// Build tree from flat categories
function buildCategoryTree(categories: Category[]): CategoryNode[] {
  const categoryMap = new Map<string, CategoryNode>();

  // First pass: create all nodes
  categories.forEach(cat => {
    categoryMap.set(cat.id, {
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      parentId: cat.parentId || null,
      children: [],
      depth: 0,
    });
  });

  // Second pass: build tree structure
  const rootNodes: CategoryNode[] = [];

  categories.forEach(cat => {
    const node = categoryMap.get(cat.id)!;
    if (cat.parentId && categoryMap.has(cat.parentId)) {
      const parent = categoryMap.get(cat.parentId)!;
      parent.children.push(node);
      node.depth = parent.depth + 1;
    } else {
      rootNodes.push(node);
    }
  });

  // Sort children by name
  const sortNodes = (nodes: CategoryNode[]) => {
    nodes.sort((a, b) => a.name.localeCompare(b.name));
    nodes.forEach(node => sortNodes(node.children));
  };
  sortNodes(rootNodes);

  return rootNodes;
}

// Get breadcrumb path for a category
function getCategoryPath(categories: Category[], categoryId: string): Category[] {
  const path: Category[] = [];
  let current = categories.find(c => c.id === categoryId);

  while (current) {
    path.unshift(current);
    current = current.parentId ? categories.find(c => c.id === current!.parentId) : undefined;
  }

  return path;
}

interface TreeNodeProps {
  node: CategoryNode;
  selectedId: string | null;
  expandedIds: Set<string>;
  onSelect: (id: string) => void;
  onToggle: (id: string) => void;
}

function TreeNode({
  node,
  selectedId,
  expandedIds,
  onSelect,
  onToggle,
}: TreeNodeProps) {
  const isExpanded = expandedIds.has(node.id);
  const isSelected = selectedId === node.id;
  const hasChildren = node.children.length > 0;
  const paddingLeft = 8 + node.depth * 16;

  return (
    <>
      <div
        className={cn(
          "flex items-center gap-1.5 py-1.5 pr-2 cursor-pointer transition-colors",
          "text-[12px] leading-[1.4] rounded-sm",
          "hover:bg-accent",
          isSelected && "bg-primary text-primary-foreground"
        )}
        style={{ paddingLeft }}
        onClick={() => onSelect(node.id)}
      >
        {/* Expand/collapse button */}
        <button
          className={cn(
            "w-4 h-4 flex items-center justify-center flex-shrink-0",
            "hover:bg-foreground/10 rounded",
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
          <FolderOpen className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" />
        ) : (
          <Folder className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
        )}

        {/* Category name */}
        <span className="truncate flex-1">{node.name}</span>

        {/* Selected check */}
        {isSelected && (
          <Check className="w-3.5 h-3.5 flex-shrink-0" />
        )}
      </div>

      {/* Children */}
      {isExpanded && hasChildren && (
        <div>
          {node.children.map(child => (
            <TreeNode
              key={child.id}
              node={child}
              selectedId={selectedId}
              expandedIds={expandedIds}
              onSelect={onSelect}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </>
  );
}

export function CategoryPicker({
  categories,
  selectedCategoryId,
  onSelect,
  onCreateCategory,
  placeholder = "Select category...",
  className,
  disabled = false,
}: CategoryPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  const tree = useMemo(() => buildCategoryTree(categories), [categories]);

  const selectedCategory = useMemo(
    () => categories.find(c => c.id === selectedCategoryId),
    [categories, selectedCategoryId]
  );

  const breadcrumb = useMemo(
    () => selectedCategoryId ? getCategoryPath(categories, selectedCategoryId) : [],
    [categories, selectedCategoryId]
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

  const handleSelect = useCallback((id: string) => {
    onSelect(id);
    setIsOpen(false);
  }, [onSelect]);

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={isOpen}
          disabled={disabled}
          className={cn(
            "w-full justify-between font-normal",
            !selectedCategory && "text-muted-foreground",
            className
          )}
        >
          {selectedCategory ? (
            <div className="flex items-center gap-1.5 truncate">
              {/* Breadcrumb display */}
              {breadcrumb.length > 2 ? (
                <>
                  <span className="text-muted-foreground">...</span>
                  <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  <span className="truncate">{breadcrumb[breadcrumb.length - 2]?.name}</span>
                  <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  <span className="truncate font-medium">{selectedCategory.name}</span>
                </>
              ) : breadcrumb.length === 2 ? (
                <>
                  <span className="truncate">{breadcrumb[0].name}</span>
                  <ChevronRight className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  <span className="truncate font-medium">{selectedCategory.name}</span>
                </>
              ) : (
                <span className="truncate">{selectedCategory.name}</span>
              )}
            </div>
          ) : (
            <span>{placeholder}</span>
          )}
          <Folder className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[280px] p-2" align="start">
        {/* Quick create option */}
        {onCreateCategory && (
          <button
            className={cn(
              "flex items-center gap-2 w-full py-1.5 px-2 mb-1",
              "text-[12px] text-muted-foreground rounded-sm",
              "hover:bg-accent hover:text-accent-foreground transition-colors"
            )}
            onClick={() => {
              const name = prompt("Enter new category name:");
              if (name) {
                onCreateCategory(name, null);
              }
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create new category</span>
          </button>
        )}

        {/* Category tree */}
        <div className="max-h-[280px] overflow-y-auto">
          {tree.length === 0 ? (
            <div className="py-4 text-center text-[12px] text-muted-foreground">
              No categories yet
            </div>
          ) : (
            tree.map(node => (
              <TreeNode
                key={node.id}
                node={node}
                selectedId={selectedCategoryId}
                expandedIds={expandedIds}
                onSelect={handleSelect}
                onToggle={handleToggle}
              />
            ))
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}

// Compact version for inline use
export function CategoryBreadcrumb({
  categories,
  categoryId,
  className,
}: {
  categories: Category[];
  categoryId: string;
  className?: string;
}) {
  const path = useMemo(
    () => getCategoryPath(categories, categoryId),
    [categories, categoryId]
  );

  if (path.length === 0) return null;

  return (
    <div className={cn("flex items-center gap-1 text-[11px] text-muted-foreground", className)}>
      {path.length > 2 && (
        <>
          <span>...</span>
          <ChevronRight className="w-2.5 h-2.5" />
        </>
      )}
      {path.slice(-2).map((cat, index, arr) => (
        <React.Fragment key={cat.id}>
          <span className={cn(
            "truncate max-w-[80px]",
            index === arr.length - 1 && "text-foreground"
          )}>
            {cat.name}
          </span>
          {index < arr.length - 1 && (
            <ChevronRight className="w-2.5 h-2.5 flex-shrink-0" />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
