/**
 * DEBUG AUTH SCRIPT — Search Self Home
 * 
 * Запуск: cd backend && npx ts-node src/debug-auth.ts
 * 
 * Проверяет каждый шаг авторизации Telegram по отдельности
 * и выводит точную причину проблемы.
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as readline from 'readline';
import * as net from 'net';
import * as https from 'https';

// ── Загрузка .env ──────────────────────────────────────────────────────────
const envPath = path.resolve(__dirname, '../../.env');
const envResult = dotenv.config({ path: envPath });

// ── Цвета для терминала ────────────────────────────────────────────────────
const C = {
  reset:  '\x1b[0m',
  red:    '\x1b[31m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  blue:   '\x1b[34m',
  cyan:   '\x1b[36m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
};

const log = {
  ok:    (msg: string) => console.log(`  ${C.green}✓ ${msg}${C.reset}`),
  fail:  (msg: string) => console.log(`  ${C.red}✗ ${msg}${C.reset}`),
  warn:  (msg: string) => console.log(`  ${C.yellow}⚠ ${msg}${C.reset}`),
  info:  (msg: string) => console.log(`  ${C.cyan}→ ${msg}${C.reset}`),
  step:  (msg: string) => console.log(`\n${C.bold}${C.blue}[${msg}]${C.reset}`),
  raw:   (msg: string) => console.log(`  ${C.dim}${msg}${C.reset}`),
  sep:   ()            => console.log(`  ${'─'.repeat(52)}`),
};

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q: string): Promise<string> =>
  new Promise(resolve => rl.question(`  ${C.yellow}?${C.reset} ${q}: `, resolve));

// ── Утилита: timeout wrapper ───────────────────────────────────────────────
function withTimeout<T>(promise: Promise<T>, ms: number, label: string): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) =>
      setTimeout(() => reject(new Error(`TIMEOUT (${ms}ms): ${label}`)), ms)
    ),
  ]);
}

// ── Шаг 1: Проверка .env ──────────────────────────────────────────────────
async function checkEnv(): Promise<{ apiId: number; apiHash: string } | null> {
  log.step('ШАГ 1: Чтение .env');
  log.info(`Путь к .env: ${envPath}`);

  if (envResult.error) {
    log.fail(`Не удалось загрузить .env: ${envResult.error.message}`);
    log.warn('Убедись что .env существует в корне проекта (не в /backend)');
    return null;
  }
  log.ok('.env загружен успешно');
  log.raw(`Загружено переменных: ${Object.keys(envResult.parsed || {}).length}`);

  const apiIdRaw  = process.env.TELEGRAM_API_ID;
  const apiHash   = process.env.TELEGRAM_API_HASH;

  log.sep();
  log.info(`TELEGRAM_API_ID  = "${apiIdRaw}"`);
  log.info(`TELEGRAM_API_HASH = "${apiHash?.slice(0,6)}...${apiHash?.slice(-4)}" (${apiHash?.length ?? 0} chars)`);

  if (!apiIdRaw || apiIdRaw === '12345678') {
    log.fail('TELEGRAM_API_ID не задан или содержит тестовое значение');
    return null;
  }
  const apiId = parseInt(apiIdRaw, 10);
  if (isNaN(apiId) || apiId <= 0) {
    log.fail(`TELEGRAM_API_ID "${apiIdRaw}" не является числом`);
    return null;
  }
  if (!apiHash || apiHash.length < 16 || apiHash === 'your_api_hash_here') {
    log.fail('TELEGRAM_API_HASH не задан или содержит тестовое значение');
    return null;
  }

  log.ok(`API ID: ${apiId}`);
  log.ok(`API Hash: длина ${apiHash.length} символов — корректно`);
  return { apiId, apiHash };
}

// ── Шаг 2: Проверка сети ──────────────────────────────────────────────────
async function checkNetwork(): Promise<boolean> {
  log.step('ШАГ 2: Проверка сети до серверов Telegram');

  // Telegram использует 5 DC. Проверяем основные.
  const endpoints: { host: string; port: number; label: string }[] = [
    { host: '149.154.167.51',  port: 443, label: 'DC1 (основной)' },
    { host: '149.154.167.52',  port: 443, label: 'DC2' },
    { host: '149.154.175.53',  port: 443, label: 'DC3' },
    { host: '149.154.167.91',  port: 443, label: 'DC4' },
    { host: '91.108.56.130',   port: 443, label: 'DC5' },
    { host: 'api.telegram.org', port: 443, label: 'api.telegram.org (HTTPS)' },
  ];

  let anyOk = false;

  for (const ep of endpoints) {
    try {
      await withTimeout(
        new Promise<void>((resolve, reject) => {
          const sock = net.createConnection({ host: ep.host, port: ep.port }, () => {
            sock.destroy();
            resolve();
          });
          sock.on('error', reject);
        }),
        5000,
        `TCP ${ep.host}:${ep.port}`
      );
      log.ok(`${ep.label} (${ep.host}:${ep.port}) — доступен`);
      anyOk = true;
    } catch (e: any) {
      log.fail(`${ep.label} (${ep.host}:${ep.port}) — ${e.message}`);
    }
  }

  log.sep();
  if (!anyOk) {
    log.fail('ВСЕ серверы Telegram недоступны!');
    log.warn('Причины: VPN блокирует Telegram, корпоративный firewall, нет интернета');
    log.warn('Попробуй: отключить VPN / включить VPN / проверить интернет');
    return false;
  }

  // Проверяем HTTPS до api.telegram.org
  try {
    await withTimeout(
      new Promise<void>((resolve, reject) => {
        https.get('https://api.telegram.org', (res) => {
          log.info(`api.telegram.org HTTP статус: ${res.statusCode}`);
          resolve();
        }).on('error', reject);
      }),
      8000,
      'HTTPS api.telegram.org'
    );
    log.ok('HTTPS до api.telegram.org работает');
  } catch (e: any) {
    log.warn(`HTTPS api.telegram.org: ${e.message}`);
  }

  return true;
}

// ── Шаг 3: Попытка подключения GramJS ─────────────────────────────────────
async function checkGramJSConnect(apiId: number, apiHash: string): Promise<any | null> {
  log.step('ШАГ 3: Подключение GramJS клиента к Telegram MTProto');

  let TelegramClient: any, StringSession: any;
  try {
    const tg = require('telegram');
    TelegramClient = tg.TelegramClient;
    StringSession  = tg.sessions.StringSession;
    log.ok(`Пакет "telegram" загружен: v${require('telegram/package.json').version}`);
  } catch (e: any) {
    log.fail(`Пакет "telegram" не установлен: ${e.message}`);
    log.warn('Выполни: npm install  (из папки backend)');
    return null;
  }

  const session = new StringSession('');

  // GramJS v2.26+ требует объект с методами info/warn/error/debug напрямую
  // (не объект с методом .log — это старый интерфейс)
  const LogLevel = (() => { try { return require('telegram/extensions/Logger').LogLevel; } catch { return null; } })();
  const gramLogger = (() => {
    try {
      // Попытка создать встроенный логгер и переопределить уровень
      const { Logger } = require('telegram/extensions/Logger');
      const l = new Logger(LogLevel ? LogLevel.NONE : 0);
      return l;
    } catch {
      // Fallback: минимальный объект с нужными методами
      return {
        info:     () => {},
        debug:    () => {},
        warn:     (...a: any[]) => console.log(`  ${C.yellow}[TG WARN] ${a.join(' ')}${C.reset}`),
        error:    (...a: any[]) => console.log(`  ${C.red}[TG ERROR] ${a.join(' ')}${C.reset}`),
        setLevel: () => {},
        canSend:  () => false,
      };
    }
  })();

  const client  = new TelegramClient(session, apiId, apiHash, {
    connectionRetries: 3,
    retryDelay: 1000,
    autoReconnect: false,
    baseLogger: gramLogger,
  });

  try {
    log.info('Подключаюсь к Telegram MTProto...');
    await withTimeout(client.connect(), 15000, 'client.connect()');
    log.ok('Подключение установлено!');
    return client;
  } catch (e: any) {
    log.fail(`Не удалось подключиться: ${e.message}`);

    // Детализация по типу ошибки
    if (e.message?.includes('API_ID_INVALID') || e.message?.includes('401')) {
      log.warn('→ TELEGRAM_API_ID неверный. Перепроверь на my.telegram.org');
    } else if (e.message?.includes('API_ID_PUBLISHED_FLOOD')) {
      log.warn('→ Этот API_ID заблокирован Telegram (публичный/слитый). Создай новое приложение на my.telegram.org');
    } else if (e.message?.includes('TIMEOUT')) {
      log.warn('→ Таймаут — Telegram недоступен из этой сети');
      log.warn('→ Попробуй VPN или другую сеть');
    } else if (e.message?.includes('ECONNREFUSED') || e.message?.includes('ENOTFOUND')) {
      log.warn('→ Соединение отклонено. Проверь интернет и VPN');
    }
    return null;
  }
}

// ── Шаг 4: Отправка кода (главный шаг) ───────────────────────────────────
async function checkSendCode(client: any, phone: string): Promise<boolean> {
  log.step('ШАГ 4: Отправка запроса кода подтверждения');
  log.info(`Номер телефона: ${phone}`);

  try {
    log.info('Вызываю client.invoke(SendCodeRequest)...');

    // Импорт API напрямую для низкоуровневого вызова
    const { Api } = require('telegram');

    const result = await withTimeout(
      client.invoke(
        new Api.auth.SendCode({
          phoneNumber:  phone,
          apiId:        client.apiId,
          apiHash:      client.apiHash,
          settings:     new Api.CodeSettings({
            allowFlashcall:   false,
            currentNumber:    false,
            allowAppHash:     true,
            allowMissedCall:  false,
            allowFirebase:    false,
          }),
        })
      ),
      20000,
      'SendCodeRequest'
    );

    // Cast to any — GramJS возвращает динамический объект без строгих типов
    const r = result as any;

    log.sep();
    log.ok('ЗАПРОС ОТПРАВЛЕН УСПЕШНО!');
    log.info(`phoneCodeHash: ${r.phoneCodeHash?.slice(0,8)}... (${r.phoneCodeHash?.length} chars)`);
    log.info(`Тип доставки кода: ${r.type?.className || JSON.stringify(r.type)}`);

    // Декодируем тип
    const typeName: string = r.type?.className || '';
    log.sep();
    if (typeName.includes('Sms')) {
      log.ok('КОД ДОЛЖЕН ПРИЙТИ ПО SMS на номер ' + phone);
    } else if (typeName.toLowerCase().includes('app')) {
      log.ok('КОД ДОЛЖЕН ПРИЙТИ В ПРИЛОЖЕНИЕ TELEGRAM');
      log.warn('Открой Telegram на телефоне/компьютере → найди уведомление от Telegram');
    } else if (typeName.toLowerCase().includes('call')) {
      log.ok('БУДЕТ ЗВОНОК с кодом на номер ' + phone);
    } else if (typeName.toLowerCase().includes('flash')) {
      log.ok('FLASH CALL — пропущенный звонок, последние цифры = код');
    } else {
      log.info(`Неизвестный тип: ${typeName}`);
      log.info(`Полный ответ: ${JSON.stringify(r, null, 2)}`);
    }

    // Проверяем nextType
    if (r.nextType) {
      log.sep();
      log.info(`Если первый способ не сработает, доступен запрос повтора:`);
      log.info(`nextType: ${r.nextType?.className || JSON.stringify(r.nextType)}`);
    }

    if (r.timeout) {
      log.info(`Код действителен: ${r.timeout} секунд`);
    }

    return true;

  } catch (e: any) {
    log.fail(`Ошибка SendCode: ${e.message}`);
    log.sep();

    // ── Детальная диагностика по коду ошибки ──────────────────────────
    const msg = e.message || '';
    const code = e.errorMessage || e.code || '';

    if (msg.includes('PHONE_NUMBER_INVALID') || code.includes('PHONE_NUMBER_INVALID')) {
      log.fail('ПРИЧИНА: Номер телефона неверный');
      log.warn('Проверь формат: +79161234567 (без пробелов, со знаком +)');
      log.warn('Проверь что номер существует и не заблокирован');

    } else if (msg.includes('PHONE_NUMBER_BANNED') || code.includes('PHONE_NUMBER_BANNED')) {
      log.fail('ПРИЧИНА: Этот номер телефона ЗАБЛОКИРОВАН Telegram');
      log.warn('Нужен другой номер телефона');

    } else if (msg.includes('PHONE_NUMBER_FLOOD') || code.includes('PHONE_NUMBER_FLOOD')) {
      log.fail('ПРИЧИНА: Слишком много запросов кода для этого номера (FLOOD)');
      log.warn('Telegram временно блокирует отправку кода');
      log.warn('Подожди 24 часа и попробуй снова');
      log.warn('Или попробуй с другого IP (VPN)');

    } else if (msg.includes('FLOOD_WAIT') || code.includes('FLOOD_WAIT')) {
      const seconds = parseInt(msg.match(/\d+/)?.[0] || '0');
      log.fail(`ПРИЧИНА: FloodWait — Telegram требует подождать ${seconds} секунд`);
      log.warn(`Подожди ${Math.ceil(seconds / 60)} минут и попробуй снова`);

    } else if (msg.includes('AUTH_RESTART') || code.includes('AUTH_RESTART')) {
      log.fail('ПРИЧИНА: AUTH_RESTART — нужно пересоздать клиент');
      log.warn('Перезапусти скрипт');

    } else if (msg.includes('API_ID_INVALID') || code.includes('API_ID_INVALID')) {
      log.fail('ПРИЧИНА: API_ID_INVALID — неверный TELEGRAM_API_ID');
      log.warn('Перепроверь значение на https://my.telegram.org');

    } else if (msg.includes('API_ID_PUBLISHED_FLOOD')) {
      log.fail('ПРИЧИНА: API_ID_PUBLISHED_FLOOD — этот API ID был слит в интернет');
      log.warn('Создай новое приложение на my.telegram.org с другим именем');

    } else if (msg.includes('NETWORK_MIGRATE') || msg.includes('PHONE_MIGRATE')) {
      const dc = msg.match(/\d+/)?.[0];
      log.warn(`ПРИЧИНА: Твой номер на другом DC (${dc}). Это нормально, GramJS должен перенаправить автоматически.`);
      log.warn('Если ошибка повторяется — это баг GramJS. Попробуй переустановить: npm install telegram@latest');

    } else if (msg.includes('TIMEOUT')) {
      log.fail('ПРИЧИНА: Таймаут — Telegram не отвечает на запрос кода');
      log.warn('Варианты: VPN блокирует MTProto, нестабильная сеть');
      log.warn('Попробуй: включить/отключить VPN, сменить сеть (мобильный интернет)');

    } else {
      log.fail(`Неизвестная ошибка: ${msg}`);
      log.info('Полная ошибка:');
      console.log(e);
    }

    return false;
  }
}

// ── Шаг 5: Ввод кода и завершение авторизации ────────────────────────────
async function checkSignIn(client: any, phone: string): Promise<boolean> {
  log.step('ШАГ 5: Ввод кода и получение SESSION_STRING');

  // Заново отправляем код чтобы получить phoneCodeHash
  let phoneCodeHash: string;
  try {
    const { Api } = require('telegram');
    const result = await client.invoke(
      new Api.auth.SendCode({
        phoneNumber: phone,
        apiId:       client.apiId,
        apiHash:     client.apiHash,
        settings:    new Api.CodeSettings({ allowAppHash: true }),
      })
    );
    phoneCodeHash = result.phoneCodeHash;
    log.ok(`Код отправлен. Hash: ${phoneCodeHash.slice(0,8)}...`);
  } catch (e: any) {
    log.fail(`Не удалось отправить код: ${e.message}`);
    return false;
  }

  const code = await ask('Введи код из Telegram (или SMS)');
  if (!code.trim()) {
    log.warn('Код не введён — пропускаю');
    return false;
  }

  try {
    const { Api } = require('telegram');
    await client.invoke(
      new Api.auth.SignIn({
        phoneNumber:   phone,
        phoneCodeHash: phoneCodeHash,
        phoneCode:     code.trim(),
      })
    );

    const session = client.session.save() as unknown as string;
    log.sep();
    log.ok('АВТОРИЗАЦИЯ УСПЕШНА!');
    log.sep();
    console.log('');
    console.log(`${C.green}${C.bold}  Добавь в .env:${C.reset}`);
    console.log('');
    console.log(`  TELEGRAM_SESSION_STRING=${session}`);
    console.log('');

    return true;

  } catch (e: any) {
    const msg = e.message || '';
    if (msg.includes('SESSION_PASSWORD_NEEDED')) {
      log.warn('Требуется 2FA пароль');
      const password = await ask('Введи 2FA пароль');

      try {
        const { Api } = require('telegram');
        // Получаем SRP параметры
        const pwdInfo = await client.invoke(new Api.account.GetPassword());
        // Вычисляем SRP ответ
        const { computeCheck } = require('telegram/Password');
        const check = await computeCheck(pwdInfo, password);
        await client.invoke(new Api.auth.CheckPassword({ password: check }));

        const session = client.session.save() as unknown as string;
        log.ok('2FA авторизация успешна!');
        console.log(`\n  TELEGRAM_SESSION_STRING=${session}\n`);
        return true;
      } catch (e2: any) {
        log.fail(`2FA ошибка: ${e2.message}`);
        return false;
      }
    }

    log.fail(`Ошибка входа: ${msg}`);
    if (msg.includes('PHONE_CODE_INVALID')) {
      log.warn('Код введён неверно. Цифры без пробелов.');
    } else if (msg.includes('PHONE_CODE_EXPIRED')) {
      log.warn('Код истёк. Перезапусти скрипт.');
    }
    return false;
  }
}

// ── MAIN ──────────────────────────────────────────────────────────────────
async function main() {
  console.log('');
  console.log(`${C.bold}${C.cyan}  🔍 TELEGRAM AUTH DEBUGGER${C.reset}`);
  console.log(`  Search Self Home — Диагностика авторизации`);
  console.log('');

  // 1. ENV
  const creds = await checkEnv();
  if (!creds) {
    log.fail('\nОстановка: проблема с .env');
    rl.close();
    process.exit(1);
  }

  // 2. Сеть
  const netOk = await checkNetwork();
  if (!netOk) {
    log.warn('\nСеть недоступна — дальнейшие шаги могут не работать');
    log.warn('Продолжаю для полноты диагностики...');
  }

  // 3. Подключение GramJS
  const client = await checkGramJSConnect(creds.apiId, creds.apiHash);
  if (!client) {
    log.fail('\nОстановка: не удалось подключиться');
    rl.close();
    process.exit(1);
  }

  // 4. Ввод номера и SendCode
  console.log('');
  const phone = await ask('Введи номер телефона (+79161234567)');
  if (!phone.trim()) {
    log.fail('Номер не введён');
    rl.close();
    process.exit(1);
  }

  const sendOk = await checkSendCode(client, phone.trim());

  // 5. Завершение авторизации (если SendCode сработал)
  if (sendOk) {
    console.log('');
    const doSignIn = await ask('Завершить авторизацию и получить SESSION_STRING? (y/n)');
    if (doSignIn.toLowerCase() === 'y') {
      await checkSignIn(client, phone.trim());
    }
  }

  // Итог
  log.step('ИТОГОВЫЙ ОТЧЁТ');
  log.info('Если код не приходит и SendCode вернул ошибку — смотри причину выше');
  log.info('Если SendCode УСПЕШЕН но код не приходит:');
  log.warn('  1. Проверь приложение Telegram (не SMS!) — там должно быть уведомление');
  log.warn('  2. Возможно номер в PHONE_NUMBER_FLOOD (слишком много попыток) — жди 24ч');
  log.warn('  3. Telegram мог решить не присылать код из-за подозрительного IP');
  log.warn('  4. Попробуй с мобильного интернета вместо Wi-Fi');

  rl.close();
  try { await client.disconnect(); } catch {}
  process.exit(0);
}

main().catch((e) => {
  console.error(`\n${C.red}Необработанная ошибка:${C.reset}`, e);
  rl.close();
  process.exit(1);
});
