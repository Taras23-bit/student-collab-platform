import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Tabs, Tab, Typography, Paper, TextField, Button, List, ListItem, ListItemText, ListItemButton, IconButton, Grid, Chip,
  Dialog, DialogTitle, DialogContent, DialogActions,
} from '@mui/material';
import { Send, UploadFile } from '@mui/icons-material';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import type { DropResult } from '@hello-pangea/dnd';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Editor } from '@monaco-editor/react';
import type { RootState } from '../store';
import { fetchProject, fetchDocuments, fetchTasks, upsertDocument, upsertTask } from '../store/projectsSlice';
import api from '../api/client';
import { getSocket } from '../hooks/useSocket';
import type { Document as DocType } from '../store/projectsSlice';

const TABS = ['documents', 'code', 'tasks', 'chat', 'files', 'members'] as const;
type TabKey = typeof TABS[number];

const statusLabels: Record<string, string> = { todo: 'To Do', in_progress: 'В процесі', done: 'Готово' };

export default function ProjectWorkspace() {
  const { id: projectId } = useParams<{ id: string }>();
  const dispatch = useDispatch<any>();
  const { current, documents, tasks } = useSelector((s: RootState) => s.projects);
  const { user, token } = useSelector((s: RootState) => s.auth);
  const themeMode = useSelector((s: RootState) => s.ui.themeMode);
  const [tab, setTab] = useState<TabKey>('documents');

  const [messages, setMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [files, setFiles] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);

  // TipTap editor for documents
  const [currentDoc, setCurrentDoc] = useState<DocType | null>(null);
  const editor = useEditor({
    extensions: [StarterKit],
    content: currentDoc?.content ? JSON.parse(currentDoc.content) : { type: 'doc', content: [] },
    onUpdate: ({ editor }) => {
      if (!currentDoc || !projectId) return;
      const json = editor.getJSON();
      const contentStr = JSON.stringify(json);
      // debounce emit
      const sock = getSocket();
      sock?.emit('doc:update', { documentId: currentDoc.id, projectId, content: contentStr });
      // also save via rest (optimistic)
      api.put(`/documents/${currentDoc.id}/content`, { content: contentStr }).catch(() => {});
      dispatch(upsertDocument({ ...currentDoc, content: contentStr } as any));
    },
  });

  // Monaco for code
  const [codeContent, setCodeContent] = useState('// Введіть код тут\nconsole.log("Hello collab");');
  const [codeLang, setCodeLang] = useState('javascript');

  // Load project + data
  useEffect(() => {
    if (!projectId) return;
    dispatch(fetchProject(projectId));
    dispatch(fetchDocuments(projectId));
    dispatch(fetchTasks(projectId));

    // load extra
    api.get(`/chat/project/${projectId}`).then(r => setMessages(r.data)).catch(() => {});
    api.get(`/files/project/${projectId}`).then(r => setFiles(r.data)).catch(() => {});
    api.get(`/projects/${projectId}/members`).then(r => setMembers(r.data)).catch(() => {});

    // join realtime room
    const sock = getSocket();
    if (sock && user) {
      sock.emit('joinProject', { projectId });

      // listeners scoped to this workspace
      const onDoc = (d: any) => {
        if (d.documentId === currentDoc?.id) {
          // update editor if not focused? simple: always set
          if (editor && d.content) {
            try {
              const parsed = JSON.parse(d.content);
              editor.commands.setContent(parsed, false);
            } catch {}
          }
        }
        dispatch(upsertDocument({ id: d.documentId, content: d.content, lastModified: d.lastModified, modifiedBy: d.modifiedBy, projectId: projectId!, title: '' } as any));
      };
      const onTask = (t: any) => dispatch(upsertTask(t));
      const onChat = (m: any) => setMessages(prev => [...prev, m]);

      sock.on('doc:updated', onDoc);
      sock.on('task:updated', onTask);
      sock.on('chat:new', onChat);

      return () => {
        sock.emit('leaveProject', { projectId });
        sock.off('doc:updated', onDoc);
        sock.off('task:updated', onTask);
        sock.off('chat:new', onChat);
      };
    }
  }, [projectId, dispatch, user]);

  // When documents load, pick first as current
  useEffect(() => {
    if (documents.length > 0 && !currentDoc) {
      const first = documents[0];
      setCurrentDoc(first);
      if (editor && first.content) {
        try { editor.commands.setContent(JSON.parse(first.content), false); } catch {}
      }
    }
  }, [documents, currentDoc, editor]);

  const switchDoc = (doc: DocType) => {
    setCurrentDoc(doc);
    if (editor && doc.content) {
      try { editor.commands.setContent(JSON.parse(doc.content), false); } catch { editor.commands.setContent({ type: 'doc', content: [] }); }
    }
  };

  // Tasks drag
  const onDragEnd = (result: DropResult) => {
    if (!result.destination || !projectId) return;
    const taskId = result.draggableId;
    const newStatus = result.destination.droppableId as 'todo' | 'in_progress' | 'done';

    const sock = getSocket();
    sock?.emit('task:updateStatus', { taskId, projectId, status: newStatus });

    // optimistic
    const t = tasks.find(x => x.id === taskId);
    if (t) dispatch(upsertTask({ ...t, status: newStatus }));
    api.put(`/tasks/${taskId}/status`, { status: newStatus }).catch(() => {});
  };

  const columns = useMemo(() => ({
    todo: tasks.filter(t => t.status === 'todo'),
    in_progress: tasks.filter(t => t.status === 'in_progress'),
    done: tasks.filter(t => t.status === 'done'),
  }), [tasks]);

  // Chat
  const sendChat = async () => {
    if (!chatInput.trim() || !projectId) return;
    const sock = getSocket();
    sock?.emit('chat:send', { projectId, content: chatInput.trim() });
    // also rest backup
    try { await api.post(`/chat/project/${projectId}`, { content: chatInput.trim() }); } catch {}
    setChatInput('');
  };

  // File upload
  const uploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f || !projectId) return;
    const form = new FormData();
    form.append('file', f);
    await api.post(`/files/project/${projectId}`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
    const res = await api.get(`/files/project/${projectId}`);
    setFiles(res.data);
  };

  return (
    <Box>
      <Typography variant="h5" gutterBottom>
        {current?.name || 'Проєкт'}
        <Chip label="Реальний час увімкнено" color="success" size="small" sx={{ ml: 2 }} />
      </Typography>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Документи (rich)" value="documents" />
        <Tab label="Код (Monaco)" value="code" />
        <Tab label="Завдання (Kanban)" value="tasks" />
        <Tab label="Чат" value="chat" />
        <Tab label="Файли" value="files" />
        <Tab label="Учасники" value="members" />
      </Tabs>

      {/* DOCUMENTS + TIP TAP */}
      {tab === 'documents' && (
        <Grid container spacing={2}>
          <Grid item xs={12} md={3}>
            <Typography variant="subtitle2">Документи проєкту</Typography>
            <List dense>
              {documents.map(d => (
                <ListItemButton key={d.id} selected={currentDoc?.id === d.id} onClick={() => switchDoc(d)}>
                  <ListItemText primary={d.title} secondary={d.modifiedBy?.fullName} />
                </ListItemButton>
              ))}
            </List>
            <Button size="small" onClick={async () => {
              const title = prompt('Назва нового документа?') || 'Новий документ';
              const res = await api.post(`/documents/project/${projectId}`, { title });
              dispatch(fetchDocuments(projectId!));
              setCurrentDoc(res.data);
            }}> + Створити документ</Button>
          </Grid>
          <Grid item xs={12} md={9}>
            <Paper sx={{ p: 2, minHeight: 420 }}>
              {currentDoc && editor ? (
                <>
                  <TextField
                    fullWidth
                    value={currentDoc.title}
                    onChange={async (e) => {
                      const newTitle = e.target.value;
                      setCurrentDoc({ ...currentDoc, title: newTitle });
                      await api.put(`/documents/${currentDoc.id}`, { title: newTitle });
                    }}
                    sx={{ mb: 1 }}
                  />
                  <Box sx={{ border: '1px solid #ccc', borderRadius: 1, p: 1, minHeight: 320 }}>
                    <EditorContent editor={editor} />
                  </Box>
                  <Typography variant="caption">Редагування синхронізується в реальному часі з іншими учасниками.</Typography>
                </>
              ) : <Typography>Оберіть документ ліворуч</Typography>}
            </Paper>
          </Grid>
        </Grid>
      )}

      {/* CODE MONACO */}
      {tab === 'code' && (
        <Paper sx={{ p: 2 }}>
          <Box sx={{ mb: 1, display: 'flex', gap: 1 }}>
            <TextField size="small" select value={codeLang} onChange={e => setCodeLang(e.target.value)} sx={{ width: 160 }}>
              {['javascript', 'typescript', 'python', 'java', 'cpp', 'html', 'css'].map(l => <option key={l} value={l}>{l}</option>)}
            </TextField>
            <Button size="small" onClick={() => {
              const sock = getSocket();
              sock?.emit('doc:update', { documentId: 'code-' + projectId, projectId, content: codeContent });
            }}>Поділитися кодом (broadcast)</Button>
          </Box>
          <Editor
            height="420px"
            language={codeLang}
            value={codeContent}
            onChange={(v) => setCodeContent(v || '')}
            theme={themeMode==='dark' ? 'vs-dark' : 'light'}
          />
          <Typography variant="caption">Зміни коду можна транслювати через сокет (демо).</Typography>
        </Paper>
      )}

      {/* KANBAN TASKS */}
      {tab === 'tasks' && (
        <DragDropContext onDragEnd={onDragEnd}>
          <Grid container spacing={2}>
            {(['todo', 'in_progress', 'done'] as const).map((col) => (
              <Grid item xs={12} md={4} key={col}>
                <Paper sx={{ p: 1, minHeight: 380, bgcolor: 'background.default' }}>
                  <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 600 }}>{statusLabels[col]}</Typography>
                  <Droppable droppableId={col}>
                    {(provided) => (
                      <Box ref={provided.innerRef} {...provided.droppableProps} sx={{ minHeight: 300 }}>
                        {columns[col].map((task, index) => (
                          <Draggable key={task.id} draggableId={task.id} index={index}>
                            {(prov) => (
                              <Paper ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps} sx={{ p: 1, mb: 1 }}>
                                <Typography>{task.title}</Typography>
                                {task.assignee && <Chip size="small" label={task.assignee.fullName} />}
                                {task.deadline && <Typography variant="caption">до {task.deadline}</Typography>}
                              </Paper>
                            )}
                          </Draggable>
                        ))}
                        {provided.placeholder}
                      </Box>
                    )}
                  </Droppable>
                  <Button size="small" onClick={async () => {
                    const title = prompt('Назва задачі?');
                    if (!title) return;
                    await api.post(`/tasks/project/${projectId}`, { title });
                    dispatch(fetchTasks(projectId!));
                  }}>+ Додати</Button>
                </Paper>
              </Grid>
            ))}
          </Grid>
        </DragDropContext>
      )}

      {/* CHAT */}
      {tab === 'chat' && (
        <Paper sx={{ p: 2, height: 420, display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ flex: 1, overflow: 'auto', mb: 1, bgcolor: 'background.paper', p: 1 }}>
            {messages.map((m, i) => (
              <Box key={i} sx={{ mb: 1 }}>
                <strong>{m.author?.fullName || 'User'}:</strong> {m.content}
                <Typography variant="caption" sx={{ ml: 1, color: 'text.secondary' }}>{new Date(m.createdAt).toLocaleTimeString('uk-UA')}</Typography>
              </Box>
            ))}
          </Box>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <TextField fullWidth size="small" value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && sendChat()} placeholder="Напишіть повідомлення..." />
            <Button onClick={sendChat} variant="contained" endIcon={<Send />}>Надіслати</Button>
          </Box>
          <Typography variant="caption">Повідомлення синхронізуються в реальному часі.</Typography>
        </Paper>
      )}

      {/* FILES */}
      {tab === 'files' && (
        <Paper sx={{ p: 2 }}>
          <Button component="label" variant="outlined" startIcon={<UploadFile />}>
            Завантажити файл
            <input type="file" hidden onChange={uploadFile} />
          </Button>
          <List>
            {files.map(f => (
              <ListItem key={f.id}>
                <ListItemText primary={f.originalName} secondary={`${(f.size / 1024).toFixed(1)} KB • ${f.uploadedBy?.fullName}`} />
                <Button component="a" href={`/api/files/${f.id}/download`} target="_blank">Завантажити</Button>
              </ListItem>
            ))}
            {files.length === 0 && <Typography>Файлів поки немає.</Typography>}
          </List>
        </Paper>
      )}

      {/* MEMBERS */}
      {tab === 'members' && (
        <Paper sx={{ p: 2 }}>
          <Typography variant="h6">Учасники проєкту</Typography>
          <List>
            {members.map((m, i) => (
              <ListItem key={i}><ListItemText primary={m.user?.fullName || m.userId} secondary={m.role} /></ListItem>
            ))}
          </List>
          <Typography variant="caption">Додавання учасників через API / dashboard (демо).</Typography>
        </Paper>
      )}
    </Box>
  );
}
