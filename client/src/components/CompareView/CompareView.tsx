import React, { useMemo, useState } from 'react';
import { useApp } from '@/lib/store';
import { cn } from '@/lib/utils';
import { Tool, getTypeColor, getTagColor, getStatusColor } from '@/lib/data';
import {
  X,
  ExternalLink,
  Star,
  Zap,
  Target,
  Tag,
  AlertTriangle,
  Calendar,
  Activity,
  Shield,
  Layers,
  DollarSign,
  ChevronDown,
  ChevronUp,
  Plus,
  CheckCircle2,
  XCircle,
  Minus,
  Link2,
  FileText,
  Clock,
  Maximize2,
  Minimize2,
} from 'lucide-react';
import './CompareView.css';

// ===========================================
// TYPES
// ===========================================
export interface CompareViewProps {
  className?: string;
}

interface CompareAttribute {
  key: string;
  label: string;
  icon: React.ReactNode;
  category: 'overview' | 'capabilities' | 'metadata';
  render: (tool: Tool) => React.ReactNode;
}

// ===========================================
// HELPER COMPONENTS
// ===========================================

// Star Rating Component
function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const stars = Math.round(rating / 20); // Convert 0-100 to 0-5
  const sizeClass = size === 'md' ? 'star-md' : 'star-sm';

  return (
    <div className="star-rating">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(
            sizeClass,
            star <= stars ? 'star-filled' : 'star-empty'
          )}
          fill={star <= stars ? 'currentColor' : 'none'}
        />
      ))}
    </div>
  );
}

// Usage Bar Component
function UsageBar({ usage }: { usage: number }) {
  return (
    <div className="compare-usage-bar">
      <div
        className="compare-usage-bar-fill"
        style={{ width: `${usage}%` }}
      />
      <span className="compare-usage-text">{usage}%</span>
    </div>
  );
}

// Compare Card Header
function CompareCardHeader({
  tool,
  onRemove
}: {
  tool: Tool;
  onRemove: () => void;
}) {
  const typeColor = getTypeColor(tool.type);
  const statusColor = getStatusColor(tool.status);

  return (
    <div
      className="compare-card-header"
      style={{ backgroundColor: typeColor.bg }}
    >
      <div className="compare-card-header-content">
        <div className="compare-card-icon" style={{ backgroundColor: typeColor.text, color: typeColor.bg }}>
          {tool.icon || tool.name.substring(0, 2)}
        </div>
        <div className="compare-card-title-section">
          <h3 className="compare-card-title">{tool.name}</h3>
          <div className="compare-card-badges">
            <span
              className="compare-badge compare-badge-type"
              style={{ backgroundColor: typeColor.text, color: typeColor.bg }}
            >
              {tool.type}
            </span>
            <span
              className="compare-badge compare-badge-status"
              style={{ backgroundColor: statusColor.bg, color: statusColor.text }}
            >
              {tool.status}
            </span>
          </div>
        </div>
        <button
          className="compare-card-remove"
          onClick={onRemove}
          aria-label="Remove from comparison"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <a
        href={tool.url}
        target="_blank"
        rel="noopener noreferrer"
        className="compare-card-link"
      >
        <ExternalLink className="w-3 h-3" />
        {new URL(tool.url).hostname}
      </a>
    </div>
  );
}

// Compare Matrix Row
function CompareMatrixRow({
  label,
  icon,
  values,
  highlightDifferences = true,
}: {
  label: string;
  icon: React.ReactNode;
  values: React.ReactNode[];
  highlightDifferences?: boolean;
}) {
  // Check if all string values are the same
  const stringValues = values.map(v =>
    typeof v === 'string' ? v : null
  );
  const allSame = highlightDifferences &&
    stringValues.every(v => v === stringValues[0]) &&
    stringValues[0] !== null;

  return (
    <div className="compare-matrix-row">
      <div className="compare-matrix-label">
        {icon}
        <span>{label}</span>
      </div>
      <div className="compare-matrix-values">
        {values.map((value, idx) => (
          <div
            key={idx}
            className={cn(
              "compare-matrix-cell",
              highlightDifferences && !allSame && value && "compare-cell-highlight"
            )}
          >
            {value || <span className="compare-cell-empty">—</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

// Compare Array Row (for capabilities, tags, etc.)
function CompareArrayRow({
  label,
  icon,
  arrays,
  colorFn,
}: {
  label: string;
  icon: React.ReactNode;
  arrays: (string[] | undefined)[];
  colorFn?: (item: string) => { bg: string; text: string };
}) {
  // Find common items across all arrays
  const allItems = arrays.flatMap(arr => arr || []);
  const uniqueItems = Array.from(new Set(allItems));
  const commonItems = uniqueItems.filter(item =>
    arrays.every(arr => arr?.includes(item))
  );

  return (
    <div className="compare-matrix-row">
      <div className="compare-matrix-label">
        {icon}
        <span>{label}</span>
      </div>
      <div className="compare-matrix-values">
        {arrays.map((arr, idx) => (
          <div key={idx} className="compare-matrix-cell">
            {arr && arr.length > 0 ? (
              <div className="compare-tags-container">
                {arr.map((item, i) => {
                  const isCommon = commonItems.includes(item);
                  const color = colorFn?.(item);
                  return (
                    <span
                      key={i}
                      className={cn(
                        "compare-tag",
                        isCommon && "compare-tag-common"
                      )}
                      style={color ? {
                        backgroundColor: color.bg,
                        color: color.text,
                      } : undefined}
                    >
                      {item}
                    </span>
                  );
                })}
              </div>
            ) : (
              <span className="compare-cell-empty">—</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// Capability Check Row
function CapabilityCheckRow({
  capability,
  tools,
}: {
  capability: string;
  tools: Tool[];
}) {
  return (
    <div className="compare-matrix-row compare-capability-row">
      <div className="compare-matrix-label compare-capability-label">
        <Zap className="w-3 h-3" />
        <span>{capability}</span>
      </div>
      <div className="compare-matrix-values">
        {tools.map((tool, idx) => {
          const hasCapability = tool.capabilities?.includes(capability);
          return (
            <div key={idx} className="compare-matrix-cell compare-capability-cell">
              {hasCapability ? (
                <CheckCircle2 className="w-4 h-4 compare-check-yes" />
              ) : (
                <XCircle className="w-4 h-4 compare-check-no" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================
// MAIN COMPONENT
// ===========================================
export function CompareView({ className }: CompareViewProps) {
  const { state, dispatch } = useApp();
  const { compareToolIds, isCompareDrawerOpen, tools } = state;
  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({
    overview: true,
    capabilities: true,
    metadata: true,
  });
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Get the tools to compare
  const compareTools = useMemo(() => {
    return compareToolIds
      .map(id => tools[id])
      .filter((t): t is Tool => !!t);
  }, [compareToolIds, tools]);

  // Get all unique capabilities across all tools
  const allCapabilities = useMemo(() => {
    const caps = new Set<string>();
    compareTools.forEach(tool => {
      tool.capabilities?.forEach(cap => caps.add(cap));
    });
    return Array.from(caps).sort();
  }, [compareTools]);

  // Event handlers
  const handleRemoveTool = (id: string) => {
    dispatch({ type: 'REMOVE_FROM_COMPARE', payload: { id } });
  };

  const handleClose = () => {
    dispatch({ type: 'CLOSE_COMPARE_DRAWER' });
  };

  const handleClear = () => {
    dispatch({ type: 'CLEAR_COMPARE' });
  };

  const toggleSection = (section: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const toggleFullscreen = () => {
    setIsFullscreen(prev => !prev);
  };

  // Don't render if no tools or drawer is closed
  if (!isCompareDrawerOpen || compareTools.length === 0) {
    return null;
  }

  return (
    <div className={cn("compare-view-overlay", className)}>
      <div className="compare-view-backdrop" onClick={handleClose} />
      <div className={cn("compare-view-panel", isFullscreen && "compare-view-fullscreen")}>
        {/* Header */}
        <div className="compare-view-header">
          <div className="compare-view-header-left">
            <Layers className="w-5 h-5 compare-header-icon" />
            <h2 className="compare-view-title">Compare Tools</h2>
            <span className="compare-view-count">{compareTools.length} of 4</span>
          </div>
          <div className="compare-view-header-right">
            <button
              className="compare-header-btn"
              onClick={toggleFullscreen}
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              {isFullscreen ? (
                <Minimize2 className="w-4 h-4" />
              ) : (
                <Maximize2 className="w-4 h-4" />
              )}
            </button>
            <button
              className="compare-header-btn compare-header-btn-text"
              onClick={handleClear}
            >
              Clear All
            </button>
            <button
              className="compare-header-btn compare-close-btn"
              onClick={handleClose}
              aria-label="Close comparison"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tool Cards */}
        <div className="compare-cards-container">
          <div className="compare-cards-scroll">
            <div className="compare-cards-grid" style={{ gridTemplateColumns: `repeat(${compareTools.length}, minmax(200px, 1fr))` }}>
              {compareTools.map(tool => (
                <CompareCardHeader
                  key={tool.id}
                  tool={tool}
                  onRemove={() => handleRemoveTool(tool.id)}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Comparison Matrix */}
        <div className="compare-matrix-container">
          <div className="compare-matrix-scroll">
            {/* Overview Section */}
            <div className="compare-section">
              <button
                className="compare-section-header"
                onClick={() => toggleSection('overview')}
              >
                <span className="compare-section-title">Overview</span>
                {expandedSections.overview ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {expandedSections.overview && (
                <div className="compare-section-content">
                  <CompareMatrixRow
                    label="Description"
                    icon={<FileText className="w-3 h-3" />}
                    values={compareTools.map(t => (
                      <span className="compare-description">{t.whatItIs || t.summary}</span>
                    ))}
                    highlightDifferences={false}
                  />
                  <CompareMatrixRow
                    label="Usage"
                    icon={<Activity className="w-3 h-3" />}
                    values={compareTools.map(t => (
                      <UsageBar usage={t.usage || 0} />
                    ))}
                  />
                  <CompareMatrixRow
                    label="Rating"
                    icon={<Star className="w-3 h-3" />}
                    values={compareTools.map(t => (
                      <StarRating rating={t.usage || 50} />
                    ))}
                  />
                  <CompareArrayRow
                    label="Best For"
                    icon={<Target className="w-3 h-3" />}
                    arrays={compareTools.map(t => t.bestFor)}
                  />
                </div>
              )}
            </div>

            {/* Capabilities Section */}
            <div className="compare-section">
              <button
                className="compare-section-header"
                onClick={() => toggleSection('capabilities')}
              >
                <span className="compare-section-title">Capabilities Matrix</span>
                {expandedSections.capabilities ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {expandedSections.capabilities && (
                <div className="compare-section-content">
                  {allCapabilities.length > 0 ? (
                    allCapabilities.map(capability => (
                      <CapabilityCheckRow
                        key={capability}
                        capability={capability}
                        tools={compareTools}
                      />
                    ))
                  ) : (
                    <div className="compare-empty-capabilities">
                      <Zap className="w-6 h-6" />
                      <span>No capabilities defined</span>
                    </div>
                  )}

                  {/* Constraints/Limitations */}
                  <div className="compare-constraints-divider">
                    <AlertTriangle className="w-3 h-3" />
                    <span>Limitations</span>
                  </div>
                  <CompareArrayRow
                    label="Constraints"
                    icon={<Shield className="w-3 h-3" />}
                    arrays={compareTools.map(t => t.constraints)}
                  />
                </div>
              )}
            </div>

            {/* Metadata Section */}
            <div className="compare-section">
              <button
                className="compare-section-header"
                onClick={() => toggleSection('metadata')}
              >
                <span className="compare-section-title">Metadata</span>
                {expandedSections.metadata ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>
              {expandedSections.metadata && (
                <div className="compare-section-content">
                  <CompareArrayRow
                    label="Tags"
                    icon={<Tag className="w-3 h-3" />}
                    arrays={compareTools.map(t => t.tags)}
                    colorFn={getTagColor}
                  />
                  <CompareMatrixRow
                    label="Pricing"
                    icon={<DollarSign className="w-3 h-3" />}
                    values={compareTools.map(t => (
                      <span className={cn(
                        "compare-pricing-badge",
                        t.pricingTier === 'free' && "pricing-free",
                        t.pricingTier === 'freemium' && "pricing-freemium",
                        t.pricingTier === 'paid' && "pricing-paid",
                        t.pricingTier === 'enterprise' && "pricing-enterprise",
                      )}>
                        {t.pricingTier || 'Unknown'}
                      </span>
                    ))}
                  />
                  <CompareMatrixRow
                    label="License"
                    icon={<Shield className="w-3 h-3" />}
                    values={compareTools.map(t => t.licenseType || 'Unknown')}
                  />
                  <CompareMatrixRow
                    label="Workflow Position"
                    icon={<Layers className="w-3 h-3" />}
                    values={compareTools.map(t => (
                      <span className="compare-workflow-badge">
                        {t.workflowPosition || 'Any'}
                      </span>
                    ))}
                  />
                  <CompareArrayRow
                    label="Integrations"
                    icon={<Link2 className="w-3 h-3" />}
                    arrays={compareTools.map(t => t.integrations)}
                  />
                  <CompareMatrixRow
                    label="Added"
                    icon={<Calendar className="w-3 h-3" />}
                    values={compareTools.map(t => (
                      <span className="compare-date">
                        {new Date(t.createdAt).toLocaleDateString()}
                      </span>
                    ))}
                  />
                </div>
              )}
            </div>

            {/* Notes Section (if any tool has notes) */}
            {compareTools.some(t => t.notes) && (
              <div className="compare-section">
                <button
                  className="compare-section-header"
                  onClick={() => toggleSection('notes')}
                >
                  <span className="compare-section-title">Notes</span>
                  {expandedSections.notes ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </button>
                {expandedSections.notes && (
                  <div className="compare-section-content">
                    <CompareMatrixRow
                      label="Notes"
                      icon={<FileText className="w-3 h-3" />}
                      values={compareTools.map(t => (
                        <span className="compare-notes">{t.notes || '—'}</span>
                      ))}
                      highlightDifferences={false}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="compare-view-footer">
          <div className="compare-footer-left">
            <span className="compare-footer-hint">
              💡 Tip: Common items are highlighted with a ring
            </span>
          </div>
          <div className="compare-footer-right">
            {compareTools.length < 4 && (
              <button
                className="compare-add-btn"
                onClick={handleClose}
              >
                <Plus className="w-4 h-4" />
                Add More Tools
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default CompareView;
