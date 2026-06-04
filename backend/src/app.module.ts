import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { join } from 'path';

import { User } from './entities/user.entity';
import { Group } from './entities/group.entity';
import { Project } from './entities/project.entity';
import { ProjectMember } from './entities/project-member.entity';
import { Document } from './entities/document.entity';
import { Task } from './entities/task.entity';
import { Message } from './entities/message.entity';
import { ProjectFile } from './entities/project-file.entity';

import { AuthModule } from './auth/auth.module';
import { ProjectsModule } from './projects/projects.module';
import { DocumentsModule } from './documents/documents.module';
import { TasksModule } from './tasks/tasks.module';
import { ChatModule } from './chat/chat.module';
import { FilesModule } from './files/files.module';
import { RealtimeModule } from './realtime/realtime.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRoot({
      type: 'better-sqlite3',
      database: join(__dirname, '..', 'data', 'collab.db'),
      entities: [
        User,
        Group,
        Project,
        ProjectMember,
        Document,
        Task,
        Message,
        ProjectFile,
      ],
      synchronize: true, // dev only; for prod use migrations
      logging: false,
    }),
    TypeOrmModule.forFeature([
      User,
      Group,
      Project,
      ProjectMember,
      Document,
      Task,
      Message,
      ProjectFile,
    ]),
    AuthModule,
    ProjectsModule,
    DocumentsModule,
    TasksModule,
    ChatModule,
    FilesModule,
    RealtimeModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
