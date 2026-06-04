import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';

export enum UserRole {
  STUDENT = 'student',
  TEACHER = 'teacher',
  ADMIN = 'admin',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true, length: 255 })
  email: string;

  @Column({ length: 255 })
  passwordHash: string;

  @Column({ length: 150 })
  fullName: string;

  @Column({
    type: 'text',
    enum: UserRole,
    default: UserRole.STUDENT,
  })
  role: UserRole;

  @CreateDateColumn()
  createdAt: Date;

  // Relations - use string ref to avoid circular import issues at load time
  @OneToMany('Project', (project: any) => project.owner)
  ownedProjects: any[];

  @OneToMany('ProjectMember', (member: any) => member.user)
  projectMemberships: any[];

  @OneToMany('Task', (task: any) => task.assignee)
  assignedTasks: any[];

  @OneToMany('Document', (doc: any) => doc.modifiedBy)
  modifiedDocuments: any[];
}
