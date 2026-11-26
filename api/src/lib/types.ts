import type { Role } from '@prisma/client';

/** The authenticated caller, passed explicitly into services. */
export interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: Actor;
    }
  }
}
