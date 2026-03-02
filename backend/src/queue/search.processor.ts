import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { SearchService } from '../search/search.service';
import { TelegramService } from '../telegram/telegram.service';
import { PrismaService } from '../prisma.service';
import type { MessageMatch } from '../telegram/telegram.service';

@Processor('search')
export class SearchProcessor extends WorkerHost {
  private readonly logger = new Logger(SearchProcessor.name);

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

  async process(job: Job): Promise<{ resultCount: number }> {
    const { searchId } = job.data;
    this.logger.log(`Processing one-time search: ${searchId}`);

    const search = await this.prisma.search.findUnique({
      where: { id: searchId },
    });

    if (!search) {
      this.logger.warn(`Search ${searchId} not found — skipping`);
      return { resultCount: 0 };
    }

    await this.prisma.search.update({
      where: { id: searchId },
      data: { monitorStatus: 'RUNNING' },
    });

    let resultCount = 0;

    // Собираем все результаты сначала — потом пересылаем с задержкой
    const collectedResults: MessageMatch[] = [];

    await this.telegramService.searchMessages({
      groups: search.groups,
      keywords: search.keywords,
      blacklist: search.blacklist,
      dateFrom: search.dateFrom ?? undefined,
      dateTo: search.dateTo ?? undefined,
      onResult: async (msg) => {
        await this.searchService.saveResult({ searchId, ...msg });
        collectedResults.push(msg);
        resultCount++;
      },
    });

    await this.prisma.search.update({
      where: { id: searchId },
      data: { monitorStatus: search.isMonitoring ? 'RUNNING' : 'IDLE' },
    });

    this.logger.log(`Search ${searchId} complete: ${resultCount} results`);

    // Пересылаем исторические результаты по 1 сообщению в 1.5 секунды
    // Только если задан forwardTo
    if (search.forwardTo && collectedResults.length > 0) {
      this.logger.log(
        `Forwarding ${collectedResults.length} historical results to ${search.forwardTo} (1 per 1.5s)`,
      );

      for (let i = 0; i < collectedResults.length; i++) {
        const msg = collectedResults[i];
        try {
          await this.telegramService.forwardMessage(
            search.forwardTo,
            msg.text || '',
            msg.messageUrl,
          );
          this.logger.log(
            `Forwarded ${i + 1}/${collectedResults.length}: ${msg.messageUrl}`,
          );
        } catch (e: any) {
          this.logger.error(`Forward error: ${e.message}`);
        }

        // 1.5 секунды между сообщениями — Telegram разрешает ~20 сообщений в минуту
        if (i < collectedResults.length - 1) {
          await this.sleep(16000);
        }
      }

      this.logger.log(`All historical results forwarded to ${search.forwardTo}`);

      // Итоговое сообщение об окончании пересылки
      const summary = [
        `✅ Поиск завершён`,
        ``,
        `📊 Найдено объявлений: ${collectedResults.length}`,
        `🔑 Ключевые слова: ${search.keywords.join(', ')}`,
        `📋 Группы: ${search.groups.join(', ')}`,
        ``,
        `Все найденные объявления отображены выше.`,
      ].join('\n');

      await this.telegramService.forwardMessage(
        search.forwardTo,
        summary,
        '',
      );
    }

    return { resultCount };
  }
}
