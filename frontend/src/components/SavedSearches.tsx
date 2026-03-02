'use client';

import { useEffect } from 'react';
import { Trash2, Radio, Eye, StopCircle } from 'lucide-react';
import Link from 'next/link';
import { formatDate } from '@/lib/utils';
import { api } from '@/lib/api';
import { useSearchStore } from '@/store/searchStore';

export function SavedSearches() {
  const { searches, setSearches, removeSearch, updateSearch } = useSearchStore();

  useEffect(() => {
    api.listSearches().then(setSearches).catch(() => {});
  }, [setSearches]);

  if (!searches.length) return null;

  const handleDelete = async (id: string) => {
    if (!confirm('Удалить этот поиск и все результаты?')) return;
    try {
      await api.deleteSearch(id);
      removeSearch(id);
    } catch {
      alert('Не удалось удалить');
    }
  };

  const handleStop = async (id: string) => {
    try {
      await api.stopMonitor(id);
      updateSearch(id, { isMonitoring: false, monitorStatus: 'PAUSED' });
    } catch {
      alert('Не удалось остановить');
    }
  };

  const iconBtn: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    borderRadius: 8,
    border: '1px solid transparent',
    background: 'none',
    cursor: 'pointer',
    color: 'hsl(var(--fg-muted))',
    transition: 'all 0.15s',
    textDecoration: 'none',
  };

  return (
    <section style={{ marginTop: 40 }}>
      <h2
        className="font-display"
        style={{ fontSize: 20, fontWeight: 500, marginBottom: 16 }}
      >
        Твои поиски
      </h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {searches.map((s) => (
          <div
            key={s.id}
            className="card animate-fade-in"
            style={{
              padding: '14px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 16,
              flexWrap: 'wrap',
            }}
          >
            {/* Info */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 6,
                  marginBottom: 6,
                }}
              >
                {s.keywords.slice(0, 5).map((k) => (
                  <span key={k} className="chip" style={{ fontSize: 11 }}>
                    {k}
                  </span>
                ))}
              </div>
              <p style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
                {s.groups.length} групп · {s._count?.results ?? 0} результатов
                {' · '}{formatDate(s.createdAt)}
              </p>
            </div>

            {/* Actions */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
              {s.isMonitoring && s.monitorStatus === 'RUNNING' && (
                <span
                  className="badge-green"
                  style={{ fontSize: 11, marginRight: 6 }}
                >
                  <Radio style={{ width: 11, height: 11 }} />
                  Live
                </span>
              )}

              <Link
                href={`/results/${s.id}`}
                style={iconBtn}
                title="Просмотр результатов"
              >
                <Eye style={{ width: 15, height: 15 }} />
              </Link>

              {s.isMonitoring && (
                <button
                  onClick={() => handleStop(s.id)}
                  style={iconBtn}
                  title="Остановить мониторинг"
                >
                  <StopCircle style={{ width: 15, height: 15 }} />
                </button>
              )}

              <button
                onClick={() => handleDelete(s.id)}
                style={{ ...iconBtn }}
                title="Удалить"
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'hsl(var(--danger))';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'hsl(var(--danger) / 0.3)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.color = 'hsl(var(--fg-muted))';
                  (e.currentTarget as HTMLButtonElement).style.borderColor = 'transparent';
                }}
              >
                <Trash2 style={{ width: 15, height: 15 }} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
