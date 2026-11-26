import { afterAll, beforeEach } from 'vitest';
import { testDatabaseUrl } from './testDatabase';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = testDatabaseUrl();
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123';

beforeEach(async () => {
  const { prisma } = await import('../src/lib/prisma');
  const { bus } = await import('../src/events/bus');
  await bus.drain();
  await prisma.$executeRaw`TRUNCATE "User", "Ticket", "Comment", "Activity", "Notification" RESTART IDENTITY CASCADE`;
});

afterAll(async () => {
  const { prisma } = await import('../src/lib/prisma');
  await prisma.$disconnect();
});
