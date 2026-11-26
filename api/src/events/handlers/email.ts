import nodemailer from 'nodemailer';
import { env } from '../../config/env';
import { prisma } from '../../lib/prisma';
import { bus } from '../bus';

const transport = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;

export function registerEmailHandlers() {
  bus.on('ticket.resolved', 'email', async ({ ticket }) => {
    if (!transport) {
      if (env.NODE_ENV !== 'test') console.info(`SMTP_URL not set, skipped email for ticket ${ticket.id}`);
      return;
    }
    const owner = await prisma.user.findUnique({ where: { id: ticket.creatorId } });
    if (!owner) return;
    await transport.sendMail({
      from: env.MAIL_FROM,
      to: owner.email,
      subject: `Your ticket "${ticket.title}" has been resolved`,
      text: `Hi ${owner.name},\n\nYour ticket "${ticket.title}" was marked as resolved. Reply on the ticket if you still need help.`,
    });
  });
}
