import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import { MeetingsService } from './meetings.service';
import { MeetingMinuteRecord } from '../../common/database/v3-store.service';

@Controller('api/v1/meetings')
export class MeetingsController {
  constructor(private readonly meetingsService: MeetingsService) {}

  @Get()
  findAll() {
    return this.meetingsService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.meetingsService.findOne(id);
  }

  @Post()
  create(@Body() payload: Partial<MeetingMinuteRecord>) {
    return this.meetingsService.create(payload);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() payload: Partial<MeetingMinuteRecord>) {
    return this.meetingsService.update(id, payload);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.meetingsService.remove(id);
  }

  @Post(':id/sync-tasks')
  syncTasks(@Param('id') id: string) {
    return this.meetingsService.syncActionItemsToTasks(id);
  }

  @Get(':id/export/docx')
  async exportDocx(@Param('id') id: string, @Res() res: Response) {
    const { buffer, filename } = await this.meetingsService.exportDocx(id);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buffer);
  }
}
