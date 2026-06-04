import { Body, Controller, Delete, Get, Param, Post, Put, Request, UseGuards } from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { User } from '../entities/user.entity';
import { ProjectRole } from '../entities/project-member.entity';

@UseGuards(JwtAuthGuard)
@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Get()
  findAll(@Request() req: { user: User }) {
    return this.projectsService.findAllForUser(req.user);
  }

  @Get(':id')
  findOne(@Request() req: { user: User }, @Param('id') id: string) {
    return this.projectsService.findOne(req.user, id);
  }

  @Post()
  create(@Request() req: { user: User }, @Body() body: { name: string; description?: string; groupId?: string }) {
    return this.projectsService.create(req.user, body);
  }

  @Put(':id')
  update(
    @Request() req: { user: User },
    @Param('id') id: string,
    @Body() body: { name?: string; description?: string },
  ) {
    return this.projectsService.update(req.user, id, body);
  }

  @Delete(':id')
  remove(@Request() req: { user: User }, @Param('id') id: string) {
    return this.projectsService.remove(req.user, id);
  }

  @Get(':id/members')
  getMembers(@Request() req: { user: User }, @Param('id') id: string) {
    return this.projectsService.getMembers(req.user, id);
  }

  @Post(':id/members')
  addMember(
    @Request() req: { user: User },
    @Param('id') id: string,
    @Body() body: { userId: string; role?: ProjectRole },
  ) {
    return this.projectsService.addMember(req.user, id, body.userId, body.role || ProjectRole.EDITOR);
  }
}

