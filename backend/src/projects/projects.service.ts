import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Project } from '../entities/project.entity';
import { ProjectMember, ProjectRole } from '../entities/project-member.entity';
import { User, UserRole } from '../entities/user.entity';
import { Group } from '../entities/group.entity';

@Injectable()
export class ProjectsService {
  constructor(
    @InjectRepository(Project)
    private projectsRepo: Repository<Project>,
    @InjectRepository(ProjectMember)
    private membersRepo: Repository<ProjectMember>,
    @InjectRepository(User)
    private usersRepo: Repository<User>,
    @InjectRepository(Group)
    private groupsRepo: Repository<Group>,
  ) {}

  async create(user: User, dto: { name: string; description?: string; groupId?: string }): Promise<Project> {
    let groupId: string | undefined = undefined;
    if (dto.groupId) {
      const g = await this.groupsRepo.findOne({ where: { id: dto.groupId } });
      if (g) groupId = g.id;
    }

    const project = this.projectsRepo.create({
      name: dto.name,
      description: dto.description,
      ownerId: user.id,
      groupId,
    });

    const saved = await this.projectsRepo.save(project);

    // Owner is auto member with owner role
    await this.membersRepo.save(
      this.membersRepo.create({
        projectId: saved.id,
        userId: user.id,
        role: ProjectRole.OWNER,
      }),
    );

    return this.findOne(user, saved.id);
  }

  async findAllForUser(user: User): Promise<Project[]> {
    const memberships = await this.membersRepo.find({
      where: { userId: user.id },
      relations: { project: true },
    });

    const projectIds = memberships.map((m) => m.projectId);

    if (user.role === UserRole.ADMIN) {
      return this.projectsRepo.find({
        relations: { owner: true, members: { user: true } },
        order: { createdAt: 'DESC' },
      });
    }

    if (projectIds.length === 0) return [];

    return this.projectsRepo.find({
      where: { id: In(projectIds) },
      relations: { owner: true, members: { user: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(user: User, id: string): Promise<Project> {
    const project = await this.projectsRepo.findOne({
      where: { id },
      relations: { owner: true, members: { user: true }, group: true },
    });
    if (!project) throw new NotFoundException('Проєкт не знайдено');

    if (user.role === UserRole.ADMIN) return project;

    const isMember = project.members?.some((m) => m.userId === user.id);
    if (!isMember) throw new ForbiddenException('Немає доступу до проєкту');

    return project;
  }

  async update(user: User, id: string, dto: Partial<{ name: string; description: string }>): Promise<Project> {
    const project = await this.findOne(user, id);
    const membership = await this.getMembership(user.id, id);
    if (!membership || (membership.role !== ProjectRole.OWNER && membership.role !== ProjectRole.EDITOR)) {
      throw new ForbiddenException('Недостатньо прав для редагування');
    }

    if (dto.name) project.name = dto.name;
    if (dto.description !== undefined) project.description = dto.description;

    await this.projectsRepo.save(project);
    return this.findOne(user, id);
  }

  async remove(user: User, id: string): Promise<void> {
    const project = await this.findOne(user, id);
    const membership = await this.getMembership(user.id, id);
    if (!membership || membership.role !== ProjectRole.OWNER) {
      if (user.role !== UserRole.ADMIN) {
        throw new ForbiddenException('Тільки власник або адмін може видаляти проєкт');
      }
    }
    await this.projectsRepo.delete(id);
  }

  async addMember(user: User, projectId: string, memberUserId: string, role: ProjectRole = ProjectRole.EDITOR) {
    const project = await this.findOne(user, projectId); // checks access
    const membership = await this.getMembership(user.id, projectId);
    if (!membership || (membership.role !== ProjectRole.OWNER && user.role !== UserRole.ADMIN)) {
      throw new ForbiddenException('Тільки власник може додавати учасників');
    }

    const targetUser = await this.usersRepo.findOne({ where: { id: memberUserId } });
    if (!targetUser) throw new NotFoundException('Користувача не знайдено');

    const existing = await this.membersRepo.findOne({ where: { projectId, userId: memberUserId } });
    if (existing) return existing;

    return this.membersRepo.save(
      this.membersRepo.create({ projectId, userId: memberUserId, role }),
    );
  }

  async getMembers(user: User, projectId: string) {
    await this.findOne(user, projectId); // access check
    return this.membersRepo.find({
      where: { projectId },
      relations: { user: true },
      order: { joinedAt: 'ASC' },
    });
  }

  private async getMembership(userId: string, projectId: string): Promise<ProjectMember | null> {
    return this.membersRepo.findOne({ where: { userId, projectId } });
  }
}

