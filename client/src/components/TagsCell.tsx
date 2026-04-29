import { Tag } from 'lucide-react';
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from '@/components/ui/hover-card';

// Tag color palette with semantic meanings
const TAG_COLORS: Record<string, { bg: string; text: string }> = {
  // AI/ML Tags
  'llm': { bg: '#8B5CF6', text: '#FFFFFF' },
  'gpt': { bg: '#10B981', text: '#FFFFFF' },
  'claude': { bg: '#F59E0B', text: '#FFFFFF' },
  'diffusion': { bg: '#EC4899', text: '#FFFFFF' },
  'neural': { bg: '#6366F1', text: '#FFFFFF' },

  // Function Tags
  'automation': { bg: '#3B82F6', text: '#FFFFFF' },
  'productivity': { bg: '#14B8A6', text: '#FFFFFF' },
  'creative': { bg: '#F472B6', text: '#FFFFFF' },
  'research': { bg: '#A78BFA', text: '#FFFFFF' },
  'coding': { bg: '#22D3EE', text: '#000000' },

  // Status Tags
  'free': { bg: '#22C55E', text: '#FFFFFF' },
  'paid': { bg: '#EF4444', text: '#FFFFFF' },
  'freemium': { bg: '#F59E0B', text: '#000000' },
  'beta': { bg: '#8B5CF6', text: '#FFFFFF' },

  // Default
  'default': { bg: '#6B7280', text: '#FFFFFF' },
};

// Label color palette (distinct from tag colors)
const LABEL_COLORS: Record<string, { bg: string; text: string }> = {
  'priority': { bg: '#EF4444', text: '#FFFFFF' },
  'favorite': { bg: '#F59E0B', text: '#000000' },
  'review': { bg: '#8B5CF6', text: '#FFFFFF' },
  'archive': { bg: '#6B7280', text: '#FFFFFF' },
  'default': { bg: '#3B82F6', text: '#FFFFFF' },
};

function getTagColor(tag: string): { bg: string; text: string } {
  const lowerTag = tag.toLowerCase();
  return TAG_COLORS[lowerTag] || TAG_COLORS['default'];
}

function getLabelColor(label: string): { bg: string; text: string } {
  const lowerLabel = label.toLowerCase();
  for (const key of Object.keys(LABEL_COLORS)) {
    if (lowerLabel.includes(key)) {
      return LABEL_COLORS[key];
    }
  }
  return LABEL_COLORS['default'];
}

interface TagsCellProps {
  tags: string[];
  customLabels?: string[];
  maxVisible?: number;
}

export function TagsCell({ tags, customLabels = [], maxVisible = 2 }: TagsCellProps) {
  // Combine custom labels and tags, with labels first
  const allItems = [...customLabels, ...tags];
  const visibleItems = allItems.slice(0, maxVisible);
  const overflowItems = allItems.slice(maxVisible);
  const overflowCount = overflowItems.length;

  if (allItems.length === 0) {
    return (
      <span className="text-[10px] text-foreground/40 italic">No tags</span>
    );
  }

  return (
    <div className="flex items-center gap-1 overflow-hidden">
      {/* Visible items */}
      {visibleItems.map((item, index) => {
        const isLabel = index < customLabels.length;
        const color = isLabel ? getLabelColor(item) : getTagColor(item);

        return (
          <span
            key={`${isLabel ? 'label' : 'tag'}-${item}`}
            className="text-[9px] font-medium px-1.5 py-0.5 rounded truncate max-w-[80px] flex items-center gap-0.5"
            style={{
              backgroundColor: isLabel ? color.bg : `${color.bg}60`,
              color: color.text,
              border: isLabel ? 'none' : `1px solid ${color.text}25`,
            }}
            title={item}
          >
            {isLabel && <Tag className="w-2 h-2 flex-shrink-0" />}
            <span className="truncate">{item}</span>
          </span>
        );
      })}

      {/* Overflow badge with hover popover */}
      {overflowCount > 0 && (
        <HoverCard openDelay={200} closeDelay={100}>
          <HoverCardTrigger asChild>
            <span className="text-[9px] text-foreground/60 bg-foreground/5 px-1.5 py-0.5 rounded cursor-pointer hover:bg-foreground/10 hover:text-foreground transition-colors">
              +{overflowCount}
            </span>
          </HoverCardTrigger>
          <HoverCardContent
            className="w-auto max-w-[300px] p-2"
            side="top"
            align="start"
          >
            <div className="flex flex-wrap gap-1.5">
              {overflowItems.map((item, index) => {
                const isLabel = (index + maxVisible) < customLabels.length;
                const color = isLabel ? getLabelColor(item) : getTagColor(item);

                return (
                  <span
                    key={`overflow-${isLabel ? 'label' : 'tag'}-${item}`}
                    className="text-[10px] font-medium px-2 py-1 rounded flex items-center gap-1"
                    style={{
                      backgroundColor: isLabel ? color.bg : `${color.bg}60`,
                      color: color.text,
                      border: isLabel ? 'none' : `1px solid ${color.text}25`,
                    }}
                  >
                    {isLabel && <Tag className="w-2.5 h-2.5 flex-shrink-0" />}
                    {item}
                  </span>
                );
              })}
            </div>
          </HoverCardContent>
        </HoverCard>
      )}
    </div>
  );
}
