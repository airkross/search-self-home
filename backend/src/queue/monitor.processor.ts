import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { SearchService } from '../search/search.service';
import { TelegramService } from '../telegram/telegram.service';
import { PrismaService } from '../prisma.service';

@Processor('monitor', {
  lockDuration: 600_000,
  lockRenewTime: 120_000,
})
export class MonitorProcessor extends WorkerHost {
  private readonly logger = new Logger(MonitorProcessor.name);
  private readonly activeMonitors = new Map<string, () => void>();

  constructor(
    private readonly searchService: SearchService,
    private readonly telegramService: TelegramService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  private sleep(ms: number) {
    return new Promise((r) => setTimeout(r, ms));
  }

  async process(job: Job): Promise<void> {
    const { searchId } = job.data;
    this.logger.log(`Starting live monitor: ${searchId}`);

    const search = await this.prisma.search.findUnique({ where: { id: searchId } });
    if (!search || !search.isMonitoring) {
      this.logger.log(`Monitor ${searchId} skipped (not active)`);
      return;
    }

    if (this.activeMonitors.has(searchId)) {
      this.activeMonitors.get(searchId)!();
      this.activeMonitors.delete(searchId);
    }

    await this.prisma.search.update({
      where: { id: searchId },
      data: { monitorStatus: 'RUNNING' },
    });

    const monitorStartedAt = Date.now();
    this.logger.log(
      `Monitor gate: only messages newer than ${new Date(monitorStartedAt).toISOString()}`,
    );

    // Rate-limiter — 1 сообщение в 5 секунд
    let lastForwardAt = 0;

    const cleanup = await this.telegramService.startMonitor({
      searchId,
      groups: search.groups,
      keywords: search.keywords,
      blacklist: search.blacklist,
      onResult: async (msg) => {
        // Сохраняем в БД всегда
        await this.searchService.saveResult({ searchId, ...msg });

        if (!search.forwardTo) return;

        // Пересылаем ТОЛЬКО новые сообщения (не старше 60 секунд)
        const msgAgeMs = Date.now() - msg.postedAt.getTime();
        if (msgAgeMs > 60_000) {
          this.logger.log(
            `Skip forward (age ${Math.round(msgAgeMs / 1000)}s): ${msg.messageUrl}`,
          );
          return;
        }

        // Rate-limit между пересылками
        const sinceLast = Date.now() - lastForwardAt;
        if (sinceLast < 5000) await this.sleep(5000 - sinceLast);
        lastForwardAt = Date.now();

        this.logger.log(`Forwarding to ${search.forwardTo}: ${msg.messageUrl}`);
        await this.telegramService.forwardMessage(
          search.forwardTo,
          msg.text || '',
          msg.messageUrl,
        );
      },
    });

    this.activeMonitors.set(searchId, cleanup);
    this.logger.log(`Monitor ${searchId} is active, keeping job alive`);

    await new Promise<void>((resolve) => {
      const interval = setInterval(async () => {
        try {
          const s = await this.prisma.search.findUnique({ where: { id: searchId } });
          if (!s || !s.isMonitoring) {
            clearInterval(interval);
            const stopper = this.activeMonitors.get(searchId);
            if (stopper) { stopper(); this.activeMonitors.delete(searchId); }
            resolve();
          }
        } catch {
          clearInterval(interval);
          resolve();
        }
      }, 30_000);
    });
  }
}
