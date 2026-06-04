import { Controller, Get, Param, Post, Delete, Request, UseGuards, UseInterceptors, UploadedFile, Res, StreamableFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FilesService } from './files.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../entities/user.entity';
import type { Response } from 'express';
import * as fs from 'fs';

@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get('project/:projectId')
  findByProject(@Request() req: { user: User }, @Param('projectId') projectId: string) {
    return this.filesService.findByProject(req.user, projectId);
  }

  @Post('project/:projectId')
  @UseInterceptors(FileInterceptor('file'))
  upload(
    @Request() req: { user: User },
    @Param('projectId') projectId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.filesService.saveUploaded(req.user, projectId, file);
  }

  @Get(':id/download')
  async download(
    @Request() req: { user: User },
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const { filePath, record } = await this.filesService.getFilePath(req.user, id);
    const stream = fs.createReadStream(filePath);
    res.set({
      'Content-Disposition': `attachment; filename="${encodeURIComponent(record.originalName)}"`,
      'Content-Type': record.mimeType,
    });
    return new StreamableFile(stream) as any;
  }

  @Delete(':id')
  remove(@Request() req: { user: User }, @Param('id') id: string) {
    return this.filesService.remove(req.user, id);
  }
}

