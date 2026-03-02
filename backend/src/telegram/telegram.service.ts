import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { NewMessage, NewMessageEvent } from 'telegram/events';
import { getTelegramClient, disconnectTelegramClient } from './telegram.client';

export interface MessageMatch {
  messageId: number;
  groupUsername: string;
  groupTitle: string;
  senderName: string;
  text: string;
  price: string | null;
  photoUrls: string[];
  messageUrl: string;
  postedAt: Date;
}

@Injectable()
export class TelegramService implements OnModuleDestroy {
  private readonly logger = new Logger(TelegramService.name);

  async onModuleDestroy() {
    await disconnectTelegramClient();
  }

  private extractPrice(text: string): string | null {
    const patterns = [
      /[\$€£₴₽]\s*[\d\s]{3,10}/,
      /[\d\s]{3,10}\s*(?:USD|EUR|UAH|RUB|грн|руб|€|\$|£)/i,
      /\d+\s*(?:тыс|тис|к)\s*(?:грн|руб|€|\$)?/i,
    ];
    for (const p of patterns) {
      const m = text.match(p);
      if (m) return m[0].trim();
    }
    return null;
  }

  private normalizeGroupId(raw: string): string {
    return raw
      .replace(/https?:\/\/t\.me\//i, '')
      .replace(/^t\.me\//i, '')
      .replace(/^@/, '')
      .split('?')[0]
      .trim();
  }

  matchesKeywords(text: string, keywords: string[], blacklist: string[]): boolean {
    const lower = text.toLowerCase();
    for (const word of blacklist) {
      if (lower.includes(word.toLowerCase())) return false;
    }
    for (const keyword of keywords) {
      const orTerms = keyword.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean);
      if (!orTerms.some((term) => lower.includes(term))) return false;
    }
    return true;
  }

  private sleep(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  // ─── One-time search ───────────────────────────────────────────────────────
  // НИКАКОЙ пересылки здесь — только поиск и onResult callback

  async searchMessages(params: {
    groups: string[];
    keywords: string[];
    blacklist: string[];
    dateFrom?: Date;
    dateTo?: Date;
    onResult: (msg: MessageMatch) => Promise<void>;
  }): Promise<void> {
    const client = await getTelegramClient();
    const { groups, keywords, blacklist, dateFrom, dateTo, onResult } = params;

    for (const rawGroup of groups) {
      const groupId = this.normalizeGroupId(rawGroup);
      this.logger.log(`Scanning: ${groupId}`);

      try {
        let entity: any;
        try {
          entity = await client.getEntity(groupId);
        } catch (e: any) {
          this.logger.warn(`Cannot resolve ${groupId}: ${e.message}`);
          continue;
        }

        const groupTitle: string = entity.title || entity.username || groupId;
        const username: string = entity.username || groupId;
        let count = 0;
        const iterOpts: any = { limit: 1000 };

        if (dateTo) iterOpts.offsetDate = Math.floor(dateTo.getTime() / 1000);

        for await (const message of client.iterMessages(entity, iterOpts)) {
          if (!message.message) continue;
          const msgDate = new Date(message.date * 1000);
          if (dateTo && msgDate > dateTo) continue;
          if (dateFrom && msgDate < dateFrom) break;
          if (!this.matchesKeywords(message.message, keywords, blacklist)) continue;

          await onResult({
            messageId: message.id,
            groupUsername: username,
            groupTitle,
            senderName: (message.sender as any)?.firstName || 'Unknown',
            text: message.message,
            price: this.extractPrice(message.message),
            photoUrls: [],
            messageUrl: `https://t.me/${username}/${message.id}`,
            postedAt: msgDate,
          });
          count++;
          if (count % 100 === 0) await this.sleep(16000);
        }

        this.logger.log(`${groupId}: ${count} matching messages`);
      } catch (e: any) {
        if (e.code === 420 || e.message?.includes('FLOOD_WAIT')) {
          const wait = parseInt(e.message?.match(/\d+/)?.[0] || '30') * 1000;
          this.logger.warn(`Flood wait ${groupId}: ${wait}ms`);
          await this.sleep(wait);
        } else {
          this.logger.error(`Error in ${groupId}: ${e.message}`);
        }
      }
    }
  }

  // ─── Live monitor ──────────────────────────────────────────────────────────
  // forwardTo УБРАН — пересылкой управляет monitor.processor.ts
  // Это единственное место где регистрируется NewMessage handler

  async startMonitor(params: {
    searchId: string;
    groups: string[];
    keywords: string[];
    blacklist: string[];
    onResult: (msg: MessageMatch) => Promise<void>;
  }): Promise<() => void> {
    const client = await getTelegramClient();
    const { groups, keywords, blacklist, onResult } = params;

    const watchedUsernames = new Set(
      groups.map((g) => this.normalizeGroupId(g).toLowerCase()),
    );

    // Граница времени — игнорируем всё что старше момента запуска
    const monitorStartTs = Math.floor(Date.now() / 1000);

    this.logger.log(
      `Monitor started: ${watchedUsernames.size}/${groups.length} groups for search ${params.searchId}`,
    );

    const handler = async (event: NewMessageEvent) => {
      try {
        const message = event.message;
        if (!message?.message) return;

        // Отсекаем старые сообщения — только реально новые
        if (message.date < monitorStartTs) return;

        let chat: any;
        try { chat = await message.getChat(); } catch { return; }

        const username: string = (chat?.username || '').toLowerCase();
        if (watchedUsernames.size > 0 && !watchedUsernames.has(username)) return;
        if (!this.matchesKeywords(message.message, keywords, blacklist)) return;

        await onResult({
          messageId: message.id,
          groupUsername: username,
          groupTitle: chat?.title || username,
          senderName: (message.sender as any)?.firstName || 'Unknown',
          text: message.message,
          price: this.extractPrice(message.message),
          photoUrls: [],
          messageUrl: `https://t.me/${username}/${message.id}`,
          postedAt: new Date(message.date * 1000),
        });
      } catch (e: any) {
        this.logger.error(`Monitor handler error: ${e.message}`);
      }
    };

    client.addEventHandler(handler, new NewMessage({}));

    return () => {
      client.removeEventHandler(handler, new NewMessage({}));
      this.logger.log(`Monitor stopped for search ${params.searchId}`);
    };
  }

  // ─── Forward ───────────────────────────────────────────────────────────────
  // Реальное ожидание FloodWait вместо немедленного повтора

  async forwardMessage(targetChat: string, text: string, messageUrl: string): Promise<void> {
    const client = await getTelegramClient();
    const normalized = this.normalizeGroupId(targetChat);
    const msg = messageUrl ? `${text}\n\n🔗 ${messageUrl}` : text;

    let attempts = 0;
    while (attempts < 3) {
      try {
        await client.sendMessage(normalized, { message: msg });
        this.logger.log(`Forwarded to ${normalized}`);
        return;
      } catch (e: any) {
        const errMsg: string = e.message || '';
        if (errMsg.includes('FLOOD_WAIT')) {
          const waitSec = parseInt(errMsg.match(/\d+/)?.[0] || '60');
          this.logger.warn(`FloodWait ${waitSec}s — sleeping before retry`);
          await this.sleep(waitSec * 1000 + 2000);
          attempts++;
        } else {
          this.logger.error(`Forward failed: ${errMsg}`);
          return;
        }
      }
    }
    this.logger.error(`Forward gave up after 3 attempts`);
  }
}
