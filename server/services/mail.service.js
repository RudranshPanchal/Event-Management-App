import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import nodemailer from 'nodemailer';

const smtp = process.env.SMTP_HOST;
const transport = nodemailer.createTransport(smtp ? {
  host: smtp,
  port: Number(process.env.SMTP_PORT || 587),
  secure: process.env.SMTP_SECURE === 'true',
  connectionTimeout: 5000,
  greetingTimeout: 5000,
  socketTimeout: 10000,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
} : { streamTransport: true, buffer: true });

export async function sendConfirmation(registration, event) {
  const result = await transport.sendMail({
    from: process.env.MAIL_FROM || 'Fieldnote <events@example.test>',
    to: registration.email,
    subject: `You're registered for ${event.name}`,
    text: [
      `Hi ${registration.name},`, '',
      `Your registration for ${event.name} is confirmed.`,
      `Registration ID: ${registration.code}`,
      `Ticket: ${registration.ticketName}`,
      `Starts: ${event.startsAt.toISOString()}`,
    ].join('\n'),
  });
  if (smtp) {
    if (!result.accepted.length) throw new Error('SMTP did not accept the recipient.');
    return 'sent';
  }
  const directory = path.resolve('.local/mail');
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${registration.code}.eml`), result.message);
  return 'preview';
}
