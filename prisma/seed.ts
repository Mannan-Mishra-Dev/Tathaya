import { PrismaClient, TrustTier } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const defaultSources: Array<{
  domain: string;
  trustTier: TrustTier;
  isSatire?: boolean;
  notes?: string;
}> = [
  { domain: "altnews.in", trustTier: TrustTier.T1, notes: "Indian fact-checker" },
  { domain: "boomlive.in", trustTier: TrustTier.T1, notes: "Indian fact-checker" },
  { domain: "politifact.com", trustTier: TrustTier.T1, notes: "US fact-checker" },
  { domain: "snopes.com", trustTier: TrustTier.T1, notes: "US fact-checker" },
  { domain: "factcheck.org", trustTier: TrustTier.T1, notes: "US fact-checker" },
  { domain: "reuters.com", trustTier: TrustTier.T2, notes: "Wire service" },
  { domain: "apnews.com", trustTier: TrustTier.T2, notes: "Wire service" },
  { domain: "bbc.com", trustTier: TrustTier.T2, notes: "Major broadcaster" },
  { domain: "thehindu.com", trustTier: TrustTier.T2, notes: "Indian newspaper" },
  { domain: "ndtv.com", trustTier: TrustTier.T3, notes: "Indian news outlet" },
  { domain: "theonion.com", trustTier: TrustTier.T4, isSatire: true, notes: "Satire" },
  { domain: "clickhole.com", trustTier: TrustTier.T4, isSatire: true, notes: "Satire" },
];

async function main() {
  for (const source of defaultSources) {
    await prisma.sourceDomain.upsert({
      where: { domain: source.domain },
      update: {
        trustTier: source.trustTier,
        isSatire: source.isSatire ?? false,
        notes: source.notes,
      },
      create: {
        domain: source.domain,
        trustTier: source.trustTier,
        isSatire: source.isSatire ?? false,
        notes: source.notes,
      },
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@tathya.io";
  let adminPassword = process.env.SEED_ADMIN_PASSWORD;
  if (!adminPassword) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL: SEED_ADMIN_PASSWORD environment variable must be explicitly defined in production.");
    }
    adminPassword = "ChangeMe!Admin123";
  }
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: "admin",
      emailVerifiedAt: new Date(),
      passwordHash,
      displayName: "Tathya Admin",
    },
    create: {
      email: adminEmail,
      role: "admin",
      emailVerifiedAt: new Date(),
      passwordHash,
      displayName: "Tathya Admin",
    },
  });

  console.log(`Seeded ${defaultSources.length} source domains and admin user (${adminEmail}).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
