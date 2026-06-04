import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  themeMode: 'light' | 'dark';
  currentProjectTab: string;
}

const initialState: UiState = {
  themeMode: (localStorage.getItem('theme') as any) || 'light',
  currentProjectTab: 'documents',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleTheme(state) {
      state.themeMode = state.themeMode === 'light' ? 'dark' : 'light';
      localStorage.setItem('theme', state.themeMode);
    },
    setProjectTab(state, action: PayloadAction<string>) {
      state.currentProjectTab = action.payload;
    },
  },
});

export const { toggleTheme, setProjectTab } = uiSlice.actions;
export default uiSlice.reducer;
