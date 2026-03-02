'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Radio, Pause, Home } from 'lucide-react';
import { SearchResults } from '@/components/SearchResults';
import { api } from '@/lib/api';
import type { Search } from '@/types';

// Next.js 14: params — обычный объект, не Promise
export default function ResultsPage({
  params,
}: {
  params: { searchId: string };
}) {
  const { searchId } = params;
  const [search, setSearch] = useState<Search | null>(null);
  const [stopping, setStopping] = useState(false);

  useEffect(() => {
    api.getSearch(searchId).then(setSearch).catch(console.error);

    const id = setInterval(async () => {
      try {
        const s = await api.getSearch(searchId);
        setSearch(s);
      } catch {}
    }, 10_000);

    return () => clearInterval(id);
  }, [searchId]);

  const handleStop = async () => {
    setStopping(true);
    try {
      await api.stopMonitor(searchId);
      setSearch((s) =>
        s ? { ...s, isMonitoring: false, monitorStatus: 'PAUSED' } : s,
      );
    } finally {
      setStopping(false);
    }
  };

  const isLive =
    search?.isMonitoring && search?.monitorStatus === 'RUNNING';

  return (
    <main style={{ minHeight: '100vh', position: 'relative' }}>
      <div
        style={{
          position: 'fixed', inset: 0, overflow: 'hidden',
          pointerEvents: 'none', zIndex: -1,
        }}
      >
        <div style={{
          position: 'absolute', top: '-20%', left: '-10%',
          width: 600, height: 600, borderRadius: '50%',
          background: 'hsl(212 100% 60% / 0.04)', filter: 'blur(110px)',
        }} />
      </div>

      <div style={{ maxWidth: 660, margin: '0 auto', padding: '32px 20px 60px' }}>
        {/* Topbar */}
        <div className="animate-fade-in" style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          marginBottom: 32, flexWrap: 'wrap', gap: 12,
        }}>
          <Link
            href="/"
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              fontSize: 13, color: 'hsl(var(--fg-muted))', textDecoration: 'none',
              transition: 'color 0.15s',
            }}
          >
            <ArrowLeft style={{ width: 15, height: 15 }} />
            Назад
          </Link>

          {isLive && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div className="badge-green" style={{ fontSize: 12 }}>
                <Radio style={{ width: 12, height: 12 }} />
                Live мониторинг
              </div>
              <button
                onClick={handleStop}
                disabled={stopping}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '5px 12px', borderRadius: 999, fontSize: 12,
                  border: '1px solid hsl(var(--border))', background: 'none',
                  color: 'hsl(var(--fg-muted))',
                  cursor: stopping ? 'not-allowed' : 'pointer',
                  opacity: stopping ? 0.6 : 1,
                }}
              >
                <Pause style={{ width: 12, height: 12 }} />
                Стоп
              </button>
            </div>
          )}
        </div>

        {/* Title */}
        <div className="animate-slide-up" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <Home style={{ width: 14, height: 14, color: 'hsl(var(--accent))' }} />
            <span className="font-mono" style={{
              fontSize: 10, color: 'hsl(var(--fg-muted))',
              letterSpacing: '0.1em', textTransform: 'uppercase',
            }}>
              Твой личный поиск
            </span>
          </div>

          <h1 className="font-display" style={{ fontSize: 26, fontWeight: 500, marginBottom: 10 }}>
            Результаты поиска
          </h1>

          {search && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {search.keywords.map((k) => (
                <span key={k} className="chip" style={{ fontSize: 12 }}>{k}</span>
              ))}
              <span style={{ fontSize: 12, color: 'hsl(var(--fg-muted))', alignSelf: 'center' }}>
                в {search.groups.length} группах
              </span>
            </div>
          )}
        </div>

        {/* Results */}
        <SearchResults searchId={searchId} isMonitoring={isLive} />

        <p style={{ marginTop: 48, fontSize: 11, color: 'hsl(var(--fg-muted))', textAlign: 'center' }}>
          Мы не храним тексты сообщений после показа.
        </p>
      </div>
    </main>
  );
}
