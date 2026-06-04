import { DataSource } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User, UserRole } from './entities/user.entity';

export async function seedInitialData(dataSource: DataSource) {
  const userRepo = dataSource.getRepository(User);

  const count = await userRepo.count();
  if (count > 0) return;

  const password = 'demo123';
  const hash = await bcrypt.hash(password, 10);

  const users = [
    { email: 'admin@uni.ua', fullName: 'Адміністратор Системи', role: UserRole.ADMIN },
    { email: 'teacher@uni.ua', fullName: 'Проф. Олена Коваленко', role: UserRole.TEACHER },
    { email: 'student@uni.ua', fullName: 'Іван Петренко', role: UserRole.STUDENT },
    { email: 'student2@uni.ua', fullName: 'Марія Сидоренко', role: UserRole.STUDENT },
  ];

  for (const u of users) {
    const user = userRepo.create({ ...u, passwordHash: hash });
    await userRepo.save(user);
  }

  console.log('✅ Seed: demo users created (password: demo123)');
  console.log('   admin@uni.ua / teacher@uni.ua / student@uni.ua');
}
