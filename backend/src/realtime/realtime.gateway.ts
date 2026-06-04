import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Injectable } from '@nestjs/common';
import { DocumentsService } from '../documents/documents.service';
import { TasksService } from '../tasks/tasks.service';
import { ChatService } from '../chat/chat.service';
import { TaskStatus } from '../entities/task.entity';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Document } from '../entities/document.entity';

interface AuthenticatedSocket extends Socket {
  user?: { id: string; fullName: string; email: string };
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  },
})
@Injectable()
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private presence: Map<string, Map<string, { id: string; fullName: string; socketId: string }>> = new Map();

  constructor(
    private documentsService: DocumentsService,
    private tasksService: TasksService,
    private chatService: ChatService,
    @InjectRepository(Document)
    private docsRepo: Repository<Document>,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    const { userId, fullName, email } = client.handshake.auth || {};
    if (userId) {
      client.user = { id: userId, fullName: fullName || 'User', email: email || '' };
    }
    console.log('WS connected', client.id, client.user?.id);
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.presence.forEach((users, projectId) => {
      if (client.user && users.has(client.user.id)) {
        users.delete(client.user.id);
        this.server.to(`project:${projectId}`).emit('presence:update', Array.from(users.values()));
      }
    });
    console.log('WS disconnected', client.id);
  }

  private getProjectRoom(projectId: string) {
    return `project:${projectId}`;
  }

  @SubscribeMessage('joinProject')
  async handleJoin(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { projectId: string },
  ) {
    const { projectId } = data;
    if (!client.user) return { error: 'no auth' };

    const room = this.getProjectRoom(projectId);
    client.join(room);

    if (!this.presence.has(projectId)) this.presence.set(projectId, new Map());
    const usersMap = this.presence.get(projectId)!;
    usersMap.set(client.user.id, {
      id: client.user.id,
      fullName: client.user.fullName,
      socketId: client.id,
    });

    this.server.to(room).emit('presence:update', Array.from(usersMap.values()));
    return { ok: true, room, presence: Array.from(usersMap.values()) };
  }

  @SubscribeMessage('leaveProject')
  handleLeave(@ConnectedSocket() client: AuthenticatedSocket, @MessageBody() data: { projectId: string }) {
    const { projectId } = data;
    const room = this.getProjectRoom(projectId);
    client.leave(room);

    if (client.user && this.presence.has(projectId)) {
      this.presence.get(projectId)!.delete(client.user.id);
      this.server.to(room).emit('presence:update', Array.from(this.presence.get(projectId)!.values()));
    }
  }

  @SubscribeMessage('doc:update')
  async handleDocUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { documentId: string; projectId: string; content: string; title?: string },
  ) {
    if (!client.user) return;
    const { documentId, projectId, content, title } = data;

    try {
      const updated = await this.documentsService.updateContent(
        { id: client.user.id } as any,
        documentId,
        content,
      );
      if (title) {
        await this.documentsService.updateTitle({ id: client.user.id } as any, documentId, title);
      }

      this.server.to(this.getProjectRoom(projectId)).emit('doc:updated', {
        documentId,
        content: updated.content,
        lastModified: updated.lastModified,
        modifiedBy: { id: client.user.id, fullName: client.user.fullName },
      });
    } catch (e) {}
  }

  @SubscribeMessage('task:updateStatus')
  async handleTaskStatus(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { taskId: string; projectId: string; status: TaskStatus },
  ) {
    if (!client.user) return;
    try {
      const updated = await this.tasksService.updateStatus({ id: client.user.id } as any, data.taskId, data.status);
      this.server.to(this.getProjectRoom(data.projectId)).emit('task:updated', updated);
    } catch (e) {}
  }

  @SubscribeMessage('task:update')
  async handleTaskUpdate(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { taskId: string; projectId: string; patch: any },
  ) {
    if (!client.user) return;
    try {
      const updated = await this.tasksService.update({ id: client.user.id } as any, data.taskId, data.patch);
      this.server.to(this.getProjectRoom(data.projectId)).emit('task:updated', updated);
    } catch (e) {}
  }

  @SubscribeMessage('chat:send')
  async handleChatSend(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { projectId: string; content: string },
  ) {
    if (!client.user || !data.content?.trim()) return;
    try {
      const msg = await this.chatService.create({ id: client.user.id } as any, data.projectId, data.content);
      const fullMsg = { ...msg, author: { id: client.user.id, fullName: client.user.fullName } };
      this.server.to(this.getProjectRoom(data.projectId)).emit('chat:new', fullMsg);
    } catch (e) {}
  }

  @SubscribeMessage('presence:cursor')
  handleCursor(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { projectId: string; documentId?: string; position: any },
  ) {
    if (!client.user) return;
    const room = this.getProjectRoom(data.projectId);
    client.to(room).emit('presence:cursor', {
      userId: client.user.id,
      fullName: client.user.fullName,
      documentId: data.documentId,
      position: data.position,
    });
  }
}

