import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

const logger = new Logger('TelegramClient');

let client: TelegramClient | null = null;

export async function getTelegramClient(): Promise<TelegramClient> {
  if (client && client.connected) {
    return client;
  }

  const apiId = parseInt(process.env.TELEGRAM_API_ID || '0');
  const apiHash = process.env.TELEGRAM_API_HASH || '';

  if (!apiId || !apiHash) {
    throw new Error(
      'TELEGRAM_API_ID and TELEGRAM_API_HASH must be set in .env',
    );
  }

  // Load session: env first, then file
  let sessionString = process.env.TELEGRAM_SESSION_STRING || '';
  const sessionDir = process.env.SESSION_DIR || './sessions';
  const sessionFilePath = path.join(sessionDir, 'session.txt');

  if (!sessionString && fs.existsSync(sessionFilePath)) {
    sessionString = fs.readFileSync(sessionFilePath, 'utf-8').trim();
    logger.log('Session loaded from file');
  }

  const session = new StringSession(sessionString);

  client = new TelegramClient(session, apiId, apiHash, {
    connectionRetries: 5,
    retryDelay: 2000,
    autoReconnect: true,
  });

  await client.connect();

  if (!(await client.isUserAuthorized())) {
    throw new Error(
      'Telegram client not authorized. Run: npm run auth (backend/src/auth-script.ts)',
    );
  }

  // Persist updated session
  const newSession = client.session.save() as unknown as string;
  if (newSession) {
    fs.mkdirSync(sessionDir, { recursive: true });
    fs.writeFileSync(sessionFilePath, newSession, 'utf-8');
  }

  logger.log('✅ Telegram client connected and authorized');
  return client;
}

export async function disconnectTelegramClient() {
  if (client) {
    await client.disconnect();
    client = null;
    logger.log('Telegram client disconnected');
  }
}
