import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { register } from '../store/authSlice';
import type { RootState } from '../store';
import { Container, Paper, TextField, Button, Typography, Box, Alert, Link, MenuItem } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';

export default function RegisterPage() {
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const dispatch = useDispatch<any>();
  const { loading, error } = useSelector((s: RootState) => s.auth);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    dispatch(register({ email, password, fullName, role }));
  };

  return (
    <Container maxWidth="xs" sx={{ mt: 8 }}>
      <Paper sx={{ p: 4 }}>
        <Typography variant="h5" gutterBottom align="center">Реєстрація</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

        <Box component="form" onSubmit={handleSubmit}>
          <TextField label="ПІБ" fullWidth margin="normal" value={fullName} onChange={e => setFullName(e.target.value)} required />
          <TextField label="Email" type="email" fullWidth margin="normal" value={email} onChange={e => setEmail(e.target.value)} required />
          <TextField label="Пароль" type="password" fullWidth margin="normal" value={password} onChange={e => setPassword(e.target.value)} required />
          <TextField select label="Роль" fullWidth margin="normal" value={role} onChange={e => setRole(e.target.value as any)}>
            <MenuItem value="student">Студент</MenuItem>
            <MenuItem value="teacher">Викладач</MenuItem>
          </TextField>
          <Button type="submit" variant="contained" fullWidth sx={{ mt: 2 }} disabled={loading}>
            {loading ? 'Реєстрація...' : 'Зареєструватися'}
          </Button>
        </Box>

        <Typography align="center" sx={{ mt: 2 }}>
          Вже є акаунт? <Link component={RouterLink} to="/login">Увійти</Link>
        </Typography>
      </Paper>
    </Container>
  );
}
