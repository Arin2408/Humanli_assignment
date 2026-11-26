import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} must be set to seed the database`);
  return value;
}

async function upsertUser(prefix: 'SEED_ADMIN' | 'SEED_USER', name: string, role: Role) {
  const email = required(`${prefix}_EMAIL`).toLowerCase();
  const password = required(`${prefix}_PASSWORD`);
  if (password.length < 8) throw new Error(`${prefix}_PASSWORD must be at least 8 characters`);
  const passwordHash = await bcrypt.hash(password, 12);
  return prisma.user.upsert({
    where: { email },
    update: { passwordHash, role },
    create: { email, name, role, passwordHash },
  });
}

async function main() {
  await upsertUser('SEED_ADMIN', 'Demo Admin', 'ADMIN');
  const user = await upsertUser('SEED_USER', 'Demo User', 'USER');
  if ((await prisma.ticket.count({ where: { creatorId: user.id } })) === 0) {
    const samples = [
      { title: 'Cannot log in on mobile', description: 'The app returns to the login screen after I submit my password.', category: 'TECHNICAL', priority: 'HIGH' },
      { title: 'Invoice shows the wrong amount', description: 'My October invoice includes a plan I cancelled in September.', category: 'BILLING', priority: 'MEDIUM' },
      { title: 'Change my account email', description: 'Please help me move my account to a new email address.', category: 'ACCOUNT', priority: 'LOW' },
    ] as const;
    for (const sample of samples) {
      await prisma.ticket.create({
        data: { ...sample, creatorId: user.id, activities: { create: { type: 'TICKET_CREATED', actorId: user.id } } },
      });
    }
  }
  console.log('Seed complete');
}

main().finally(() => prisma.$disconnect());
