import React, { useMemo } from 'react';
import { useApp } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Tool, getTypeColor, getTagColor, getStatusColor } from '@/lib/data';
import {
  X,
  ExternalLink,
  Check,
  Minus,
  Star,
  AlertCircle,
  Zap,
  Target,
  Tag,
  Link2,
  Calendar,
  Activity,
  Shield,
  Layers,
  DollarSign,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

interface CompareDrawerProps {
  className?: string;
}

// Attribute row for comparison
interface AttributeRowProps {
  label: string;
  icon?: React.ReactNode;
  values: (string | React.ReactNode | null | undefined)[];
  highlightDifferences?: boolean;
}

function AttributeRow({ label, icon, values, highlightDifferences = true }: AttributeRowProps) {
  // Check if all values are the same (for highlighting differences)
  const allSame = highlightDifferences && values.every(v => {
    const first = values[0];
    if (typeof v === 'string' && typeof first === 'string') {
      return v === first;
    }
    return false;
  });

  return (
    <div className="grid gap-0" style={{ gridTemplateColumns: `120px repeat(${values.length}, 1fr)` }}>
      <div className="flex items-start gap-1.5 py-2 px-2 bg-muted/30 border-b border-r border-border/50">
        {icon && <span className="text-muted-foreground flex-shrink-0 mt-0.5">{icon}</span>}
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
      </div>
      {values.map((value, idx) => (
        <div
          key={idx}
          className={cn(
            "py-2 px-2 border-b border-border/50 text-[11px]",
            idx < values.length - 1 && "border-r",
            highlightDifferences && !allSame && value && "bg-primary/5"
          )}
        >
          {value || <span className="text-muted-foreground/50">—</span>}
        </div>
      ))}
    </div>
  );
}

// Array attribute row (for capabilities, tags, etc.)
interface ArrayAttributeRowProps {
  label: string;
  icon?: React.ReactNode;
  arrays: (string[] | undefined)[];
  colorFn?: (item: string) => { bg: string; text: string };
}

function ArrayAttributeRow({ label, icon, arrays, colorFn }: ArrayAttributeRowProps) {
  // Find common items across all arrays
  const allItems = arrays.flatMap(arr => arr || []);
  const uniqueItems = Array.from(new Set(allItems));
  const commonItems = uniqueItems.filter(item =>
    arrays.every(arr => arr?.includes(item))
  );

  return (
    <div className="grid gap-0" style={{ gridTemplateColumns: `120px repeat(${arrays.length}, 1fr)` }}>
      <div className="flex items-start gap-1.5 py-2 px-2 bg-muted/30 border-b border-r border-border/50">
        {icon && <span className="text-muted-foreground flex-shrink-0 mt-0.5">{icon}</span>}
        <span className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide">
          {label}
        </span>
      </div>
      {arrays.map((arr, idx) => (
        <div
          key={idx}
          className={cn(
            "py-2 px-2 border-b border-border/50",
            idx < arrays.length - 1 && "border-r"
          )}
        >
          {arr && arr.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {arr.map((item, i) => {
                const isCommon = commonItems.includes(item);
                const color = colorFn?.(item);
                return (
                  <span
                    key={i}
                    className={cn(
                      "text-[9px] px-1.5 py-0.5 rounded font-medium",
                      isCommon && "ring-1 ring-primary/30"
                    )}
                    style={color ? {
                      backgroundColor: color.bg,
                      color: color.text,
                    } : {
                      backgroundColor: 'hsl(var(--muted))',
                      color: 'hsl(var(--muted-foreground))',
                    }}
                  >
                    {item}
                  </span>
                );
              })}
            </div>
          ) : (
            <span className="text-[11px] text-muted-foreground/50">—</span>
          )}
        </div>
      ))}
    </div>
  );
}

// Tool header card
interface ToolHeaderProps {
  tool: Tool;
  onRemove: () => void;
}

function ToolHeader({ tool, onRemove }: ToolHeaderProps) {
  const typeColor = getTypeColor(tool.type);
  const statusColor = getStatusColor(tool.status);

  return (
    <div className="p-3 border-b border-border/50 bg-card">
      <div className="flex items-start justify-between gap-2 mb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-8 h-8 flex items-center justify-center rounded text-sm font-bold flex-shrink-0"
            style={{ backgroundColor: typeColor.bg, color: typeColor.text }}
          >
            {tool.icon || tool.name.substring(0, 2)}
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground truncate">
              {tool.name}
            </h3>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span
                className="text-[9px] font-semibold px-1.5 py-0.5 rounded uppercase"
                style={{ backgroundColor: typeColor.bg, color: typeColor.text }}
              >
                {tool.type}
              </span>
              <span
                className="text-[9px] px-1.5 py-0.5 rounded"
                style={{ backgroundColor: statusColor.bg, color: statusColor.text }}
              >
                {tool.status}
              </span>
            </div>
          </div>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 text-muted-foreground hover:text-foreground flex-shrink-0"
          onClick={onRemove}
        >
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
      <a
        href={tool.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1 text-[10px] text-primary hover:underline"
      >
        <ExternalLink className="w-3 h-3" />
        {new URL(tool.url).hostname}
      </a>
    </div>
  );
}

export function CompareDrawer({ className }: CompareDrawerProps) {
  const { state, dispatch } = useApp();
  const { compareToolIds, isCompareDrawerOpen, tools } = state;

  // Get the tools to compare
  const compareTools = useMemo(() => {
    return compareToolIds
      .map(id => tools[id])
      .filter((t): t is Tool => !!t);
  }, [compareToolIds, tools]);

  const handleRemoveTool = (id: string) => {
    dispatch({ type: 'REMOVE_FROM_COMPARE', payload: { id } });
  };

  const handleClose = () => {
    dispatch({ type: 'CLOSE_COMPARE_DRAWER' });
  };

  const handleClear = () => {
    dispatch({ type: 'CLEAR_COMPARE' });
  };

  if (compareTools.length === 0) {
    return null;
  }

  // Calculate comparison data
  const columnCount = compareTools.length;

  return (
    <Sheet open={isCompareDrawerOpen} onOpenChange={(open) => !open && handleClose()}>
      <SheetContent
        side="right"
        className={cn(
          "w-full sm:max-w-[800px] lg:max-w-[1000px] p-0 bg-background",
          className
        )}
      >
        <SheetHeader className="px-4 py-3 border-b border-border bg-card">
          <div className="flex items-center justify-between">
            <SheetTitle className="text-sm font-semibold flex items-center gap-2">
              <Layers className="w-4 h-4 text-primary" />
              Compare Tools
              <span className="text-[10px] font-normal text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                {compareTools.length} of 4
              </span>
            </SheetTitle>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[10px] text-muted-foreground"
                onClick={handleClear}
              >
                Clear All
              </Button>
            </div>
          </div>
        </SheetHeader>

        <ScrollArea className="h-[calc(100vh-60px)]">
          {/* Tool Headers */}
          <div
            className="grid gap-0 sticky top-0 z-10 bg-background"
            style={{ gridTemplateColumns: `120px repeat(${columnCount}, 1fr)` }}
          >
            <div className="bg-muted/30 border-b border-r border-border/50" />
            {compareTools.map(tool => (
              <ToolHeader
                key={tool.id}
                tool={tool}
                onRemove={() => handleRemoveTool(tool.id)}
              />
            ))}
          </div>

          {/* Comparison Table */}
          <div className="pb-8">
            {/* Overview Section */}
            <div className="px-2 py-1.5 bg-muted/50 border-b border-border/50">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                Overview
              </span>
            </div>

            <AttributeRow
              label="What It Is"
              icon={<AlertCircle className="w-3 h-3" />}
              values={compareTools.map(t => (
                <span className="text-foreground/80">{t.whatItIs || t.summary}</span>
              ))}
              highlightDifferences={false}
            />

            <AttributeRow
              label="Usage"
              icon={<Activity className="w-3 h-3" />}
              values={compareTools.map(t => (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${t.usage || 0}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground">{t.usage || 0}%</span>
                </div>
              ))}
            />

            <AttributeRow
              label="Rating"
              icon={<Star className="w-3 h-3" />}
              values={compareTools.map(t => {
                const stars = Math.ceil((t.usage || 50) / 20);
                return (
                  <span className="text-yellow-500 tracking-[-1px]">
                    {'★'.repeat(Math.min(5, stars))}
                    {'☆'.repeat(5 - Math.min(5, stars))}
                  </span>
                );
              })}
            />

            <AttributeRow
              label="Pinned"
              icon={<Star className="w-3 h-3" />}
              values={compareTools.map(t => (
                t.isPinned ? (
                  <Check className="w-4 h-4 text-green-500" />
                ) : (
                  <Minus className="w-4 h-4 text-muted-foreground/50" />
                )
              ))}
            />

            {/* Capabilities Section */}
            <div className="px-2 py-1.5 bg-muted/50 border-b border-border/50 mt-2">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                Capabilities
              </span>
            </div>

            <ArrayAttributeRow
              label="Capabilities"
              icon={<Zap className="w-3 h-3" />}
              arrays={compareTools.map(t => t.capabilities)}
            />

            <ArrayAttributeRow
              label="Best For"
              icon={<Target className="w-3 h-3" />}
              arrays={compareTools.map(t => t.bestFor)}
            />

            <ArrayAttributeRow
              label="Constraints"
              icon={<Shield className="w-3 h-3" />}
              arrays={compareTools.map(t => t.constraints)}
            />

            {/* Metadata Section */}
            <div className="px-2 py-1.5 bg-muted/50 border-b border-border/50 mt-2">
              <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                Metadata
              </span>
            </div>

            <ArrayAttributeRow
              label="Tags"
              icon={<Tag className="w-3 h-3" />}
              arrays={compareTools.map(t => t.tags)}
              colorFn={getTagColor}
            />

            <AttributeRow
              label="Pricing"
              icon={<DollarSign className="w-3 h-3" />}
              values={compareTools.map(t => (
                <span className={cn(
                  "text-[10px] px-1.5 py-0.5 rounded font-medium",
                  t.pricingTier === 'free' && "bg-green-500/20 text-green-700",
                  t.pricingTier === 'freemium' && "bg-blue-500/20 text-blue-700",
                  t.pricingTier === 'paid' && "bg-amber-500/20 text-amber-700",
                  t.pricingTier === 'enterprise' && "bg-purple-500/20 text-purple-700",
                )}>
                  {t.pricingTier || 'unknown'}
                </span>
              ))}
            />

            <AttributeRow
              label="License"
              icon={<Shield className="w-3 h-3" />}
              values={compareTools.map(t => (
                <span className="text-foreground/70">
                  {t.licenseType || 'unknown'}
                </span>
              ))}
            />

            <AttributeRow
              label="Workflow"
              icon={<Layers className="w-3 h-3" />}
              values={compareTools.map(t => (
                <span className="text-foreground/70 capitalize">
                  {t.workflowPosition || 'any'}
                </span>
              ))}
            />

            <ArrayAttributeRow
              label="Integrations"
              icon={<Link2 className="w-3 h-3" />}
              arrays={compareTools.map(t => t.integrations)}
            />

            <AttributeRow
              label="Added"
              icon={<Calendar className="w-3 h-3" />}
              values={compareTools.map(t => (
                <span className="text-foreground/70">
                  {new Date(t.createdAt).toLocaleDateString()}
                </span>
              ))}
            />

            {/* Notes Section */}
            {compareTools.some(t => t.notes) && (
              <>
                <div className="px-2 py-1.5 bg-muted/50 border-b border-border/50 mt-2">
                  <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                    Notes
                  </span>
                </div>
                <AttributeRow
                  label="Notes"
                  values={compareTools.map(t => (
                    <span className="text-foreground/80 text-[10px] leading-relaxed">
                      {t.notes}
                    </span>
                  ))}
                  highlightDifferences={false}
                />
              </>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
