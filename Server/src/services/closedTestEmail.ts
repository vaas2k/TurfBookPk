import nodemailer from 'nodemailer';
import { env } from '../configs/env.js';
import { AppError } from '../helpers/errors.js';

export function normalizeClosedTestEmail(input: string): string {
  const email = input.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AppError('invalid_email', 'Enter a valid email address for your test login code.', 422);
  return email;
}

export async function sendClosedTestOtp(email: string, code: string): Promise<void> {
  const transport = nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    requireTLS: !env.smtpSecure,
    auth: { user: env.smtpUser, pass: env.smtpPassword },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });
  try {
    await transport.sendMail({
      from: { name: 'TurfBookPK Closed Test', address: env.smtpFromEmail },
      to: email,
      subject: 'Your TurfBookPK test sign-in code',
      text: `Your TurfBookPK closed-test sign-in code is ${code}. It expires in ${env.otpTtlMinutes} minutes. Never share this code.\n\nThis is a test app. No real payments are collected.`,
    });
  } catch {
    throw new AppError('otp_delivery_failed', 'We could not email your code. Please try again shortly.', 503);
  } finally {
    transport.close();
  }
}
