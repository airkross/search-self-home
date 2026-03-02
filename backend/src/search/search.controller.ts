import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { SearchService } from './search.service';
import { CreateSearchDto } from './dto/create-search.dto';

@Controller('searches')
export class SearchController {
  private readonly logger = new Logger(SearchController.name);

  constructor(private readonly searchService: SearchService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  async createSearch(@Body() dto: CreateSearchDto) {
    this.logger.log(`Creating search with ${dto.groups.length} group(s)`);
    return this.searchService.createSearch(dto);
  }

  @Get()
  async listSearches() {
    return this.searchService.listSearches();
  }

  @Get(':id')
  async getSearch(@Param('id') id: string) {
    return this.searchService.getSearch(id);
  }

  @Get(':id/results')
  async getResults(@Param('id') id: string) {
    return this.searchService.getResults(id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteSearch(@Param('id') id: string) {
    return this.searchService.deleteSearch(id);
  }

  @Post(':id/stop-monitor')
  async stopMonitor(@Param('id') id: string) {
    return this.searchService.stopMonitor(id);
  }
}
