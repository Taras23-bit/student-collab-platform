import { Body, Controller, Delete, Get, Param, Post, Put, Request, UseGuards } from '@nestjs/common';
import { DocumentsService } from './documents.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../entities/user.entity';

@UseGuards(JwtAuthGuard)
@Controller('documents')
export class DocumentsController {
  constructor(private readonly docsService: DocumentsService) {}

  @Get('project/:projectId')
  findByProject(@Request() req: { user: User }, @Param('projectId') projectId: string) {
    return this.docsService.findByProject(req.user, projectId);
  }

  @Post('project/:projectId')
  create(
    @Request() req: { user: User },
    @Param('projectId') projectId: string,
    @Body() body: { title: string; content?: string },
  ) {
    return this.docsService.create(req.user, projectId, body);
  }

  @Get(':id')
  findOne(@Request() req: { user: User }, @Param('id') id: string) {
    return this.docsService.findOne(req.user, id);
  }

  @Put(':id/content')
  updateContent(@Request() req: { user: User }, @Param('id') id: string, @Body() body: { content: string }) {
    return this.docsService.updateContent(req.user, id, body.content);
  }

  @Put(':id')
  updateTitle(@Request() req: { user: User }, @Param('id') id: string, @Body() body: { title: string }) {
    return this.docsService.updateTitle(req.user, id, body.title);
  }

  @Delete(':id')
  remove(@Request() req: { user: User }, @Param('id') id: string) {
    return this.docsService.remove(req.user, id);
  }
}

