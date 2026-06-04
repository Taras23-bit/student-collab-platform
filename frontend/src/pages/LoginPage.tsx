import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { login } from '../store/authSlice';
import type { RootState } from '../store';
import { Container, Paper, TextField, Button, Typography, Box, Alert, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export default function LoginPage() {
  const [email, setEmail] = useState('student@uni.ua');
  const [password, setPassword] = useState('demo123');
  const dispatch = useDispatch<any>();
  const { loading, error } = useSelector((s: RootState) => s.auth);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(login({ email, password }));
  };

  return (
    <Container maxWidth="xs" sx={{ mt: 10 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" gutterBottom align="center">Вхід до StudentCollab</Typography>
        <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2 }}>
          Спільна робота студентів комп'ютерних наук
        </Typography>

        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField label="Email" fullWidth margin="normal" value={email} onChange={e => setEmail(e.target.value)} required />
          <TextField label="Пароль" type="password" fullWidth margin="normal" value={password} onChange={e => setPassword(e.target.value)} required />
          <Button type="submit" variant="contained" fullWidth sx={{ mt: 2 }} disabled={loading}>
            {loading ? 'Вхід...' : 'Увійти'}
          </Button>
        </Box>

        <Typography align="center" sx={{ mt: 2 }}>
          Немає акаунту? <Link component={RouterLink} to="/register">Зареєструватися</Link>
        </Typography>
        <Typography variant="caption" display="block" align="center" sx={{ mt: 2, color: 'text.secondary' }}>
          Демо: student@uni.ua / demo123 (або teacher@uni.ua, admin@uni.ua)
        </Typography>
      </Paper>
    </Container>
  );
}
