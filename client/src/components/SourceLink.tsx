import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SourceLinkProps {
  url: string;
  className?: string;
}

function getDomain(url: string): string {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace(/^www\./, '');
  } catch {
    // Try to extract domain from partial URL
    const match = url.match(/(?:https?:\/\/)?(?:www\.)?([^\/]+)/);
    return match ? match[1] : url;
  }
}

function getFaviconUrl(url: string): string {
  const domain = getDomain(url);
  // Use Google's favicon service for reliable favicon retrieval
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=16`;
}

export function SourceLink({ url, className }: SourceLinkProps) {
  const [isHovered, setIsHovered] = useState(false);
  const [faviconError, setFaviconError] = useState(false);
  const domain = getDomain(url);
  const faviconUrl = getFaviconUrl(url);

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex items-center gap-1.5 group/source",
        "text-[11px] text-foreground/70",
        "hover:text-primary transition-colors duration-150",
        "max-w-full overflow-hidden",
        className
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onClick={(e) => e.stopPropagation()}
      title={`Open ${domain} in new tab`}
    >
      {/* Favicon */}
      {!faviconError ? (
        <img
          src={faviconUrl}
          alt=""
          className="w-3.5 h-3.5 flex-shrink-0 rounded-sm"
          onError={() => setFaviconError(true)}
        />
      ) : (
        <span className="text-[10px] flex-shrink-0">🔗</span>
      )}

      {/* Domain name */}
      <span className="truncate">{domain}</span>

      {/* External link icon on hover */}
      <ExternalLink
        className={cn(
          "w-3 h-3 flex-shrink-0 transition-opacity duration-150",
          isHovered ? "opacity-100" : "opacity-0"
        )}
      />
    </a>
  );
}
