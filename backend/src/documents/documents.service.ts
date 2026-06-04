import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from '../entities/document.entity';
import { ProjectMember } from '../entities/project-member.entity';
import { User } from '../entities/user.entity';
import { ProjectsService } from '../projects/projects.service';

@Injectable()
export class DocumentsService {
  constructor(
    @InjectRepository(Document)
    private docsRepo: Repository<Document>,
    @InjectRepository(ProjectMember)
    private membersRepo: Repository<ProjectMember>,
    private projectsService: ProjectsService,
  ) {}

  async findByProject(user: User, projectId: string): Promise<Document[]> {
    await this.projectsService.findOne(user, projectId); // access
    return this.docsRepo.find({
      where: { projectId },
      relations: { modifiedBy: true },
      order: { lastModified: 'DESC' },
    });
  }

  async create(user: User, projectId: string, dto: { title: string; content?: string }): Promise<Document> {
    await this.projectsService.findOne(user, projectId);
    const doc = this.docsRepo.create({
      projectId,
      title: dto.title,
      content: dto.content || JSON.stringify({ type: 'doc', content: [] }), // default empty tiptap doc
      modifiedById: user.id,
    });
    return this.docsRepo.save(doc);
  }

  async findOne(user: User, id: string): Promise<Document> {
    const doc = await this.docsRepo.findOne({ where: { id }, relations: { project: true, modifiedBy: true } });
    if (!doc) throw new NotFoundException('Документ не знайдено');
    await this.projectsService.findOne(user, doc.projectId); // access check
    return doc;
  }

  async updateContent(user: User, id: string, content: string): Promise<Document> {
    const doc = await this.findOne(user, id);
    // Any member can edit for collab
    doc.content = content;
    doc.modifiedById = user.id;
    const saved = await this.docsRepo.save(doc);
    return saved;
  }

  async updateTitle(user: User, id: string, title: string): Promise<Document> {
    const doc = await this.findOne(user, id);
    doc.title = title;
    return this.docsRepo.save(doc);
  }

  async remove(user: User, id: string): Promise<void> {
    const doc = await this.findOne(user, id);
    await this.docsRepo.delete(id);
  }
}

