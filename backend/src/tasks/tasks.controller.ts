import { Body, Controller, Delete, Get, Param, Post, Put, Request, UseGuards } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../entities/user.entity';
import { TaskStatus } from '../entities/task.entity';

@UseGuards(JwtAuthGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('project/:projectId')
  findByProject(@Request() req: { user: User }, @Param('projectId') projectId: string) {
    return this.tasksService.findByProject(req.user, projectId);
  }

  @Post('project/:projectId')
  create(
    @Request() req: { user: User },
    @Param('projectId') projectId: string,
    @Body() body: { title: string; description?: string; assigneeId?: string; deadline?: string; status?: TaskStatus },
  ) {
    return this.tasksService.create(req.user, projectId, body);
  }

  @Put(':id/status')
  updateStatus(@Request() req: { user: User }, @Param('id') id: string, @Body() body: { status: TaskStatus }) {
    return this.tasksService.updateStatus(req.user, id, body.status);
  }

  @Put(':id')
  update(@Request() req: { user: User }, @Param('id') id: string, @Body() body: any) {
    return this.tasksService.update(req.user, id, body);
  }

  @Delete(':id')
  remove(@Request() req: { user: User }, @Param('id') id: string) {
    return this.tasksService.remove(req.user, id);
  }
}

