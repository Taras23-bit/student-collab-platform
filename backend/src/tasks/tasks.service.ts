import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task, TaskStatus } from '../entities/task.entity';
import { User } from '../entities/user.entity';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private tasksRepo: Repository<Task>,
    private projectsService: ProjectsService,
  ) {}

  async findByProject(user: User, projectId: string): Promise<Task[]> {
    await this.projectsService.findOne(user, projectId);
    return this.tasksRepo.find({
      where: { projectId },
      relations: { assignee: true },
      order: { createdAt: 'DESC' },
    });
  }

  async create(user: User, projectId: string, dto: { title: string; description?: string; assigneeId?: string; deadline?: string; status?: TaskStatus }): Promise<Task> {
    await this.projectsService.findOne(user, projectId);
    const task = this.tasksRepo.create({
      projectId,
      title: dto.title,
      description: dto.description,
      assigneeId: dto.assigneeId,
      deadline: dto.deadline,
      status: dto.status || TaskStatus.TODO,
    });
    return this.tasksRepo.save(task);
  }

  async updateStatus(user: User, id: string, status: TaskStatus): Promise<Task> {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException('Завдання не знайдено');
    await this.projectsService.findOne(user, task.projectId);
    task.status = status;
    return this.tasksRepo.save(task);
  }

  async update(user: User, id: string, dto: Partial<{ title: string; description: string; assigneeId: string; deadline: string; status: TaskStatus }>): Promise<Task> {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) throw new NotFoundException();
    await this.projectsService.findOne(user, task.projectId);
    Object.assign(task, dto);
    return this.tasksRepo.save(task);
  }

  async remove(user: User, id: string): Promise<void> {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) return;
    await this.projectsService.findOne(user, task.projectId);
    await this.tasksRepo.delete(id);
  }
}

