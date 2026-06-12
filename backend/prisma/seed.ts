import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing database...');
  await prisma.task.deleteMany({});
  await prisma.user.deleteMany({});

  console.log('Seeding database...');

  // Hash passwords
  const salt = await bcrypt.genSalt(10);
  const adminPassword = await bcrypt.hash('admin123', salt);
  const userPassword = await bcrypt.hash('user123', salt);

  // Create Admin User
  const admin = await prisma.user.create({
    data: {
      email: 'admin@bdi.com',
      password: adminPassword,
      name: 'Admin User',
      role: 'ADMIN',
    },
  });
  console.log(`Created admin: ${admin.email}`);

  // Create Standard User
  const user = await prisma.user.create({
    data: {
      email: 'user@bdi.com',
      password: userPassword,
      name: 'Standard User',
      role: 'USER',
    },
  });
  console.log(`Created standard user: ${user.email}`);

  // Create Tasks for Standard User
  const task1 = await prisma.task.create({
    data: {
      title: 'Complete Backend APIs',
      description: 'Implement JWT Auth, RBAC, and Task CRUD endpoints.',
      status: 'COMPLETED',
      priority: 'HIGH',
      userId: user.id,
      dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days from now
    },
  });

  const task2 = await prisma.task.create({
    data: {
      title: 'Setup React Frontend UI',
      description: 'Create login, register, and dynamic task dashboard.',
      status: 'IN_PROGRESS',
      priority: 'MEDIUM',
      userId: user.id,
      dueDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 days from now
    },
  });

  const task3 = await prisma.task.create({
    data: {
      title: 'Write API Documentation',
      description: 'Integrate Swagger/OpenAPI annotations in routes.',
      status: 'PENDING',
      priority: 'LOW',
      userId: user.id,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
    },
  });

  // Create Task for Admin User
  const task4 = await prisma.task.create({
    data: {
      title: 'Review Candidate Submissions',
      description: 'Grade database schemas, security rules, and frontend visual polish.',
      status: 'IN_PROGRESS',
      priority: 'HIGH',
      userId: admin.id,
      dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // 1 day from now
    },
  });

  console.log('Database seeded successfully!');
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
