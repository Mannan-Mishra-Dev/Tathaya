import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type {
  Prisma,
  CheckInputType,
  CheckStatus,
  ContactCategory,
  ContactReportStatus,
  EvidenceContentType,
  EvidenceStance,
  ProviderMode,
  TrustTier,
  UserRole,
} from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { databaseFailure, type DatabaseFailure } from "@/lib/db/health";

export interface StoredEvidenceItem {
  id: string;
  checkId: string;
  sourceName: string;
  sourceDomain: string;
  url: string;
  trustTier: TrustTier;
  contentType: EvidenceContentType;
  stance: EvidenceStance;
  summary: string;
  publishedAt?: Date | null;
  providerName?: string | null;
  retrievedAt?: Date | null;
  linkStatus: "active" | "broken" | "unknown";
  createdAt: Date;
}

export interface StoredCheck {
  id: string;
  userId?: string | null;
  sessionId?: string | null;
  inputType: CheckInputType;
  rawInput: string;
  normalizedClaim: string | null;
  score: number | null;
  band: string | null;
  explanation: string | null;
  scoringVersion: string | null;
  providerMode: ProviderMode;
  status: CheckStatus;
  partialReason?: string | null;
  retrievalDetails?: import("@/lib/providers/retrieval-status").RetrievalDetails | null;
  createdAt: Date;
  evidenceItems: StoredEvidenceItem[];
  isSatire?: boolean;
  isDeveloping?: boolean;
}

export interface StoredUser {
  id: string;
  email: string;
  displayName: string | null;
  passwordHash: string | null;
  role: UserRole;
  emailVerifiedAt: Date | null;
  createdAt: Date;
}

export interface StoredSourceDomain {
  domain: string;
  trustTier: TrustTier;
  isSatire: boolean;
  isBlocked: boolean;
  notes?: string | null;
  updatedAt: Date;
  createdAt: Date;
}

export interface StoredContactReport {
  id: string;
  userId?: string | null;
  name: string;
  email: string;
  category: ContactCategory;
  reasonCode?: string | null;
  message: string;
  checkId?: string | null;
  status: ContactReportStatus;
  spamFlagged: boolean;
  createdAt: Date;
}

// In-Memory fallback store with pre-seeded data
class MemoryStore {
  users: Map<string, StoredUser> = new Map();
  checks: Map<string, StoredCheck> = new Map();
  sourceDomains: Map<string, StoredSourceDomain> = new Map();
  contactReports: Map<string, StoredContactReport> = new Map();
  claimCaches: Map<string, { payload: unknown; expiresAt: Date }> = new Map();
  loginAttempts: Array<{ identifier: string; ip: string; succeeded: boolean; createdAt: Date }> = [];

  constructor() {
    if (!prisma && process.env.NODE_ENV === "test") this.seedDefaults();
  }

  private seedDefaults() {
    const adminPassword =
      process.env.SEED_ADMIN_PASSWORD ||
      (process.env.NODE_ENV === "production"
        ? crypto.randomUUID()
        : "ChangeMe!Admin123");
    const userPassword =
      process.env.SEED_USER_PASSWORD ||
      (process.env.NODE_ENV === "production"
        ? crypto.randomUUID()
        : "UserPass123!");

    const adminHash = bcrypt.hashSync(adminPassword, 10);
    const userHash = bcrypt.hashSync(userPassword, 10);

    const admin: StoredUser = {
      id: "usr_admin_01",
      email: "admin@tathya.io",
      displayName: "Tathya Admin",
      passwordHash: adminHash,
      role: "admin",
      emailVerifiedAt: new Date(),
      createdAt: new Date(),
    };
    this.users.set(admin.id, admin);
    this.users.set(admin.email, admin);

    const demoUser: StoredUser = {
      id: "usr_demo_01",
      email: "user@tathya.io",
      displayName: "Verified Researcher",
      passwordHash: userHash,
      role: "registered",
      emailVerifiedAt: new Date(),
      createdAt: new Date(),
    };
    this.users.set(demoUser.id, demoUser);
    this.users.set(demoUser.email, demoUser);

    const defaultDomains: Array<{ domain: string; trustTier: TrustTier; isSatire?: boolean; notes?: string }> = [
      { domain: "altnews.in", trustTier: "T1", notes: "IFCN-accredited Indian fact-checker" },
      { domain: "boomlive.in", trustTier: "T1", notes: "IFCN-accredited Indian fact-checker" },
      { domain: "politifact.com", trustTier: "T1", notes: "Pulitzer-winning US fact-checker" },
      { domain: "snopes.com", trustTier: "T1", notes: "Pioneer fact-checking network" },
      { domain: "factcheck.org", trustTier: "T1", notes: "Annenberg Public Policy Center" },
      { domain: "pib.gov.in", trustTier: "T1", notes: "Press Information Bureau Fact Check (Govt of India)" },
      { domain: "reuters.com", trustTier: "T2", notes: "Global news wire service" },
      { domain: "apnews.com", trustTier: "T2", notes: "Associated Press wire service" },
      { domain: "bbc.com", trustTier: "T2", notes: "Public service broadcaster" },
      { domain: "thehindu.com", trustTier: "T2", notes: "National newspaper of record" },
      { domain: "ndtv.com", trustTier: "T3", notes: "National television broadcaster" },
      { domain: "theonion.com", trustTier: "T4", isSatire: true, notes: "Satirical news outlet" },
      { domain: "clickhole.com", trustTier: "T4", isSatire: true, notes: "Satire & parody site" },
      { domain: "babylonbee.com", trustTier: "T4", isSatire: true, notes: "Satirical publication" },
    ];

    for (const d of defaultDomains) {
      this.sourceDomains.set(d.domain, {
        domain: d.domain,
        trustTier: d.trustTier,
        isSatire: Boolean(d.isSatire),
        isBlocked: false,
        notes: d.notes ?? null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    // Seed sample check 1: Fabricated WhatsApp forward
    const check1Id = "chk_sample_garlic";
    const check1: StoredCheck = {
      id: check1Id,
      userId: demoUser.id,
      inputType: "text",
      rawInput: "Drinking boiled garlic water cures pneumonia and prevents virus transmission entirely.",
      normalizedClaim: "Boiled garlic water is a clinically proven cure for pneumonia and stops virus transmission.",
      score: 8,
      band: "Likely Fabricated",
      explanation:
        "Accredited fact-checkers and health organizations confirm garlic does not cure pneumonia. Medical experts advise seeking standard medical treatment.",
      scoringVersion: "1.0.0",
      providerMode: "mock",
      status: "complete",
      createdAt: new Date(Date.now() - 3600 * 1000 * 4),
      evidenceItems: [
        {
          id: "ev_1_1",
          checkId: check1Id,
          sourceName: "Alt News",
          sourceDomain: "altnews.in",
          url: "https://www.altnews.in/fact-check-garlic-water-remedy-viral-claims/",
          trustTier: "T1",
          contentType: "article",
          stance: "contradicting",
          summary: "Medical doctors debunk the claim that garlic water cures lung infections or stops pneumonia.",
          publishedAt: new Date("2024-03-12"),
          linkStatus: "active",
          createdAt: new Date(),
        },
        {
          id: "ev_1_2",
          checkId: check1Id,
          sourceName: "PIB Fact Check",
          sourceDomain: "pib.gov.in",
          url: "https://factcheck.pib.gov.in/garlic-water-advisory",
          trustTier: "T1",
          contentType: "document",
          stance: "contradicting",
          summary: "Ministry of Health advisory clarifies garlic has culinary value but is not an antimicrobial cure for acute pneumonia.",
          publishedAt: new Date("2024-04-05"),
          linkStatus: "active",
          createdAt: new Date(),
        },
        {
          id: "ev_1_3",
          checkId: check1Id,
          sourceName: "Reuters Fact Check",
          sourceDomain: "reuters.com",
          url: "https://www.reuters.com/fact-check/false-claims-garlic-cure/",
          trustTier: "T2",
          contentType: "article",
          stance: "contradicting",
          summary: "World Health Organization statement confirms no scientific evidence supports garlic water as an antiviral therapy.",
          publishedAt: new Date("2024-01-20"),
          linkStatus: "active",
          createdAt: new Date(),
        },
      ],
    };
    this.checks.set(check1.id, check1);

    // Seed sample check 2: Genuine Wire Story
    const check2Id = "chk_sample_isro";
    const check2: StoredCheck = {
      id: check2Id,
      userId: demoUser.id,
      inputType: "url",
      rawInput: "https://www.thehindu.com/sci-tech/science/isro-launches-next-gen-weather-satellite/article67890.ece",
      normalizedClaim: "ISRO successfully placed its advanced meteorological satellite into geostationary orbit.",
      score: 94,
      band: "Likely Genuine",
      explanation:
        "Multiple Tier 1 and Tier 2 news wire reports corroborate the satellite launch with direct official statements from the space agency.",
      scoringVersion: "1.0.0",
      providerMode: "mock",
      status: "complete",
      createdAt: new Date(Date.now() - 3600 * 1000 * 24),
      evidenceItems: [
        {
          id: "ev_2_1",
          checkId: check2Id,
          sourceName: "The Hindu",
          sourceDomain: "thehindu.com",
          url: "https://www.thehindu.com/sci-tech/science/isro-launches-next-gen-weather-satellite/article67890.ece",
          trustTier: "T2",
          contentType: "article",
          stance: "supporting",
          summary: "GSLV rocket deployed the weather satellite with sub-kilometer imaging capability.",
          publishedAt: new Date("2024-08-15"),
          linkStatus: "active",
          createdAt: new Date(),
        },
        {
          id: "ev_2_2",
          checkId: check2Id,
          sourceName: "Reuters",
          sourceDomain: "reuters.com",
          url: "https://www.reuters.com/world/india/india-space-agency-launches-weather-satellite/",
          trustTier: "T2",
          contentType: "article",
          stance: "supporting",
          summary: "International coverage confirmed orbit insertion parameters were met flawlessly.",
          publishedAt: new Date("2024-08-15"),
          linkStatus: "active",
          createdAt: new Date(),
        },
      ],
    };
    this.checks.set(check2.id, check2);

    // Seed sample check 3: Satire
    const check3Id = "chk_sample_onion";
    const check3: StoredCheck = {
      id: check3Id,
      userId: null,
      inputType: "url",
      rawInput: "https://www.theonion.com/scientists-discover-sleep-was-just-a-marketing-trick-1851234567",
      normalizedClaim: "Scientists reveal that human sleep is an invention of mattress corporations.",
      score: null,
      band: "Satire / Opinion — Not Scored",
      explanation:
        "This article was published by The Onion, a widely known satirical and parody publication. It is not intended as a factual report.",
      scoringVersion: "1.0.0",
      providerMode: "mock",
      status: "complete",
      isSatire: true,
      createdAt: new Date(Date.now() - 3600 * 1000 * 48),
      evidenceItems: [
        {
          id: "ev_3_1",
          checkId: check3Id,
          sourceName: "The Onion",
          sourceDomain: "theonion.com",
          url: "https://www.theonion.com/scientists-discover-sleep-was-just-a-marketing-trick-1851234567",
          trustTier: "T4",
          contentType: "article",
          stance: "related",
          summary: "Satirical piece mocking consumer culture and wellness trends.",
          publishedAt: new Date("2024-05-10"),
          linkStatus: "active",
          createdAt: new Date(),
        },
      ],
    };
    this.checks.set(check3.id, check3);

    // Seed sample contact reports
    const report1: StoredContactReport = {
      id: "rep_001",
      userId: demoUser.id,
      name: "Rohan Sharma",
      email: "rohan@example.org",
      category: "incorrect_verdict",
      reasonCode: "missing_evidence",
      checkId: check1Id,
      message: "The explanation could mention recent lab trials on herbal compounds.",
      status: "open",
      spamFlagged: false,
      createdAt: new Date(Date.now() - 3600 * 1000 * 12),
    };
    this.contactReports.set(report1.id, report1);
  }
}

const memoryStore = new MemoryStore();

export type PersistenceMode = "postgres" | "memory" | "unconfigured";

export const persistenceMode: PersistenceMode = prisma ? "postgres" : process.env.NODE_ENV === "test" ? "memory" : "unconfigured";

export class PersistenceUnavailableError extends Error {
  readonly code = "PERSISTENCE_UNAVAILABLE";
  readonly reason: DatabaseFailure;

  constructor(operation: string, cause?: unknown) {
    super(`Persistent storage is unavailable while attempting to ${operation}.`, { cause });
    this.name = "PersistenceUnavailableError";
    this.reason = cause === undefined ? "configuration_missing" : databaseFailure(cause);
  }
}

export function persistenceMessage(reason: DatabaseFailure): string {
  switch (reason) {
    case "configuration_missing": return "Database configuration is missing. Configure DATABASE_URL on the server.";
    case "authentication_failed": return "The database could not authenticate the application. Contact the administrator.";
    case "timeout": return "The database request timed out. Please try again shortly.";
    case "migration_required": return "The database schema needs attention. Contact the administrator.";
    case "disconnected": return "The database is currently disconnected. Please try again shortly.";
    default: return "Persistent storage is temporarily unavailable. Please try again shortly.";
  }
}

function assertMemoryModeAllowed(operation: string): void {
  // The in-memory implementation is exclusively a test fixture.
  if (process.env.NODE_ENV !== "test") {
    throw new PersistenceUnavailableError(operation);
  }
}

function logDatabaseFailure(operation: string, error: unknown): PersistenceUnavailableError {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String((error as { code: unknown }).code)
    : "unknown";
  console.error(`[Repository] PostgreSQL operation failed (${operation}); Prisma code: ${code}`);
  return new PersistenceUnavailableError(operation, error);
}

export function checkCreateData(check: StoredCheck): Prisma.CheckUncheckedCreateInput {
  return {
            id: check.id,
            userId: check.userId ?? null,
            sessionId: check.sessionId ?? null,
            inputType: check.inputType,
            rawInput: check.rawInput,
            normalizedClaim: check.normalizedClaim,
            score: check.score,
            band: check.band,
            explanation: check.explanation,
            scoringVersion: check.scoringVersion,
            providerMode: check.providerMode,
            status: check.status,
            partialReason: check.partialReason,
            retrievalDetails: check.retrievalDetails ? JSON.parse(JSON.stringify(check.retrievalDetails)) : undefined,
            createdAt: check.createdAt,
            evidenceItems: {
              create: check.evidenceItems.map((ev) => ({
                id: ev.id,
                sourceName: ev.sourceName,
                sourceDomain: ev.sourceDomain,
                url: ev.url,
                trustTier: ev.trustTier,
                contentType: ev.contentType,
                stance: ev.stance,
                summary: ev.summary,
                publishedAt: ev.publishedAt,
                providerName: ev.providerName,
                retrievedAt: ev.retrievedAt,
                createdAt: ev.createdAt,
                linkStatus: ev.linkStatus,
              })),
            },
          };
}

export const repository = {
  // Checks
  async saveCheck(check: StoredCheck): Promise<StoredCheck> {
    if (prisma) {
      try {
        await prisma.check.create({ data: checkCreateData(check) });
      } catch (err) {
        throw logDatabaseFailure("save check", err);
      }
      return check;
    }

    assertMemoryModeAllowed("save check");
    memoryStore.checks.set(check.id, check);
    return check;
  },

  async getCheck(id: string): Promise<StoredCheck | null> {
    if (prisma) {
      try {
        const found = await prisma.check.findUnique({
          where: { id },
          include: { evidenceItems: true },
        });
        return found ? {
          ...found,
          retrievalDetails: found.retrievalDetails as unknown as StoredCheck["retrievalDetails"],
          evidenceItems: found.evidenceItems.map((e) => ({
            ...e,
            publishedAt: e.publishedAt ?? undefined,
          })),
        } : null;
      } catch (err) {
        throw logDatabaseFailure("read check", err);
      }
    }
    assertMemoryModeAllowed("read check");
    return memoryStore.checks.get(id) ?? null;
  },

  async listChecks(options?: { userId?: string; sessionId?: string; all?: boolean; limit?: number; cursor?: string }): Promise<StoredCheck[]> {
    if (prisma) {
      try {
        const where = options?.userId
          ? { userId: options.userId }
          : options?.sessionId
            ? { sessionId: options.sessionId }
            : options?.all
              ? undefined
              : { id: "__no_access__" };
        const found = await prisma.check.findMany({
          where,
          include: { evidenceItems: true },
          orderBy: [{ createdAt: "desc" }, { id: "desc" }],
          ...(options?.cursor ? { cursor: { id: options.cursor }, skip: 1 } : {}),
          take: options?.limit ?? 50,
        });
        return found.map((c) => ({
            ...c,
            retrievalDetails: c.retrievalDetails as unknown as StoredCheck["retrievalDetails"],
            evidenceItems: c.evidenceItems.map((e) => ({
              ...e,
              publishedAt: e.publishedAt ?? undefined,
            })),
          }));
      } catch (err) {
        throw logDatabaseFailure("list checks", err);
      }
    }

    assertMemoryModeAllowed("list checks");
    const all = Array.from(memoryStore.checks.values())
      .filter((c) => options?.userId ? c.userId === options.userId : options?.sessionId ? c.sessionId === options.sessionId : options?.all)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || b.id.localeCompare(a.id));
    const start = options?.cursor ? all.findIndex((c) => c.id === options.cursor) + 1 : 0;
    return all.slice(start, start + (options?.limit ?? 50));
  },

  async deleteCheck(id: string): Promise<boolean> {
    if (prisma) {
      try {
        await prisma.check.delete({ where: { id } });
        return true;
      } catch (err) {
        throw logDatabaseFailure("delete check", err);
      }
    }
    assertMemoryModeAllowed("delete check");
    memoryStore.checks.delete(id);
    return true;
  },

  async deleteChecks(ids: string[]): Promise<number> {
    if (prisma) {
      try {
        const res = await prisma.check.deleteMany({
          where: { id: { in: ids } },
        });
        return res.count;
      } catch (err) {
        throw logDatabaseFailure("delete checks", err);
      }
    }
    assertMemoryModeAllowed("delete checks");
    let count = 0;
    for (const id of ids) {
      if (memoryStore.checks.delete(id)) count++;
    }
    return count;
  },

  // Cache
  async getCache(hashKey: string): Promise<StoredCheck | null> {
    if (prisma) {
      try {
        const item = await prisma.claimCache.findUnique({ where: { hashKey } });
        if (!item || item.expiresAt <= new Date() || item.invalidatedAt) return null;
        const payload = item.payload as unknown as StoredCheck;
        return {
          ...payload,
          createdAt: new Date(payload.createdAt),
          evidenceItems: payload.evidenceItems.map((e) => ({
            ...e,
            createdAt: new Date(e.createdAt),
            publishedAt: e.publishedAt ? new Date(e.publishedAt) : null,
          })),
        };
      } catch (err) {
        throw logDatabaseFailure("read cache", err);
      }
    }
    assertMemoryModeAllowed("read cache");
    const item = memoryStore.claimCaches.get(hashKey);
    if (item && item.expiresAt > new Date()) {
      return item.payload as StoredCheck;
    }
    return null;
  },

  async setCache(hashKey: string, check: StoredCheck, ttlDays = 30): Promise<void> {
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 3600 * 1000);
    if (prisma) {
      try {
        const payload = JSON.parse(JSON.stringify({
          ...check, id: "", userId: null, sessionId: null, rawInput: "",
        }));
        await prisma.claimCache.upsert({
          where: { hashKey },
          create: { hashKey, hashType: "claim", payload, expiresAt },
          update: { payload, expiresAt, invalidatedAt: null },
        });
      } catch (err) {
        throw logDatabaseFailure("write cache", err);
      }
      return;
    }
    assertMemoryModeAllowed("write cache");
    memoryStore.claimCaches.set(hashKey, { payload: check, expiresAt });
  },

  // Users
  async findUserByEmail(email: string): Promise<StoredUser | null> {
    if (prisma) {
      try {
        return await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
      } catch (err) {
        throw logDatabaseFailure("find user by email", err);
      }
    }
    assertMemoryModeAllowed("find user by email");
    return memoryStore.users.get(email.toLowerCase()) ?? null;
  },

  async findUserById(id: string): Promise<StoredUser | null> {
    if (prisma) {
      try {
        return await prisma.user.findUnique({ where: { id } });
      } catch (err) {
        throw logDatabaseFailure("find user by id", err);
      }
    }
    assertMemoryModeAllowed("find user by id");
    return memoryStore.users.get(id) ?? null;
  },

  async createUser(user: StoredUser): Promise<StoredUser> {
    if (prisma) {
      try {
        await prisma.user.create({
          data: {
            id: user.id,
            email: user.email.toLowerCase(),
            displayName: user.displayName,
            passwordHash: user.passwordHash,
            role: user.role,
            emailVerifiedAt: user.emailVerifiedAt,
            createdAt: user.createdAt,
          },
        });
      } catch (err) {
        throw logDatabaseFailure("create user", err);
      }
      return user;
    }
    assertMemoryModeAllowed("create user");
    memoryStore.users.set(user.id, user);
    memoryStore.users.set(user.email.toLowerCase(), user);
    return user;
  },

  async markEmailVerified(userId: string): Promise<void> {
    if (prisma) {
      try {
        await prisma.user.update({
          where: { id: userId },
          data: { emailVerifiedAt: new Date() },
        });
      } catch (err) {
        throw logDatabaseFailure("verify email", err);
      }
      return;
    }
    assertMemoryModeAllowed("verify email");
    const u = memoryStore.users.get(userId);
    if (u) u.emailVerifiedAt = new Date();
  },

  // Login Attempts (Brute force protection EC-16)
  async recordLoginAttempt(identifier: string, ip: string, succeeded: boolean): Promise<void> {
    if (prisma) {
      try {
        await prisma.loginAttempt.create({
          data: { identifier, ip, succeeded },
        });
      } catch (err) {
        throw logDatabaseFailure("record login attempt", err);
      }
      return;
    }
    assertMemoryModeAllowed("record login attempt");
    memoryStore.loginAttempts.push({ identifier, ip, succeeded, createdAt: new Date() });
  },

  async isAccountLocked(identifier: string): Promise<boolean> {
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
    if (prisma) {
      try {
        const failedCount = await prisma.loginAttempt.count({
          where: {
            identifier: { equals: identifier, mode: "insensitive" },
            succeeded: false,
            createdAt: { gte: fifteenMinutesAgo },
          },
        });
        return failedCount >= 5;
      } catch (err) {
        throw logDatabaseFailure("check login lockout", err);
      }
    }
    assertMemoryModeAllowed("check login lockout");
    const recent = memoryStore.loginAttempts.filter(
      (a) => a.identifier.toLowerCase() === identifier.toLowerCase() && a.createdAt >= fifteenMinutesAgo,
    );
    const failedCount = recent.filter((a) => !a.succeeded).length;
    return failedCount >= 5;
  },

  // Sources allow-list
  async getSourceDomains(domains: string[]): Promise<StoredSourceDomain[]> {
    const clean = [...new Set(domains.map((d) => d.toLowerCase().replace(/^www\./, "")))];
    if (!clean.length) return [];
    if (prisma) {
      try {
        return await prisma.sourceDomain.findMany({ where: { domain: { in: clean } } });
      } catch (err) {
        throw logDatabaseFailure("find source domains", err);
      }
    }
    assertMemoryModeAllowed("find source domains");
    return clean.flatMap((domain) => {
      const item = memoryStore.sourceDomains.get(domain);
      return item ? [item] : [];
    });
  },

  async listSourceDomains(): Promise<StoredSourceDomain[]> {
    if (prisma) {
      try {
        return await prisma.sourceDomain.findMany({ orderBy: { domain: "asc" } });
      } catch (err) {
        throw logDatabaseFailure("list source domains", err);
      }
    }
    assertMemoryModeAllowed("list source domains");
    return Array.from(memoryStore.sourceDomains.values());
  },

  async getSourceDomain(domain: string): Promise<StoredSourceDomain | null> {
    const clean = domain.toLowerCase().replace(/^www\./, "");
    if (prisma) {
      try {
        return await prisma.sourceDomain.findUnique({ where: { domain: clean } });
      } catch (err) {
        throw logDatabaseFailure("find source domain", err);
      }
    }
    assertMemoryModeAllowed("find source domain");
    return memoryStore.sourceDomains.get(clean) ?? null;
  },

  async upsertSourceDomain(source: {
    domain: string;
    trustTier: TrustTier;
    isSatire?: boolean;
    isBlocked?: boolean;
    notes?: string;
  }): Promise<StoredSourceDomain> {
    const clean = source.domain.toLowerCase().replace(/^www\./, "");
    if (prisma) {
      try {
        const [updated] = await prisma.$transaction([
          prisma.sourceDomain.upsert({
          where: { domain: clean },
          update: {
            trustTier: source.trustTier,
            isSatire: source.isSatire,
            isBlocked: source.isBlocked,
            notes: source.notes,
          },
          create: { ...source, domain: clean },
          }),
          prisma.claimCache.updateMany({
            where: { invalidatedAt: null, expiresAt: { gt: new Date() } },
            data: { invalidatedAt: new Date() },
          }),
        ]);
        return updated;
      } catch (err) {
        throw logDatabaseFailure("update source domain", err);
      }
    }
    assertMemoryModeAllowed("update source domain");
    const existing = memoryStore.sourceDomains.get(clean);
    const record: StoredSourceDomain = {
      domain: clean,
      trustTier: source.trustTier,
      isSatire: source.isSatire ?? existing?.isSatire ?? false,
      isBlocked: source.isBlocked ?? existing?.isBlocked ?? false,
      notes: source.notes ?? existing?.notes ?? null,
      updatedAt: new Date(),
      createdAt: existing?.createdAt ?? new Date(),
    };
    memoryStore.sourceDomains.set(clean, record);
    return record;
  },

  // Contact Reports
  async createContactReport(report: StoredContactReport): Promise<StoredContactReport> {
    if (prisma) {
      try {
        await prisma.contactReport.create({
          data: {
            id: report.id,
            userId: report.userId ?? null,
            name: report.name,
            email: report.email,
            category: report.category,
            reasonCode: report.reasonCode ?? null,
            message: report.message,
            checkId: report.checkId ?? null,
            status: report.status,
            spamFlagged: report.spamFlagged,
            createdAt: report.createdAt,
          },
        });
      } catch (err) {
        throw logDatabaseFailure("create contact report", err);
      }
      return report;
    }
    assertMemoryModeAllowed("create contact report");
    memoryStore.contactReports.set(report.id, report);
    return report;
  },

  async listContactReports(): Promise<StoredContactReport[]> {
    if (prisma) {
      try {
        return await prisma.contactReport.findMany({
          orderBy: { createdAt: "desc" },
        });
      } catch (err) {
        throw logDatabaseFailure("list contact reports", err);
      }
    }
    assertMemoryModeAllowed("list contact reports");
    const all = Array.from(memoryStore.contactReports.values());
    all.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return all;
  },

  async updateContactReportStatus(id: string, status: ContactReportStatus): Promise<StoredContactReport | null> {
    if (prisma) {
      try {
        return await prisma.contactReport.update({
          where: { id },
          data: { status },
        });
      } catch (err) {
        throw logDatabaseFailure("update contact report", err);
      }
    }
    assertMemoryModeAllowed("update contact report");
    const report = memoryStore.contactReports.get(id);
    if (report) report.status = status;
    return report ?? null;
  },
};
