import { createApp } from './app';
import { env } from './config/env';
import { bus } from './events/bus';
import { prisma } from './lib/prisma';

const server = createApp().listen(env.PORT, () => console.info(`API listening on port ${env.PORT}`));

function shutdown() {
  server.close(async () => {
    await bus.drain();
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
