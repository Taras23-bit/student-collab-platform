import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { ThemeProvider, createTheme, CssBaseline } from '@mui/material';
import { Toaster } from 'react-hot-toast';
import { store } from './store';
import type { RootState } from './store';
import { fetchMe } from './store/authSlice';

import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import Dashboard from './pages/Dashboard';
import ProjectWorkspace from './pages/ProjectWorkspace';

import AppLayout from './components/AppLayout';
import { useSocket } from './hooks/useSocket';

function AppContent() {
  const dispatch = useDispatch<any>();
  const { token, user } = useSelector((s: RootState) => s.auth);
  const { themeMode } = useSelector((s: RootState) => s.ui);

  useEffect(() => {
    if (token) {
      dispatch(fetchMe());
    }
  }, [token, dispatch]);

  const theme = createTheme({
    palette: {
      mode: themeMode,
      primary: { main: '#1565c0' },
      secondary: { main: '#2e7d32' },
    },
    typography: { fontFamily: '"Roboto", "Segoe UI", "Helvetica Neue", Arial, sans-serif' },
  });

  useSocket();

  const isAuthed = !!token && !!user;

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={!isAuthed ? <LoginPage /> : <Navigate to="/" />} />
          <Route path="/register" element={!isAuthed ? <RegisterPage /> : <Navigate to="/" />} />

          <Route element={isAuthed ? <AppLayout /> : <Navigate to="/login" />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/project/:id" element={<ProjectWorkspace />} />
          </Route>

          <Route path="*" element={<Navigate to={isAuthed ? "/" : "/login"} />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-center" />
    </ThemeProvider>
  );
}

export default function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}
