import React, { useState, useCallback } from 'react';
import { Tool, getTypeColor, getTagColor, statusColors } from '@/lib/data';
import { useApp } from '@/lib/store';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { format, formatDistanceToNow } from 'date-fns';
import {
  X,
  ExternalLink,
  Star,
  Copy,
  GitCompare,
  MoreHorizontal,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  Calendar,
  Clock,
  User,
  Hash,
  Edit,
  Trash2,
  FolderInput,
  Check,
  ArrowRight,
  Edit3,
  Pin,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, TooltipContent, TooltipTrigger, TooltipProvider } from '@/components/ui/tooltip';
import './ToolDetailCard.css';

// Type badge component
function TypeBadge({ type, size = 'normal' }: { type: string; size?: 'small' | 'normal' }) {
  const typeColor = getTypeColor(type);
  return (
    <span
      className={cn(
        "gum-badge type-badge font-bold uppercase",
        size === 'small' && "text-[9px] px-2 py-0.5"
      )}
      style={{ backgroundColor: typeColor.bg, color: typeColor.text }}
    >
      {type}
    </span>
  );
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusColor = statusColors[status] || { bg: '#f1f5f9', text: '#475569' };
  const statusLabel = status === 'active' ? 'Verified' : status === 'beta' ? 'Modified' : status;
  return (
    <span
      className="gum-badge status-badge font-semibold"
      style={{ backgroundColor: statusColor.bg, color: statusColor.text }}
    >
      {statusLabel}
    </span>
  );
}

// Star rating component
function StarRating({
  value,
  onChange,
  editable = false,
  size = 'normal'
}: {
  value: number;
  onChange?: (rating: number) => void;
  editable?: boolean;
  size?: 'small' | 'normal';
}) {
  const [hoverValue, setHoverValue] = useState(0);
  const stars = Math.ceil((value || 50) / 20);

  return (
    <div className={cn("star-rating", size === 'small' && "text-sm")}>
      {[1, 2, 3, 4, 5].map((star) => (
        <span
          key={star}
          className={cn(
            "star-rating-star cursor-default",
            editable && "cursor-pointer",
            (hoverValue || stars) >= star ? "filled" : ""
          )}
          onMouseEnter={() => editable && setHoverValue(star)}
          onMouseLeave={() => editable && setHoverValue(0)}
          onClick={() => editable && onChange?.(star * 20)}
        >
          ★
        </span>
      ))}
    </div>
  );
}

// Get source domain from URL
const getSourceDomain = (url: string): string => {
  try {
    return new URL(url).hostname.replace('www.', '');
  } catch {
    return url;
  }
};

// Similar tools helper
interface SimilarTool {
  id: string;
  name: string;
  reason: string;
}

const getSimilarTools = (tool: Tool, allTools: Record<string, Tool>): SimilarTool[] => {
  return Object.values(allTools)
    .filter(t => t.id !== tool.id && t.type === tool.type)
    .slice(0, 4)
    .map(t => ({
      id: t.id,
      name: t.name,
      reason: t.type === tool.type ? 'same type' : 'similar tags',
    }));
};

export interface ToolDetailCardProps {
  tool: Tool | null;
  isOpen: boolean;
  onClose: () => void;
}

export function ToolDetailCard({ tool, isOpen, onClose }: ToolDetailCardProps) {
  const { state, dispatch, apiMutations } = useApp();
  const [isMetadataExpanded, setIsMetadataExpanded] = useState(false);
  const [localNotes, setLocalNotes] = useState(tool?.notes || '');
  const [activeTab, setActiveTab] = useState('overview');
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);

  // Handle opening tool in new tab
  const handleOpenTool = useCallback(() => {
    if (tool) {
      window.open(tool.url, '_blank', 'noopener,noreferrer');
    }
  }, [tool]);

  // Handle copying link to clipboard
  const handleCopyLink = useCallback(async () => {
    if (tool) {
      try {
        await navigator.clipboard.writeText(tool.url);
        toast({ title: 'Copied', description: 'URL copied to clipboard.' });
      } catch (err) {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to copy link' });
      }
    }
  }, [tool]);

  // Handle compare
  const handleCompare = useCallback(() => {
    if (tool) {
      dispatch({ type: 'ADD_TO_COMPARE', payload: { id: tool.id } });
      dispatch({ type: 'OPEN_COMPARE_DRAWER' });
    }
  }, [tool, dispatch]);

  // Handle pin toggle
  const handleTogglePin = useCallback(async () => {
    if (tool) {
      try {
        await apiMutations.updateTool(tool.id, { isPinned: !tool.isPinned });
        toast({
          title: tool.isPinned ? 'Unpinned' : 'Pinned',
          description: `${tool.name} ${tool.isPinned ? 'removed from' : 'added to'} favorites.`,
        });
      } catch {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to update tool.' });
      }
    }
  }, [tool, apiMutations]);

  // Handle notes blur (auto-save)
  const handleNotesBlur = useCallback(async () => {
    if (tool && localNotes !== tool.notes) {
      try {
        await apiMutations.updateTool(tool.id, { notes: localNotes });
        toast({ title: 'Saved', description: 'Notes updated.' });
      } catch {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to save notes.' });
      }
    }
  }, [localNotes, tool, apiMutations]);

  // Handle rating change
  const handleRatingChange = useCallback(async (newRating: number) => {
    if (tool) {
      try {
        await apiMutations.updateTool(tool.id, { usage: newRating });
        toast({ title: 'Rating Updated', description: `${tool.name} rated ${newRating / 20} stars.` });
      } catch {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to update rating.' });
      }
    }
  }, [tool, apiMutations]);

  // Handle delete
  const handleDelete = useCallback(async () => {
    if (tool && confirm(`Delete "${tool.name}"?`)) {
      try {
        await apiMutations.deleteTool(tool.id);
        toast({ title: 'Deleted', description: `${tool.name} has been removed.` });
        onClose();
      } catch {
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to delete tool.' });
      }
    }
  }, [tool, apiMutations, onClose]);

  // Update local notes when tool changes
  React.useEffect(() => {
    if (tool) {
      setLocalNotes(tool.notes || '');
    }
  }, [tool]);

  if (!isOpen || !tool) return null;

  const similarTools = getSimilarTools(tool, state.tools);
  const typeColor = getTypeColor(tool.type);
  const description = tool.whatItIs || tool.summary;
  const shouldTruncate = description.length > 200;

  return (
    <TooltipProvider>
      <div className={cn("tool-detail-overlay", isOpen && "open")}>
        <div
          className="tool-detail-backdrop"
          onClick={onClose}
          aria-hidden="true"
        />
        <aside
          className={cn("tool-detail-card", isOpen ? "slide-in" : "slide-out")}
          role="complementary"
          aria-label={`Details for ${tool.name}`}
        >
          {/* Header */}
          <header className="card-header" style={{ backgroundColor: `hsl(var(--primary))` }}>
            {/* Top Row: Badges + Actions */}
            <div className="card-header-top">
              <div className="card-header-badges">
                <TypeBadge type={tool.type} />
                {tool.status === 'active' && <StatusBadge status="active" />}
              </div>
              <div className="card-header-actions">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className="gum-icon-btn"
                      onClick={handleTogglePin}
                      aria-label={tool.isPinned ? 'Unpin tool' : 'Pin tool'}
                    >
                      <Pin
                        size={18}
                        className={cn(tool.isPinned && "fill-current")}
                      />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>{tool.isPinned ? 'Unpin' : 'Pin to sidebar'}</TooltipContent>
                </Tooltip>
                <button
                  className="gum-icon-btn"
                  onClick={onClose}
                  aria-label="Close panel"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Title */}
            <h2 className="card-header-title">{tool.name}</h2>

            {/* Source Link */}
            <a
              href={tool.url}
              target="_blank"
              rel="noopener noreferrer"
              className="card-header-source"
            >
              {tool.icon && <span className="card-header-favicon">{tool.icon}</span>}
              <span>{getSourceDomain(tool.url)}</span>
              <ExternalLink size={14} />
            </a>

            {/* Rating */}
            <div className="card-header-rating">
              <StarRating
                value={tool.usage || 50}
                onChange={handleRatingChange}
                editable
              />
            </div>
          </header>

          {/* Scrollable Content */}
          <div className="tool-detail-content thin-scrollbar">
            {/* Quick Actions */}
            <div className="quick-actions">
              <button
                className="gum-btn gum-btn-primary quick-action-btn"
                onClick={handleOpenTool}
              >
                <span>Open Tool</span>
                <ArrowRight size={16} />
              </button>

              <button
                className="gum-btn quick-action-btn"
                onClick={handleCompare}
              >
                <GitCompare size={16} />
                <span>Compare</span>
              </button>

              <button
                className="gum-btn quick-action-btn"
                onClick={handleCopyLink}
              >
                <Copy size={16} />
                <span>Copy</span>
              </button>

              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    className="gum-btn gum-btn-icon quick-action-btn"
                    onClick={handleTogglePin}
                    aria-label="Pin tool"
                  >
                    <Pin size={16} className={cn(tool.isPinned && "fill-current")} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>Pin to sidebar</TooltipContent>
              </Tooltip>
            </div>

            {/* Tabs */}
            <Tabs defaultValue="overview" className="card-tabs">
              <TabsList className="card-tabs-list">
                <TabsTrigger value="overview" className="card-tab">Overview</TabsTrigger>
                <TabsTrigger value="notes" className="card-tab">Notes</TabsTrigger>
                <TabsTrigger value="history" className="card-tab">History</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="card-tabs-content">
                {/* What It Is */}
                <section className="card-section">
                  <h3 className="card-section-header">
                    <span>What It Is</span>
                    {shouldTruncate && (
                      <button
                        className="card-section-toggle"
                        onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                        aria-expanded={isDescriptionExpanded}
                      >
                        {isDescriptionExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    )}
                  </h3>
                  <p className="card-section-text">
                    {shouldTruncate && !isDescriptionExpanded
                      ? `${description.slice(0, 200)}...`
                      : description}
                  </p>
                </section>

                {/* Best For */}
                {tool.bestFor && tool.bestFor.length > 0 && (
                  <section className="card-section">
                    <h3 className="card-section-header">
                      <span className="header-dot pink" />
                      <span>Best For</span>
                    </h3>
                    <ul className="best-for-list">
                      {tool.bestFor.map((item, index) => (
                        <li key={index} className="best-for-item">
                          <span className="best-for-bullet" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Capabilities */}
                {tool.capabilities && tool.capabilities.length > 0 && (
                  <section className="card-section">
                    <h3 className="card-section-header">Capabilities</h3>
                    <div className="capabilities-grid">
                      {tool.capabilities.map((cap, idx) => (
                        <div key={idx} className="capability-chip supported">
                          <Check size={12} />
                          <span>{cap}</span>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {/* Limitations / Constraints */}
                {tool.constraints && tool.constraints.length > 0 && (
                  <section className="card-section limitations-section">
                    <h3 className="card-section-header">
                      <AlertTriangle size={16} className="warning-icon" />
                      <span>Watch Out</span>
                    </h3>
                    <ul className="limitations-list">
                      {tool.constraints.map((constraint, idx) => (
                        <li key={idx} className="limitation-item warning">
                          <AlertTriangle size={14} />
                          <span>{constraint}</span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                {/* Tags Section */}
                <section className="card-section">
                  <h3 className="card-section-header">Tags Section</h3>

                  {/* Tags */}
                  {tool.tags && tool.tags.length > 0 && (
                    <div className="tags-container">
                      {tool.tags.map((tag) => {
                        const tagColor = getTagColor(tag);
                        return (
                          <button
                            key={tag}
                            className="gum-badge tag-pill"
                            style={{ backgroundColor: tagColor.bg, color: tagColor.text }}
                            onClick={() => dispatch({ type: 'ADD_TAG_FILTER', payload: { tag } })}
                          >
                            #{tag}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Similar Tools */}
                {similarTools.length > 0 && (
                  <section className="card-section">
                    <h3 className="card-section-header">Similar Tools</h3>
                    <ul className="similar-tools-list">
                      {similarTools.map((similarTool) => (
                        <li key={similarTool.id} className="similar-tool-item">
                          <button
                            className="similar-tool-link"
                            onClick={() => dispatch({ type: 'SELECT_TOOL', payload: { id: similarTool.id } })}
                          >
                            <ArrowRight size={14} />
                            <span className="similar-tool-name">{similarTool.name}</span>
                            <span className="similar-tool-reason">({similarTool.reason})</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    {similarTools.length > 1 && (
                      <button
                        className="compare-all-btn"
                        onClick={() => {
                          dispatch({ type: 'SET_COMPARE_TOOLS', payload: { ids: [tool.id, ...similarTools.map(t => t.id)] } });
                          dispatch({ type: 'OPEN_COMPARE_DRAWER' });
                        }}
                      >
                        <GitCompare size={14} />
                        <span>Compare All</span>
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </section>
                )}

                {/* Metadata (Collapsible) */}
                <section className="card-section metadata-section">
                  <button
                    className="metadata-toggle"
                    onClick={() => setIsMetadataExpanded(!isMetadataExpanded)}
                    aria-expanded={isMetadataExpanded}
                  >
                    {isMetadataExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    <span>Metadata</span>
                  </button>

                  {isMetadataExpanded && (
                    <div className="metadata-content">
                      <div className="metadata-item">
                        <Calendar size={12} />
                        <span className="metadata-label">Added:</span>
                        <span className="metadata-value">
                          {format(new Date(tool.createdAt), 'MMM d, yyyy')}
                        </span>
                      </div>
                      <div className="metadata-item">
                        <Clock size={12} />
                        <span className="metadata-label">Modified:</span>
                        <span className="metadata-value">
                          {formatDistanceToNow(new Date(tool.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <div className="metadata-item">
                        <Hash size={12} />
                        <span className="metadata-label">ID:</span>
                        <span className="metadata-value mono">{tool.id}</span>
                      </div>
                    </div>
                  )}
                </section>
              </TabsContent>

              <TabsContent value="notes" className="card-tabs-content">
                {/* My Notes */}
                <section className="card-section my-notes-section">
                  <h3 className="card-section-header">
                    <span>My Notes</span>
                    <Edit3 size={14} className="edit-icon" />
                  </h3>
                  <textarea
                    className="gum-textarea notes-textarea"
                    value={localNotes}
                    onChange={(e) => setLocalNotes(e.target.value)}
                    onBlur={handleNotesBlur}
                    placeholder="Add your notes, usage tips, prompt templates..."
                    rows={8}
                  />
                </section>
              </TabsContent>

              <TabsContent value="history" className="card-tabs-content">
                <section className="card-section">
                  <h3 className="card-section-header">Activity History</h3>
                  <div className="history-empty">
                    <p>No history available yet.</p>
                    <p className="text-muted-foreground text-xs mt-1">
                      Future updates will be tracked here.
                    </p>
                  </div>
                </section>
              </TabsContent>
            </Tabs>
          </div>

          {/* Footer Actions */}
          <footer className="card-footer">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="gum-btn gum-btn-icon footer-action"
                  onClick={() => {/* Duplicate tool */}}
                  title="Duplicate"
                >
                  <Copy size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent>Duplicate</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="gum-btn gum-btn-icon footer-action"
                  onClick={() => {/* Edit tool */}}
                  title="Edit"
                >
                  <Edit size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent>Edit</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="gum-btn gum-btn-icon footer-action"
                  onClick={() => {/* Move to folder */}}
                  title="Move to folder"
                >
                  <FolderInput size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent>Move to folder</TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="gum-btn gum-btn-icon gum-btn-danger footer-action"
                  onClick={handleDelete}
                  title="Delete"
                >
                  <Trash2 size={16} />
                </button>
              </TooltipTrigger>
              <TooltipContent>Delete</TooltipContent>
            </Tooltip>
          </footer>
        </aside>
      </div>
    </TooltipProvider>
  );
}

export default ToolDetailCard;
