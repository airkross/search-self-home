'use client';

import { useEffect, useState, useCallback } from 'react';
import { Loader2, SearchX, RefreshCw } from 'lucide-react';
import { SearchCard } from './SearchCard';
import { api } from '@/lib/api';
import type { SearchResult } from '@/types';

interface SearchResultsProps {
  searchId: string;
  isMonitoring?: boolean;
}

export function SearchResults({ searchId, isMonitoring }: SearchResultsProps) {
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchResults = useCallback(async () => {
    try {
      const data = await api.getResults(searchId);
      setResults(data);
      setError('');
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, [searchId]);

  useEffect(() => {
    fetchResults();

    if (isMonitoring) {
      const id = setInterval(fetchResults, 15_000);
      return () => clearInterval(id);
    }
  }, [fetchResults, isMonitoring]);

  if (loading) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 20px',
          gap: 16,
          textAlign: 'center',
        }}
      >
        <Loader2
          style={{
            width: 36,
            height: 36,
            color: 'hsl(var(--accent))',
            animation: 'spin 1s linear infinite',
          }}
        />
        <div>
          <p style={{ fontWeight: 500, marginBottom: 4 }}>Твой личный помощник работает…</p>
          <p style={{ fontSize: 13, color: 'hsl(var(--fg-muted))' }}>
            Сканируем Telegram-группы по твоим критериям
          </p>
        </div>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 20px',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <p style={{ color: 'hsl(var(--danger))', fontSize: 14 }}>{error}</p>
        <button
          onClick={fetchResults}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 13,
            color: 'hsl(var(--accent))',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          <RefreshCw style={{ width: 14, height: 14 }} />
          Повторить
        </button>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '80px 20px',
          gap: 12,
          textAlign: 'center',
        }}
      >
        <SearchX style={{ width: 44, height: 44, color: 'hsl(var(--fg-muted))' }} />
        <div>
          <p style={{ fontWeight: 500, marginBottom: 6 }}>Пока ничего не найдено</p>
          <p style={{ fontSize: 13, color: 'hsl(var(--fg-muted))', maxWidth: 300 }}>
            Поиск ещё выполняется. Результаты появятся здесь автоматически.
          </p>
        </div>
        <button
          onClick={fetchResults}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            color: 'hsl(var(--fg-muted))',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            marginTop: 8,
          }}
        >
          <RefreshCw style={{ width: 12, height: 12 }} />
          Обновить
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Counter bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 16,
          flexWrap: 'wrap',
          gap: 8,
        }}
      >
        <p style={{ fontSize: 13, color: 'hsl(var(--fg-muted))' }}>
          Найдено:{' '}
          <span style={{ color: 'hsl(var(--fg))', fontWeight: 500 }}>
            {results.length}
          </span>{' '}
          объявлений
        </p>

        {isMonitoring && (
          <div className="badge-green">
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: 'hsl(var(--success))',
                animation: 'pulse 2s infinite',
                display: 'inline-block',
              }}
            />
            Мониторинг активен
          </div>
        )}
      </div>

      {/* Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {results.map((r, i) => (
          <SearchCard key={r.id} result={r} index={i} />
        ))}
      </div>

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:.4} }`}</style>
    </div>
  );
}
