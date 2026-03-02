import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { SearchProcessor } from './search.processor';
import { MonitorProcessor } from './monitor.processor';
import { SearchModule } from '../search/search.module';
import { PrismaService } from '../prisma.service';

@Module({
  imports: [
    BullModule.registerQueue({ name: 'search' }),
    BullModule.registerQueue({ name: 'monitor' }),
    SearchModule,
  ],
  providers: [SearchProcessor, MonitorProcessor, PrismaService],
})
export class QueueModule {}
