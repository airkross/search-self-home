'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Radar, AlertCircle, Loader2, Send } from 'lucide-react';
import { GroupChips } from './GroupChips';
import { KeywordChips } from './KeywordChips';
import { api } from '@/lib/api';
import type { SearchFormData } from '@/types';

const defaultForm: SearchFormData = {
  groups: [],
  keywords: [],
  blacklist: [],
  dateFrom: '',
  dateTo: '',
  isMonitoring: false,
  forwardTo: '',
};

export function SearchForm() {
  const router = useRouter();
  const [form, setForm] = useState<SearchFormData>(defaultForm);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const update = (patch: Partial<SearchFormData>) =>
    setForm((f) => ({ ...f, ...patch }));

  const validate = (): string => {
    if (form.groups.length === 0)
      return 'Добавь хотя бы одну Telegram-группу';
    if (form.keywords.length === 0)
      return 'Добавь хотя бы одно ключевое слово';
    return '';
  };

  const submit = async (withMonitoring: boolean) => {
    const err = validate();
    if (err) { setError(err); return; }

    setError('');
    setSubmitting(true);
    try {
      const search = await api.createSearch({
        ...form,
        isMonitoring: withMonitoring,
      });
      router.push(`/results/${search.id}`);
    } catch (e: any) {
      setError(e.message || 'Что-то пошло не так');
      setSubmitting(false);
    }
  };

  const sectionStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: 16,
  };

  const labelRowStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  };

  const labelTitleStyle: React.CSSProperties = {
    display: 'flex',
    flexDirection: 'column',
    gap: 2,
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>

      {/* ── Step 1: Groups ─────────────────────────────────────────────── */}
      <section className="animate-slide-up" style={{ ...sectionStyle, animationDelay: '0ms' }}>
        <div style={labelRowStyle}>
          <span className="step-badge">01</span>
          <div style={labelTitleStyle}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>Telegram-группы</span>
            <span style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
              Откуда брать объявления (макс. 10)
            </span>
          </div>
        </div>
        <GroupChips value={form.groups} onChange={(g) => update({ groups: g })} />
      </section>

      <hr className="divider" />

      {/* ── Step 2: Keywords ───────────────────────────────────────────── */}
      <section className="animate-slide-up" style={{ ...sectionStyle, animationDelay: '60ms' }}>
        <div style={labelRowStyle}>
          <span className="step-badge">02</span>
          <div style={labelTitleStyle}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>Фильтры</span>
            <span style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
              Что искать и что исключить
            </span>
          </div>
        </div>
        <KeywordChips
          keywords={form.keywords}
          blacklist={form.blacklist}
          onKeywordsChange={(k) => update({ keywords: k })}
          onBlacklistChange={(b) => update({ blacklist: b })}
        />
      </section>

      <hr className="divider" />

      {/* ── Step 3: Period ─────────────────────────────────────────────── */}
      <section className="animate-slide-up" style={{ ...sectionStyle, animationDelay: '120ms' }}>
        <div style={labelRowStyle}>
          <span className="step-badge">03</span>
          <div style={labelTitleStyle}>
            <span style={{ fontSize: 14, fontWeight: 500 }}>Период поиска</span>
            <span style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
              За какой временной диапазон просматривать
            </span>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: 'hsl(var(--fg-muted))', marginBottom: 6 }}>
              С даты
            </label>
            <input
              type="datetime-local"
              value={form.dateFrom}
              onChange={(e) => update({ dateFrom: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: 11, color: 'hsl(var(--fg-muted))', marginBottom: 6 }}>
              По дату
            </label>
            <input
              type="datetime-local"
              value={form.dateTo}
              onChange={(e) => update({ dateTo: e.target.value })}
              className="input-field"
            />
          </div>
        </div>

        {/* Monitor toggle */}
        <label
          style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }}
        >
          <div
            onClick={() => update({ isMonitoring: !form.isMonitoring })}
            style={{
              flexShrink: 0,
              marginTop: 2,
              width: 20,
              height: 20,
              borderRadius: 6,
              border: `2px solid ${form.isMonitoring ? 'hsl(var(--success))' : 'hsl(var(--border))'}`,
              background: form.isMonitoring ? 'hsl(var(--success))' : 'transparent',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'all 0.2s',
              cursor: 'pointer',
            }}
          >
            {form.isMonitoring && (
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            )}
          </div>
          <div>
            <p style={{ fontSize: 13, fontWeight: 500, display: 'flex', alignItems: 'center', gap: 6 }}>
              Мониторить новые сообщения
              <Radar style={{ width: 13, height: 13, color: 'hsl(var(--success))' }} />
            </p>
            <p style={{ fontSize: 11, color: 'hsl(var(--fg-muted))', marginTop: 3 }}>
              Продолжать после разового поиска
            </p>
          </div>
        </label>

        {/* Forward to */}
        {form.isMonitoring && (
          <div className="animate-fade-in">
            <label style={{ display: 'block', fontSize: 11, color: 'hsl(var(--fg-muted))', marginBottom: 6 }}>
              Пересылать в чат / группу (необязательно)
            </label>
            <div style={{ position: 'relative' }}>
              <Send
                style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 14,
                  height: 14,
                  color: 'hsl(var(--fg-muted))',
                  pointerEvents: 'none',
                }}
              />
              <input
                type="text"
                placeholder="@mygroup или -100123456789"
                value={form.forwardTo}
                onChange={(e) => update({ forwardTo: e.target.value })}
                className="input-field"
                style={{ paddingLeft: 38 }}
              />
            </div>
          </div>
        )}
      </section>

      {/* ── Error ──────────────────────────────────────────────────────── */}
      {error && (
        <div
          className="animate-fade-in"
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '12px 16px',
            borderRadius: 12,
            background: 'hsl(var(--danger) / 0.1)',
            border: '1px solid hsl(var(--danger) / 0.3)',
            color: 'hsl(var(--danger))',
            fontSize: 13,
          }}
        >
          <AlertCircle style={{ width: 15, height: 15, flexShrink: 0 }} />
          {error}
        </div>
      )}

      {/* ── Buttons ────────────────────────────────────────────────────── */}
      <div
        className="animate-slide-up"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          animationDelay: '200ms',
          animationFillMode: 'both',
          opacity: 0,
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <button
            className="btn-primary"
            onClick={() => submit(false)}
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 style={{ width: 15, height: 15, animation: 'spin 1s linear infinite' }} />
            ) : (
              <Search style={{ width: 15, height: 15 }} />
            )}
            Искать сейчас
          </button>

          <button
            className="btn-success"
            onClick={() => submit(true)}
            disabled={submitting}
          >
            {submitting ? (
              <Loader2 style={{ width: 15, height: 15, animation: 'spin 1s linear infinite' }} />
            ) : (
              <Radar style={{ width: 15, height: 15 }} />
            )}
            Сохранить и мониторить
          </button>
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
