import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

export interface Project {
  id: string;
  name: string;
  description?: string;
  owner?: { id: string; fullName: string };
  members?: any[];
  createdAt: string;
}

export interface Document {
  id: string;
  projectId: string;
  title: string;
  content: string;
  lastModified: string;
  modifiedBy?: { id: string; fullName: string };
}

export interface Task {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  status: 'todo' | 'in_progress' | 'done';
  assignee?: { id: string; fullName: string };
  deadline?: string;
}

interface ProjectsState {
  list: Project[];
  current: Project | null;
  documents: Document[];
  tasks: Task[];
  loading: boolean;
  error: string | null;
}

const initialState: ProjectsState = {
  list: [],
  current: null,
  documents: [],
  tasks: [],
  loading: false,
  error: null,
};

const getAuthHeader = (token: string | null) => ({ headers: { Authorization: `Bearer ${token}` } });

export const fetchProjects = createAsyncThunk('projects/fetch', async (_, { getState, rejectWithValue }) => {
  const state: any = getState();
  try {
    const { data } = await axios.get('/api/projects', getAuthHeader(state.auth.token));
    return data;
  } catch (e: any) { return rejectWithValue(e.response?.data?.message || 'Помилка'); }
});

export const createProject = createAsyncThunk('projects/create', async (dto: { name: string; description?: string }, { getState, rejectWithValue }) => {
  const state: any = getState();
  const { data } = await axios.post('/api/projects', dto, getAuthHeader(state.auth.token));
  return data;
});

export const fetchProject = createAsyncThunk('projects/fetchOne', async (id: string, { getState, rejectWithValue }) => {
  const state: any = getState();
  const { data } = await axios.get(`/api/projects/${id}`, getAuthHeader(state.auth.token));
  return data;
});

export const fetchDocuments = createAsyncThunk('projects/docs', async (projectId: string, { getState, rejectWithValue }) => {
  const state: any = getState();
  const { data } = await axios.get(`/api/documents/project/${projectId}`, getAuthHeader(state.auth.token));
  return data;
});

export const fetchTasks = createAsyncThunk('projects/tasks', async (projectId: string, { getState, rejectWithValue }) => {
  const state: any = getState();
  const { data } = await axios.get(`/api/tasks/project/${projectId}`, getAuthHeader(state.auth.token));
  return data;
});

const projectsSlice = createSlice({
  name: 'projects',
  initialState,
  reducers: {
    setCurrent(state, action: PayloadAction<Project | null>) { state.current = action.payload; },
    upsertDocument(state, action: PayloadAction<Document>) {
      const idx = state.documents.findIndex(d => d.id === action.payload.id);
      if (idx >= 0) state.documents[idx] = action.payload; else state.documents.push(action.payload);
    },
    upsertTask(state, action: PayloadAction<Task>) {
      const idx = state.tasks.findIndex(t => t.id === action.payload.id);
      if (idx >= 0) state.tasks[idx] = action.payload; else state.tasks.push(action.payload);
    },
  },
  extraReducers: (b) => {
    b.addCase(fetchProjects.fulfilled, (s, a) => { s.list = a.payload; })
     .addCase(createProject.fulfilled, (s, a) => { s.list.unshift(a.payload); })
     .addCase(fetchProject.fulfilled, (s, a) => { s.current = a.payload; })
     .addCase(fetchDocuments.fulfilled, (s, a) => { s.documents = a.payload; })
     .addCase(fetchTasks.fulfilled, (s, a) => { s.tasks = a.payload; });
  },
});

export const { setCurrent, upsertDocument, upsertTask } = projectsSlice.actions;
export default projectsSlice.reducer;
