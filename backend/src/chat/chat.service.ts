import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Message } from '../entities/message.entity';
import { User } from '../entities/user.entity';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(Message)
    private msgRepo: Repository<Message>,
    private projectsService: ProjectsService,
  ) {}

  async getHistory(user: User, projectId: string, limit = 100): Promise<Message[]> {
    await this.projectsService.findOne(user, projectId);
    return this.msgRepo.find({
      where: { projectId },
      relations: { author: true },
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  async create(user: User, projectId: string, content: string): Promise<Message> {
    await this.projectsService.findOne(user, projectId);
    const msg = this.msgRepo.create({
      projectId,
      authorId: user.id,
      content: content.trim(),
    });
    return this.msgRepo.save(msg);
  }
}

