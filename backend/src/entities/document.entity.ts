import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Project } from './project.entity';
import { User } from './user.entity';

@Entity('documents')
export class Document {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  projectId: string;

  @ManyToOne(() => Project, (project) => project.documents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'projectId' })
  project: Project;

  @Column({ length: 255 })
  title: string;

  // Store TipTap JSON or plain text/ rich as JSON string for simplicity and collab
  @Column({ type: 'text', nullable: true })
  content: string; // JSON string of editor state

  @UpdateDateColumn()
  lastModified: Date;

  @Column({ nullable: true })
  modifiedById?: string;

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'modifiedById' })
  modifiedBy?: User;

  @CreateDateColumn()
  createdAt: Date;
}
