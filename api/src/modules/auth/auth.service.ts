import bcrypt from 'bcryptjs';
import { Prisma, type User } from '@prisma/client';
import { prisma } from '../../lib/prisma';
import { conflict, unauthorized } from '../../lib/errors';
import { signToken } from '../../lib/token';
import type { LoginInput, RegisterInput } from './auth.schema';

const ROUNDS = 12;
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const dummyHash = bcrypt.hashSync('no-such-user', ROUNDS);

const session = (user: User) => ({
  token: signToken(user.id),
  user: { id: user.id, name: user.name, email: user.email, role: user.role },
});

export async function register({ name, email, password }: RegisterInput) {
  const passwordHash = await bcrypt.hash(password, ROUNDS);
  try {
    return session(await prisma.user.create({ data: { name, email, passwordHash } }));
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw conflict('An account with this email already exists');
    }
    throw err;
  }
}

export async function login({ email, password }: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email } });
  const matches = await bcrypt.compare(password, user?.passwordHash ?? dummyHash);
  if (!user || !matches) throw unauthorized('Invalid email or password');
  return session(user);
}
