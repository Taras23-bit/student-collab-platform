import { Module } from '@nestjs/common';
import { RealtimeGateway } from './realtime.gateway';
import { DocumentsModule } from '../documents/documents.module';
import { TasksModule } from '../tasks/tasks.module';
import { ChatModule } from '../chat/chat.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Document } from '../entities/document.entity';
import { Task } from '../entities/task.entity';
import { Message } from '../entities/message.entity';

@Module({
  imports: [
    DocumentsModule,
    TasksModule,
    ChatModule,
    TypeOrmModule.forFeature([Document, Task, Message]),
  ],
  providers: [RealtimeGateway],
})
export class RealtimeModule {}
