/**
 * RESEND-SMS AUTH SCRIPT
 *
 * Запуск: cd backend && npx ts-node src/auth-sms.ts
 *
 * Что делает:
 * 1. SendCode → получает phoneCodeHash (тип App)
 * 2. ResendCode → принудительно переключает на SMS
 * 3. Ждёт ввода кода → возвращает SESSION_STRING
 */

import * as dotenv from 'dotenv';
import * as path from 'path';
import * as readline from 'readline';
import * as fs from 'fs';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const C = {
  reset: '\x1b[0m', red: '\x1b[31m', green: '\x1b[32m',
  yellow: '\x1b[33m', cyan: '\x1b[36m', bold: '\x1b[1m', dim: '\x1b[2m',
};
const ok   = (m: string) => console.log(`  ${C.green}✓ ${m}${C.reset}`);
const fail = (m: string) => console.log(`  ${C.red}✗ ${m}${C.reset}`);
const info = (m: string) => console.log(`  ${C.cyan}→ ${m}${C.reset}`);
const warn = (m: string) => console.log(`  ${C.yellow}⚠ ${m}${C.reset}`);
const step = (m: string) => console.log(`\n${C.bold}${C.cyan}[${m}]${C.reset}`);

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q: string): Promise<string> =>
  new Promise(r => rl.question(`  ${C.yellow}?${C.reset} ${q}: `, r));

function sleep(ms: number) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  console.log(`\n${C.bold}${C.cyan}  📱 TELEGRAM AUTH via SMS${C.reset}\n`);

  // ── Загрузка конфига ──────────────────────────────────────────────────────
  const apiId   = parseInt(process.env.TELEGRAM_API_ID  || '0');
  const apiHash = process.env.TELEGRAM_API_HASH || '';

  if (!apiId || !apiHash || apiHash === 'your_api_hash_here') {
    fail('TELEGRAM_API_ID или TELEGRAM_API_HASH не заданы в .env');
    rl.close(); process.exit(1);
  }
  ok(`API ID: ${apiId}, Hash: ${apiHash.slice(0,6)}...`);

  // ── Инициализация GramJS ──────────────────────────────────────────────────
  let TelegramClient: any, StringSession: any, Api: any, Logger: any;
  try {
    const tg = require('telegram');
    TelegramClient = tg.TelegramClient;
    StringSession  = tg.sessions.StringSession;
    Api            = tg.Api;
    Logger         = require('telegram/extensions/Logger').Logger;
  } catch (e: any) {
    fail(`Пакет telegram не установлен: ${e.message}`);
    rl.close(); process.exit(1);
  }

  // Создаём безмолвный логгер
  let logger: any;
  try {
    logger = new Logger(0); // LogLevel.NONE = 0
  } catch {
    logger = { info:()=>{}, debug:()=>{}, warn:()=>{}, error:()=>{}, setLevel:()=>{}, canSend:()=>false };
  }

  const client = new TelegramClient(
    new StringSession(''), apiId, apiHash,
    { connectionRetries: 5, retryDelay: 2000, autoReconnect: true, baseLogger: logger }
  );

  // ── Подключение ───────────────────────────────────────────────────────────
  step('Подключение к Telegram');
  try {
    await client.connect();
    ok('Подключено');
  } catch (e: any) {
    fail(`Не удалось подключиться: ${e.message}`);
    rl.close(); process.exit(1);
  }

  // ── Ввод номера ───────────────────────────────────────────────────────────
  const phone = (await ask('Номер телефона (+79494538496)')).trim();
  if (!phone) { fail('Номер не введён'); rl.close(); process.exit(1); }

  // ── SendCode ──────────────────────────────────────────────────────────────
  step('Шаг 1: Отправка запроса кода');
  let phoneCodeHash: string;
  let sentType: string;

  try {
    const sent = await client.invoke(
      new Api.auth.SendCode({
        phoneNumber: phone,
        apiId,
        apiHash,
        settings: new Api.CodeSettings({
          allowFlashcall: false,
          currentNumber:  false,
          allowAppHash:   true,
          allowMissedCall: false,
          allowFirebase:  false,
        }),
      })
    ) as any;

    phoneCodeHash = sent.phoneCodeHash;
    sentType      = sent.type?.className || 'unknown';
    ok(`SendCode успешен. Тип: ${sentType}`);
    info(`phoneCodeHash: ${phoneCodeHash.slice(0,8)}... (длина ${phoneCodeHash.length})`);
  } catch (e: any) {
    fail(`SendCode ошибка: ${e.message}`);
    diagnoseSendError(e.message);
    rl.close(); process.exit(1);
  }

  // ── Логика доставки ───────────────────────────────────────────────────────
  step('Шаг 2: Определение способа доставки');

  if (sentType === 'auth.SentCodeTypeApp') {
    warn('Telegram хочет отправить код в приложение (SentCodeTypeApp)');
    warn('Если он снова не придёт — принудительно запрашиваем SMS через ResendCode');
    console.log('');

    info('Жду 5 секунд — проверь Telegram прямо сейчас...');
    await sleep(5000);

    const checkApp = await ask('Код пришёл в приложение Telegram? (y/n)');

    if (checkApp.toLowerCase() !== 'y') {
      // ── Принудительный ResendCode → SMS ──────────────────────────────────
      step('Шаг 2b: ResendCode → принудительно SMS');
      info('Вызываю auth.ResendCode — Telegram переключится на SMS...');

      try {
        const resent = await client.invoke(
          new Api.auth.ResendCode({
            phoneNumber:   phone,
            phoneCodeHash: phoneCodeHash,
          })
        ) as any;

        const newType = resent.type?.className || 'unknown';
        phoneCodeHash = resent.phoneCodeHash || phoneCodeHash;

        info(`Новый тип доставки: ${newType}`);

        if (newType.toLowerCase().includes('sms')) {
          ok('✅ Telegram переключился на SMS! Жди сообщение на номер ' + phone);
        } else if (newType.toLowerCase().includes('call')) {
          ok('✅ Будет звонок на номер ' + phone + ' — последние цифры = код');
        } else if (newType.toLowerCase().includes('flash')) {
          ok('✅ Пропущенный звонок — последние цифры номера = код');
        } else if (newType === sentType) {
          warn('Тип не изменился — Telegram всё ещё шлёт в App');
          warn('Возможная причина: активных Telegram-сессий нет на других устройствах,');
          warn('поэтому Telegram не может переключить способ');
          warn('Попробуй через 1 час или с другим номером телефона');
        } else {
          info(`Тип изменился на: ${newType}`);
        }

        info(`Новый phoneCodeHash: ${phoneCodeHash.slice(0,8)}...`);

      } catch (e: any) {
        fail(`ResendCode ошибка: ${e.message}`);
        if (e.message?.includes('PHONE_CODE_EXPIRED') || e.message?.includes('SEND_CODE_UNAVAILABLE')) {
          warn('Предыдущий код истёк. Перезапусти скрипт.');
        } else if (e.message?.includes('FLOOD_WAIT')) {
          const sec = parseInt(e.message.match(/\d+/)?.[0] || '3600');
          warn(`FloodWait: нужно подождать ${Math.ceil(sec / 60)} минут`);
          warn(`Это подтверждает флуд-защиту. Жди ${Math.ceil(sec / 60)} мин и запусти снова.`);
        }
        rl.close(); process.exit(1);
      }
    }
  } else if (sentType.toLowerCase().includes('sms')) {
    ok('Код уже идёт по SMS на ' + phone);
  } else if (sentType.toLowerCase().includes('call')) {
    ok('Будет звонок на ' + phone);
  }

  // ── Ввод кода ─────────────────────────────────────────────────────────────
  step('Шаг 3: Ввод кода');
  console.log('');
  warn('Код действителен ~2 минуты. Введи быстро!');
  console.log('');

  const code = (await ask('Введи код (5 цифр)')).trim().replace(/\s/g, '');
  if (!code) { fail('Код не введён'); rl.close(); process.exit(1); }

  // ── SignIn ────────────────────────────────────────────────────────────────
  step('Шаг 4: Авторизация');
  try {
    await client.invoke(
      new Api.auth.SignIn({
        phoneNumber:   phone,
        phoneCodeHash: phoneCodeHash,
        phoneCode:     code,
      })
    );
    await finalize(client, phone);

  } catch (e: any) {
    if (e.message?.includes('SESSION_PASSWORD_NEEDED')) {
      warn('Требуется 2FA пароль');
      const pwd = await ask('Введи пароль 2FA');
      try {
        const { computeCheck } = require('telegram/Password');
        const pwdInfo = await client.invoke(new Api.account.GetPassword()) as any;
        const check   = await computeCheck(pwdInfo, pwd);
        await client.invoke(new Api.auth.CheckPassword({ password: check }));
        await finalize(client, phone);
      } catch (e2: any) {
        fail(`2FA ошибка: ${e2.message}`);
      }

    } else if (e.message?.includes('PHONE_CODE_INVALID')) {
      fail('Код неверный. Цифры без пробелов.');
    } else if (e.message?.includes('PHONE_CODE_EXPIRED')) {
      fail('Код истёк (2 минуты). Перезапусти скрипт.');
    } else {
      fail(`SignIn ошибка: ${e.message}`);
    }
  }

  rl.close();
  try { await client.disconnect(); } catch {}
}

async function finalize(client: any, phone: string) {
  const session = client.session.save() as unknown as string;

  // Сохраняем в файл на случай если терминал закроется
  const outFile = path.resolve(__dirname, '../../session_output.txt');
  fs.writeFileSync(outFile, `TELEGRAM_SESSION_STRING=${session}\n`, 'utf-8');

  console.log('');
  console.log(`  ${C.green}${C.bold}✅ АВТОРИЗАЦИЯ УСПЕШНА!${C.reset}`);
  console.log('');
  console.log(`  ${'═'.repeat(56)}`);
  console.log(`  Добавь в файл .env:`);
  console.log('');
  console.log(`  TELEGRAM_SESSION_STRING=${session}`);
  console.log(`  ${'═'.repeat(56)}`);
  console.log('');
  console.log(`  Также сохранено в файл: ${C.cyan}session_output.txt${C.reset}`);
  console.log(`  (в корне проекта search-self-home/)`);
  console.log('');

  // Автоматически вставляем в .env
  const envPath = path.resolve(__dirname, '../../.env');
  try {
    let envContent = fs.readFileSync(envPath, 'utf-8');
    if (envContent.includes('TELEGRAM_SESSION_STRING=')) {
      envContent = envContent.replace(
        /TELEGRAM_SESSION_STRING=.*/,
        `TELEGRAM_SESSION_STRING=${session}`
      );
    } else {
      envContent += `\nTELEGRAM_SESSION_STRING=${session}\n`;
    }
    fs.writeFileSync(envPath, envContent, 'utf-8');
    ok('.env обновлён автоматически!');
  } catch {
    warn('Не удалось обновить .env автоматически — вставь строку вручную');
  }
}

function diagnoseSendError(msg: string) {
  if (msg.includes('PHONE_NUMBER_INVALID'))    warn('Неверный формат номера. Используй +79161234567');
  if (msg.includes('PHONE_NUMBER_BANNED'))     warn('Номер заблокирован в Telegram');
  if (msg.includes('PHONE_NUMBER_FLOOD'))      warn('Флуд-защита по номеру. Жди 24 часа.');
  if (msg.includes('FLOOD_WAIT')) {
    const s = parseInt(msg.match(/\d+/)?.[0] || '3600');
    warn(`FloodWait: жди ${Math.ceil(s / 60)} минут`);
  }
  if (msg.includes('API_ID_INVALID'))          warn('Неверный TELEGRAM_API_ID');
  if (msg.includes('API_ID_PUBLISHED_FLOOD'))  warn('API ключи скомпрометированы — создай новые на my.telegram.org');
}

main().catch(e => {
  console.error(`\n${C.red}Ошибка: ${e.message}${C.reset}`);
  rl.close();
  process.exit(1);
});
