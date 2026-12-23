import { Body, Controller, Post } from '@nestjs/common';
import { AssistantService } from './assistant.service';

@Controller('api/v1/assistant')
export class AssistantController {
  constructor(private readonly assistantService: AssistantService) {}

  @Post('chat')
  chat(@Body() body: { message: string; activeUserId?: string }) {
    return this.assistantService.processMessage(body.message || '', body.activeUserId);
  }
}
