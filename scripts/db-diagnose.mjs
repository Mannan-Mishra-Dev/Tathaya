import nextEnv from '@next/env';
import prismaClient from '@prisma/client';

const { loadEnvConfig } = nextEnv;
const { PrismaClient } = prismaClient;

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== 'production', { info() {}, error() {} });
const url = process.env.DATABASE_URL;
if (!url) {
  console.log(JSON.stringify({ database: 'unconfigured' }));
  process.exitCode = 1;
} else {
  let location = 'invalid';
  try {
    const parsed = new URL(url);
    if (['postgres:', 'postgresql:'].includes(parsed.protocol)) {
      location = ['localhost', '127.0.0.1', '[::1]'].includes(parsed.hostname) ? 'local' : parsed.hostname.endsWith('.neon.tech') ? 'neon' : 'hosted';
    }
  } catch {}
  if (location === 'invalid') {
    console.log(JSON.stringify({ database: 'invalid_configuration' }));
    process.exitCode = 1;
  } else {
    const prisma = new PrismaClient({ log: [] });
    const start = performance.now();
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log(JSON.stringify({ database: 'connected', location, latencyMs: Math.round(performance.now() - start) }));
    } catch (error) {
      const message = String(error.message).toLowerCase();
      const code = error.errorCode ?? error.code;
      const category = code === 'P1000' || message.includes('authentication failed') ? 'authentication_failed'
        : code === 'P1001' || message.includes("can't reach database server") ? 'unreachable'
        : code === 'P1002' || code === 'P2024' || message.includes('timed out') ? 'timeout'
        : code === 'P2021' || code === 'P2022' ? 'schema_mismatch' : 'operation_failed';
      console.log(JSON.stringify({ database: category, location, code: code ?? null, latencyMs: Math.round(performance.now() - start) }));
      process.exitCode = 1;
    } finally {
      await prisma.$disconnect();
    }
  }
}
