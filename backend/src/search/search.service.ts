import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma.service';
import { CreateSearchDto } from './dto/create-search.dto';

@Injectable()
export class SearchService {
  private readonly logger = new Logger(SearchService.name);

  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue('search') private readonly searchQueue: Queue,
    @InjectQueue('monitor') private readonly monitorQueue: Queue,
  ) {}

  async createSearch(dto: CreateSearchDto) {
    const search = await this.prisma.search.create({
      data: {
        groups: dto.groups,
        keywords: dto.keywords,
        blacklist: dto.blacklist || [],
        dateFrom: dto.dateFrom ? new Date(dto.dateFrom) : null,
        dateTo: dto.dateTo ? new Date(dto.dateTo) : null,
        isMonitoring: dto.isMonitoring || false,
        forwardTo: dto.forwardTo || null,
      },
    });

    // Enqueue one-time search job
    await this.searchQueue.add(
      'run-search',
      { searchId: search.id },
      {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      },
    );

    // Enqueue ongoing monitor if requested
    if (dto.isMonitoring) {
      await this.monitorQueue.add(
        'start-monitor',
        { searchId: search.id },
        {
          jobId: `monitor-${search.id}`,
          removeOnComplete: false,
        },
      );
    }

    this.logger.log(`Search ${search.id} created and enqueued`);
    return search;
  }

  async listSearches() {
    return this.prisma.search.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { results: true } } },
    });
  }

  async getSearch(id: string) {
    const search = await this.prisma.search.findUnique({
      where: { id },
      include: { _count: { select: { results: true } } },
    });
    if (!search) throw new NotFoundException(`Search ${id} not found`);
    return search;
  }

  async getResults(id: string) {
    return this.prisma.searchResult.findMany({
      where: { searchId: id },
      orderBy: { postedAt: 'desc' },
    });
  }

  async deleteSearch(id: string) {
    await this.prisma.search.delete({ where: { id } });
  }

  async stopMonitor(id: string) {
    await this.prisma.search.update({
      where: { id },
      data: { monitorStatus: 'PAUSED', isMonitoring: false },
    });

    try {
      const job = await this.monitorQueue.getJob(`monitor-${id}`);
      if (job) await job.remove();
    } catch {
      // Job already gone
    }

    return { message: 'Monitor stopped' };
  }

  async saveResult(data: {
    searchId: string;
    messageId: number;
    groupUsername: string;
    groupTitle?: string;
    senderName?: string;
    text?: string;
    price?: string;
    photoUrls?: string[];
    messageUrl: string;
    postedAt: Date;
  }) {
    try {
      return await this.prisma.searchResult.upsert({
        where: {
          searchId_groupUsername_messageId: {
            searchId: data.searchId,
            groupUsername: data.groupUsername,
            messageId: data.messageId,
          },
        },
        update: {},
        create: {
          searchId: data.searchId,
          messageId: data.messageId,
          groupUsername: data.groupUsername,
          groupTitle: data.groupTitle,
          senderName: data.senderName,
          text: data.text,
          price: data.price,
          photoUrls: data.photoUrls || [],
          messageUrl: data.messageUrl,
          postedAt: data.postedAt,
        },
      });
    } catch (e) {
      // Duplicate — skip silently
      this.logger.debug(`Duplicate result skipped: ${e.message}`);
    }
  }
}
