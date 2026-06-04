import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: 'student' | 'teacher' | 'admin';
}

interface AuthState {
  user: User | null;
  token: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: AuthState = {
  user: null,
  token: localStorage.getItem('token'),
  loading: false,
  error: null,
};

export const login = createAsyncThunk(
  'auth/login',
  async (credentials: { email: string; password: string }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post('/api/auth/login', credentials);
      localStorage.setItem('token', data.accessToken);
      return data;
    } catch (e: any) {
      return rejectWithValue(e.response?.data?.message || 'Помилка входу');
    }
  },
);

export const register = createAsyncThunk(
  'auth/register',
  async (payload: { email: string; password: string; fullName: string; role?: string }, { rejectWithValue }) => {
    try {
      const { data } = await axios.post('/api/auth/register', payload);
      localStorage.setItem('token', data.accessToken);
      return data;
    } catch (e: any) {
      return rejectWithValue(e.response?.data?.message || 'Помилка реєстрації');
    }
  },
);

export const fetchMe = createAsyncThunk('auth/me', async (_, { getState, rejectWithValue }) => {
  const state: any = getState();
  if (!state.auth.token) return null;
  try {
    const { data } = await axios.get('/api/auth/me', {
      headers: { Authorization: `Bearer ${state.auth.token}` },
    });
    return data;
  } catch {
    localStorage.removeItem('token');
    return rejectWithValue('session expired');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      state.user = null;
      state.token = null;
      localStorage.removeItem('token');
    },
    setToken(state, action: PayloadAction<string>) {
      state.token = action.payload;
      localStorage.setItem('token', action.payload);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(login.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; })
      .addCase(register.pending, (state) => { state.loading = true; state.error = null; })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.token = action.payload.accessToken;
        state.user = action.payload.user;
      })
      .addCase(register.rejected, (state, action) => { state.loading = false; state.error = action.payload as string; })
      .addCase(fetchMe.fulfilled, (state, action) => {
        if (action.payload) state.user = action.payload;
      });
  },
});

export const { logout, setToken } = authSlice.actions;
export default authSlice.reducer;
