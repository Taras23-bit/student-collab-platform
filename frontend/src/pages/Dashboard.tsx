import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProjects, createProject } from '../store/projectsSlice';
import type { Project } from '../store/projectsSlice';
import type { RootState } from '../store';
import { Box, Button, Card, CardContent, Typography, Grid, TextField, Dialog, DialogTitle, DialogContent, DialogActions } from '@mui/material';
import { Add } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const dispatch = useDispatch<any>();
  const navigate = useNavigate();
  const { list, loading } = useSelector((s: RootState) => s.projects);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');

  useEffect(() => {
    dispatch(fetchProjects());
  }, [dispatch]);

  const handleCreate = async () => {
    if (!name.trim()) return;
    await dispatch(createProject({ name: name.trim(), description: desc.trim() || undefined }));
    setOpen(false);
    setName(''); setDesc('');
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
        <Typography variant="h4">Мої проєкти</Typography>
        <Button variant="contained" startIcon={<Add />} onClick={() => setOpen(true)}>Новий проєкт</Button>
      </Box>

      <Grid container spacing={2}>
        {list.length === 0 && !loading && (
          <Typography sx={{ ml: 2 }}>Немає проєктів. Створіть перший!</Typography>
        )}
        {list.map((p: Project) => (
          <Grid item xs={12} sm={6} md={4} key={p.id}>
            <Card sx={{ cursor: 'pointer' }} onClick={() => navigate(`/project/${p.id}`)}>
              <CardContent>
                <Typography variant="h6">{p.name}</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, minHeight: 40 }}>
                  {p.description || 'Без опису'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {p.owner?.fullName ? `Власник: ${p.owner.fullName}` : ''} • {new Date(p.createdAt).toLocaleDateString('uk-UA')}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Dialog open={open} onClose={() => setOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Створити новий проєкт</DialogTitle>
        <DialogContent>
          <TextField autoFocus margin="dense" label="Назва проєкту" fullWidth value={name} onChange={e => setName(e.target.value)} />
          <TextField margin="dense" label="Опис (опціонально)" fullWidth multiline rows={3} value={desc} onChange={e => setDesc(e.target.value)} />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Скасувати</Button>
          <Button variant="contained" onClick={handleCreate} disabled={!name.trim()}>Створити</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
