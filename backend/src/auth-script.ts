/**
 * Run ONCE to authorize your Telegram account and get SESSION_STRING.
 *
 * Usage:
 *   cd backend
 *   npx ts-node src/auth-script.ts
 *
 * Then copy TELEGRAM_SESSION_STRING=... into your .env file.
 */

import * as dotenv from 'dotenv';
dotenv.config({ path: '../.env' });

import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import * as readline from 'readline';

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function ask(question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, (a) => resolve(a)));
}

async function main() {
  const apiId = parseInt(process.env.TELEGRAM_API_ID || '0');
  const apiHash = process.env.TELEGRAM_API_HASH || '';

  if (!apiId || !apiHash) {
    console.error(
      '\n❌ TELEGRAM_API_ID and TELEGRAM_API_HASH not found in .env\n',
    );
    console.error('1. Go to https://my.telegram.org');
    console.error('2. Create an app → copy API ID and API Hash');
    console.error('3. Paste them into ../.env\n');
    process.exit(1);
  }

  console.log('\n🏠 Search Self Home — Telegram Auth\n');
  console.log('This will connect your Telegram account as a userbot.');
  console.log(
    'Your account will only READ public groups — it will NOT post anything.\n',
  );

  const client = new TelegramClient(new StringSession(''), apiId, apiHash, {
    connectionRetries: 3,
  });

  await client.start({
    phoneNumber: async () => await ask('📱 Enter your phone number (e.g. +7...): '),
    password: async () => await ask('🔐 Enter 2FA password (press Enter if none): '),
    phoneCode: async () => await ask('📨 Enter the code from Telegram: '),
    onError: (err) => {
      console.error('\n❌ Auth error:', err.message);
    },
  });

  const session = client.session.save() as unknown as string;

  console.log('\n✅ Authorization successful!\n');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('Copy this line into your .env file:\n');
  console.log(`TELEGRAM_SESSION_STRING=${session}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('\n⚠️  Keep this string private — it grants full account access!\n');

  rl.close();
  await client.disconnect();
  process.exit(0);
}

main().catch((e) => {
  console.error('Fatal error:', e);
  process.exit(1);
});
