import React from 'react';
import { Outlet, useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  AppBar, Toolbar, Typography, Button, IconButton, Box, Drawer, List, ListItemButton, ListItemText, Divider,
} from '@mui/material';
import { Brightness4, Brightness7, Logout, Dashboard as DashIcon } from '@mui/icons-material';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../store';
import { logout } from '../store/authSlice';
import { toggleTheme } from '../store/uiSlice';

const drawerWidth = 220;

export default function AppLayout() {
  const navigate = useNavigate();
  const dispatch = useDispatch<any>();
  const { user } = useSelector((s: RootState) => s.auth);
  const { themeMode } = useSelector((s: RootState) => s.ui);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/login');
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            StudentCollab — Веб-додаток для спільної роботи студентів
          </Typography>
          <Typography sx={{ mr: 2 }}>{user?.fullName} ({user?.role})</Typography>
          <IconButton color="inherit" onClick={() => dispatch(toggleTheme())}>
            {themeMode === 'dark' ? <Brightness7 /> : <Brightness4 />}
          </IconButton>
          <Button color="inherit" startIcon={<Logout />} onClick={handleLogout}>Вийти</Button>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto' }}>
          <List>
            <ListItemButton component={RouterLink} to="/">
              <DashIcon sx={{ mr: 1 }} /> <ListItemText primary="Дашборд" />
            </ListItemButton>
            <Divider />
            <ListItemButton onClick={() => navigate('/')}>
              <ListItemText primary="Мої проєкти" />
            </ListItemButton>
          </List>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 3, mt: 8, ml: `${drawerWidth}px` }}>
        <Outlet />
      </Box>
    </Box>
  );
}
