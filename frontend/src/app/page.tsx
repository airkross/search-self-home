import { Home, Shield, Zap, Eye } from 'lucide-react';
import { SearchForm } from '@/components/SearchForm';
import { SavedSearches } from '@/components/SavedSearches';

export default function HomePage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        position: 'relative',
      }}
    >
      {/* Background blobs */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          overflow: 'hidden',
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-20%',
            left: '-10%',
            width: 600,
            height: 600,
            borderRadius: '50%',
            background: 'hsl(212 100% 60% / 0.055)',
            filter: 'blur(110px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-10%',
            right: '-5%',
            width: 500,
            height: 500,
            borderRadius: '50%',
            background: 'hsl(145 65% 44% / 0.04)',
            filter: 'blur(100px)',
          }}
        />
      </div>

      <div
        style={{
          maxWidth: 660,
          margin: '0 auto',
          padding: '40px 20px 60px',
        }}
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
        <header
          className="animate-fade-in"
          style={{ marginBottom: 36 }}
        >
          {/* Logotype row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              marginBottom: 20,
            }}
          >
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'hsl(var(--accent) / 0.12)',
                border: '1px solid hsl(var(--accent) / 0.22)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Home style={{ width: 16, height: 16, color: 'hsl(var(--accent))' }} />
            </div>
            <span
              className="font-mono"
              style={{
                fontSize: 11,
                color: 'hsl(var(--fg-muted))',
                letterSpacing: '0.12em',
                textTransform: 'uppercase',
              }}
            >
              Search Self Home
            </span>
          </div>

          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(28px, 6vw, 42px)',
              fontWeight: 500,
              lineHeight: 1.2,
              marginBottom: 14,
            }}
          >
            Твой личный
            <br />
            <span style={{ color: 'hsl(var(--accent))' }}>помощник</span> по жилью
          </h1>

          <p
            style={{
              fontSize: 15,
              color: 'hsl(var(--fg-muted))',
              lineHeight: 1.65,
              maxWidth: 480,
            }}
          >
            Фильтрует публичные Telegram-группы по твоим критериям.
            Заменяет риелтора — без комиссий и лишних звонков.
          </p>

          {/* Feature pills */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              marginTop: 18,
            }}
          >
            {[
              { icon: Zap, text: 'Мгновенный поиск' },
              { icon: Shield, text: 'Только публичные группы' },
              { icon: Eye, text: 'Без риелторов' },
            ].map(({ icon: Icon, text }) => (
              <div
                key={text}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: 'hsl(var(--fg-muted))',
                  background: 'hsl(var(--bg2))',
                  border: '1px solid hsl(var(--border))',
                  padding: '5px 12px',
                  borderRadius: 999,
                }}
              >
                <Icon style={{ width: 12, height: 12, color: 'hsl(var(--accent))' }} />
                {text}
              </div>
            ))}
          </div>
        </header>

        {/* ── Form card ──────────────────────────────────────────────── */}
        <div
          className="card"
          style={{ padding: '28px 28px 32px' }}
        >
          <SearchForm />
        </div>

        {/* ── Saved searches ─────────────────────────────────────────── */}
        <SavedSearches />

        {/* ── Footer ─────────────────────────────────────────────────── */}
        <footer
          style={{
            marginTop: 48,
            paddingTop: 24,
            borderTop: '1px solid hsl(var(--border) / 0.5)',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontSize: 11,
              color: 'hsl(var(--fg-muted))',
              lineHeight: 1.7,
              maxWidth: 360,
              margin: '0 auto',
            }}
          >
            Мы помогаем фильтровать публичные объявления из Telegram.
            Мы не храним тексты сообщений после показа.
          </p>
        </footer>
      </div>
    </main>
  );
}
