'use client';

import { useState, KeyboardEvent } from 'react';
import { X, Hash, AlertCircle } from 'lucide-react';

interface GroupChipsProps {
  value: string[];
  onChange: (v: string[]) => void;
  maxItems?: number;
}

function validateGroup(raw: string): string | null {
  const t = raw.trim();
  if (!t) return 'Пустое значение';
  const ok =
    /^https?:\/\/t\.me\/.+/i.test(t) ||
    /^t\.me\/.+/i.test(t) ||
    /^@[\w\d_]{3,}$/.test(t) ||
    /^[\w\d_]{3,}$/.test(t);
  if (!ok)
    return 'Введи ссылку t.me/... или @username';
  return null;
}

export function GroupChips({ value, onChange, maxItems = 10 }: GroupChipsProps) {
  const [input, setInput] = useState('');
  const [error, setError] = useState('');

  const add = () => {
    const trimmed = input.trim();
    setError('');

    const validationError = validateGroup(trimmed);
    if (validationError) { setError(validationError); return; }
    if (value.includes(trimmed)) { setError('Группа уже добавлена'); return; }
    if (value.length >= maxItems) { setError(`Максимум ${maxItems} групп`); return; }

    onChange([...value, trimmed]);
    setInput('');
  };

  const remove = (item: string) => onChange(value.filter((v) => v !== item));

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); add(); }
    if (e.key === 'Backspace' && !input && value.length > 0) remove(value[value.length - 1]);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="chip-container">
        {value.map((chip) => (
          <span key={chip} className="chip animate-fade-in">
            <Hash style={{ width: 11, height: 11, color: 'hsl(var(--accent))' }} />
            {chip}
            <button
              onClick={() => remove(chip)}
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', color: 'hsl(var(--fg-muted))' }}
              title="Удалить"
            >
              <X style={{ width: 12, height: 12 }} />
            </button>
          </span>
        ))}
        <input
          className="chip-input"
          value={input}
          onChange={(e) => { setInput(e.target.value); setError(''); }}
          onKeyDown={onKey}
          placeholder={value.length === 0 ? 'https://t.me/groupname или @username' : 'Добавить группу…'}
        />
      </div>

      {error && (
        <div
          className="animate-fade-in"
          style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'hsl(var(--danger))' }}
        >
          <AlertCircle style={{ width: 12, height: 12 }} />
          {error}
        </div>
      )}

      <p style={{ fontSize: 11, color: 'hsl(var(--fg-muted))' }}>
        {value.length}/{maxItems} групп · Enter для добавления
      </p>
    </div>
  );
}
