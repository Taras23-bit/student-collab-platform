import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Group } from './group.entity';
import { Document } from './document.entity';
import { Task } from './task.entity';
import { ProjectMember } from './project-member.entity';
import { Message } from './message.entity';
import { ProjectFile } from './project-file.entity';

@Entity('projects')
export class Project {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description?: string;

  @Column({ nullable: true })
  groupId?: string;

  @ManyToOne(() => Group, (group) => group.projects, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'groupId' })
  group?: Group;

  @Column()
  ownerId: string;

  @ManyToOne(() => User, (user) => user.ownedProjects, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ownerId' })
  owner: User;

  @CreateDateColumn()
  createdAt: Date;

  @OneToMany(() => Document, (doc) => doc.project, { cascade: true })
  documents: Document[];

  @OneToMany(() => Task, (task) => task.project, { cascade: true })
  tasks: Task[];

  @OneToMany(() => ProjectMember, (member) => member.project, { cascade: true })
  members: ProjectMember[];

  @OneToMany(() => Message, (msg) => msg.project, { cascade: true })
  messages: Message[];

  @OneToMany(() => ProjectFile, (file) => file.project, { cascade: true })
  files: ProjectFile[];
}
