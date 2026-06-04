import { Body, Controller, Get, Param, Post, Query, Request, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../entities/user.entity';

@UseGuards(JwtAuthGuard)
@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get('project/:projectId')
  getHistory(
    @Request() req: { user: User },
    @Param('projectId') projectId: string,
    @Query('limit') limit?: string,
  ) {
    return this.chatService.getHistory(req.user, projectId, limit ? parseInt(limit) : 100);
  }

  @Post('project/:projectId')
  async post(
    @Request() req: { user: User },
    @Param('projectId') projectId: string,
    @Body() body: { content: string },
  ) {
    const msg = await this.chatService.create(req.user, projectId, body.content);
    return msg;
  }
}

