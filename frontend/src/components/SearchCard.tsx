'use client';

import { ExternalLink, DollarSign, Clock, User } from 'lucide-react';
import { formatDate, truncate } from '@/lib/utils';
import type { SearchResult } from '@/types';

interface SearchCardProps {
  result: SearchResult;
  index: number;
}

export function SearchCard({ result, index }: SearchCardProps) {
  return (
    <article
      className="card animate-slide-up"
      style={{
        padding: '20px 22px',
        animationDelay: `${Math.min(index * 55, 400)}ms`,
        animationFillMode: 'both',
        opacity: 0,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <span className="badge-blue" style={{ flexShrink: 0 }}>
            @{result.groupUsername}
          </span>
          {result.groupTitle && result.groupTitle !== result.groupUsername && (
            <span
              style={{
                fontSize: 12,
                color: 'hsl(var(--fg-muted))',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {result.groupTitle}
            </span>
          )}
        </div>

        {result.price && (
          <div
            className="badge-green"
            style={{ flexShrink: 0, fontFamily: 'DM Mono, monospace' }}
          >
            <DollarSign style={{ width: 12, height: 12 }} />
            {result.price}
          </div>
        )}
      </div>

      {/* Text */}
      <p
        style={{
          fontSize: 13,
          lineHeight: 1.65,
          color: 'hsl(var(--fg) / 0.88)',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          marginBottom: 16,
        }}
      >
        {truncate(result.text || '(нет текста)', 400)}
      </p>

      {/* Footer */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            fontSize: 11,
            color: 'hsl(var(--fg-muted))',
          }}
        >
          {result.senderName && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <User style={{ width: 11, height: 11 }} />
              {result.senderName}
            </span>
          )}
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock style={{ width: 11, height: 11 }} />
            {formatDate(result.postedAt)}
          </span>
        </div>

        <a
          href={result.messageUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 12,
            color: 'hsl(var(--accent))',
            textDecoration: 'none',
            fontWeight: 500,
            transition: 'opacity 0.15s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.7')}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
        >
          Открыть в Telegram
          <ExternalLink style={{ width: 12, height: 12 }} />
        </a>
      </div>
    </article>
  );
}
