'use client';

import { useState, KeyboardEvent } from 'react';
import { X, Tag, Ban } from 'lucide-react';

interface KeywordChipsProps {
  keywords: string[];
  blacklist: string[];
  onKeywordsChange: (v: string[]) => void;
  onBlacklistChange: (v: string[]) => void;
}

function ChipBox({
  items,
  onRemove,
  input,
  setInput,
  onAdd,
  placeholder,
}: {
  items: string[];
  onRemove: (v: string) => void;
  input: string;
  setInput: (v: string) => void;
  onAdd: () => void;
  placeholder: string;
}) {
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); onAdd(); }
    if (e.key === 'Backspace' && !input && items.length > 0) onRemove(items[items.length - 1]);
  };

  return (
    <div className="chip-container">
      {items.map((chip) => (
        <span key={chip} className="chip animate-fade-in">
          {chip}
          <button
            onClick={() => onRemove(chip)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', color: 'hsl(var(--fg-muted))' }}
          >
            <X style={{ width: 12, height: 12 }} />
          </button>
        </span>
      ))}
      <input
        className="chip-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={onKey}
        placeholder={items.length === 0 ? placeholder : 'Ещё…'}
      />
    </div>
  );
}

export function KeywordChips({
  keywords,
  blacklist,
  onKeywordsChange,
  onBlacklistChange,
}: KeywordChipsProps) {
  const [kwInput, setKwInput] = useState('');
  const [blInput, setBlInput] = useState('');

  const addKeyword = () => {
    const t = kwInput.trim();
    if (!t || keywords.includes(t)) return;
    onKeywordsChange([...keywords, t]);
    setKwInput('');
  };

  const addBlacklist = () => {
    const t = blInput.trim();
    if (!t || blacklist.includes(t)) return;
    onBlacklistChange([...blacklist, t]);
    setBlInput('');
  };

  const labelStyle: React.CSSProperties = {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  };

  const labelText: React.CSSProperties = {
    fontSize: 13,
    fontWeight: 500,
    color: 'hsl(var(--fg))',
  };

  const hint: React.CSSProperties = {
    fontSize: 11,
    color: 'hsl(var(--fg-muted))',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div>
        <div style={labelStyle}>
          <Tag style={{ width: 14, height: 14, color: 'hsl(var(--accent))' }} />
          <span style={labelText}>Ключевые слова</span>
          <span style={hint}>(AND; запятая = OR)</span>
        </div>
        <ChipBox
          items={keywords}
          onRemove={(v) => onKeywordsChange(keywords.filter((k) => k !== v))}
          input={kwInput}
          setInput={setKwInput}
          onAdd={addKeyword}
          placeholder="аренда, 2к, без посредников"
        />
        <p style={{ ...hint, marginTop: 6 }}>
          Пример: «2к» → ищет сообщения со словом «2к»; «2к, двушка» → сообщения с «2к» ИЛИ «двушка»
        </p>
      </div>

      <div>
        <div style={labelStyle}>
          <Ban style={{ width: 14, height: 14, color: 'hsl(var(--danger))' }} />
          <span style={labelText}>Чёрный список</span>
          <span style={hint}>(исключить)</span>
        </div>
        <ChipBox
          items={blacklist}
          onRemove={(v) => onBlacklistChange(blacklist.filter((k) => k !== v))}
          input={blInput}
          setInput={setBlInput}
          onAdd={addBlacklist}
          placeholder="риелтор, агентство, комиссия"
        />
      </div>
    </div>
  );
}
