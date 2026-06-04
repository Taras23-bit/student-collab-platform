import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProjectFile } from '../entities/project-file.entity';
import { User } from '../entities/user.entity';
import { ProjectsService } from '../projects/projects.service';
import * as fs from 'fs';
import * as path from 'path';

const UPLOAD_ROOT = path.join(process.cwd(), 'uploads');

@Injectable()
export class FilesService {
  constructor(
    @InjectRepository(ProjectFile)
    private filesRepo: Repository<ProjectFile>,
    private projectsService: ProjectsService,
  ) {
    if (!fs.existsSync(UPLOAD_ROOT)) fs.mkdirSync(UPLOAD_ROOT, { recursive: true });
  }

  async findByProject(user: User, projectId: string): Promise<ProjectFile[]> {
    await this.projectsService.findOne(user, projectId);
    return this.filesRepo.find({
      where: { projectId },
      relations: { uploadedBy: true },
      order: { createdAt: 'DESC' },
    });
  }

  async saveUploaded(
    user: User,
    projectId: string,
    file: Express.Multer.File,
  ): Promise<ProjectFile> {
    await this.projectsService.findOne(user, projectId);

    const projectDir = path.join(UPLOAD_ROOT, projectId);
    if (!fs.existsSync(projectDir)) fs.mkdirSync(projectDir, { recursive: true });

    const ext = path.extname(file.originalname);
    const storedName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    const dest = path.join(projectDir, storedName);
    fs.writeFileSync(dest, file.buffer);

    const rec = this.filesRepo.create({
      projectId,
      originalName: file.originalname,
      storedName,
      mimeType: file.mimetype,
      size: file.size,
      uploadedById: user.id,
    });
    return this.filesRepo.save(rec);
  }

  async getFilePath(user: User, id: string): Promise<{ filePath: string; record: ProjectFile }> {
    const rec = await this.filesRepo.findOne({ where: { id } });
    if (!rec) throw new NotFoundException('Файл не знайдено');
    await this.projectsService.findOne(user, rec.projectId);
    const filePath = path.join(UPLOAD_ROOT, rec.projectId, rec.storedName);
    return { filePath, record: rec };
  }

  async remove(user: User, id: string): Promise<void> {
    const { filePath, record } = await this.getFilePath(user, id);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await this.filesRepo.delete(id);
  }
}

