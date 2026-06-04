import { useEffect, useRef } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { io, Socket } from 'socket.io-client';
import type { RootState } from '../store';
import { upsertDocument, upsertTask } from '../store/projectsSlice';
import toast from 'react-hot-toast';

let socket: Socket | null = null;

export function useSocket() {
  const dispatch = useDispatch<any>();
  const { token, user } = useSelector((s: RootState) => s.auth);

  useEffect(() => {
    if (!user || !token) return;

    if (!socket) {
      socket = io('http://localhost:3000', {
        auth: {
          userId: user.id,
          fullName: user.fullName,
          email: user.email,
        },
        transports: ['websocket'],
      });

      socket.on('connect', () => console.log('socket connected'));
      socket.on('disconnect', () => console.log('socket disconnected'));

      // Realtime listeners
      socket.on('doc:updated', (data: any) => {
        dispatch(upsertDocument({
          id: data.documentId,
          projectId: '', // filled by caller if needed
          title: '',
          content: data.content,
          lastModified: data.lastModified,
          modifiedBy: data.modifiedBy,
        } as any));
      });

      socket.on('task:updated', (task: any) => {
        dispatch(upsertTask(task));
      });

      socket.on('chat:new', (msg: any) => {
        // handled in workspace component via state or toast
        toast.success(`Нове повідомлення від ${msg.author?.fullName || 'користувача'}`, { duration: 2000 });
      });

      socket.on('presence:update', (users: any[]) => {
        // can dispatch to ui slice if want global presence
      });
    }

    return () => {
      // keep socket alive across, or disconnect on logout handled elsewhere
    };
  }, [user, token, dispatch]);

  return socket;
}

export function getSocket() {
  return socket;
}
