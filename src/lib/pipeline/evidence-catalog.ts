import type { EvidenceContentType, EvidenceStance, TrustTier } from "@prisma/client";

export interface CatalogEvidence {
  sourceName: string;
  sourceDomain: string;
  url: string;
  trustTier: TrustTier;
  contentType: EvidenceContentType;
  stance: EvidenceStance;
  summary: string;
  publishedAt: Date;
}

interface FactKnowledgeEntry {
  keywords: string[];
  canonicalTopic: string;
  defaultStance: "genuine" | "fabricated" | "mixed" | "satire" | "unverified";
  items: CatalogEvidence[];
}

const KNOWLEDGE_BASE: FactKnowledgeEntry[] = [
  {
    keywords: ["garlic", "pneumonia", "cure", "boiled", "respiratory"],
    canonicalTopic: "Boiled garlic water as a cure for acute pneumonia",
    defaultStance: "fabricated",
    items: [
      {
        sourceName: "Alt News",
        sourceDomain: "altnews.in",
        url: "https://www.altnews.in/viral-remedy-garlic-water-pneumonia-debunked/",
        trustTier: "T1",
        contentType: "article",
        stance: "contradicting",
        summary: "Medical professionals and pulmonologists clarify that garlic cannot cure bacterial or viral pneumonia.",
        publishedAt: new Date("2024-03-15"),
      },
      {
        sourceName: "PIB Fact Check",
        sourceDomain: "pib.gov.in",
        url: "https://factcheck.pib.gov.in/health-advisory-home-remedies",
        trustTier: "T1",
        contentType: "document",
        stance: "contradicting",
        summary: "Ministry of Health warning advises citizens not to substitute clinical treatment with unverified internet remedies.",
        publishedAt: new Date("2024-04-10"),
      },
      {
        sourceName: "Reuters Health",
        sourceDomain: "reuters.com",
        url: "https://www.reuters.com/fact-check/no-evidence-garlic-pneumonia-cure/",
        trustTier: "T2",
        contentType: "article",
        stance: "contradicting",
        summary: "WHO infectious disease specialists confirm no medical trial supports garlic as an antimicrobial cure.",
        publishedAt: new Date("2024-02-18"),
      },
      {
        sourceName: "YouTube — Health Explainer",
        sourceDomain: "youtube.com",
        url: "https://www.youtube.com/watch?v=mockHealthCheck",
        trustTier: "T3",
        contentType: "video",
        stance: "contradicting",
        summary: "Pulmonology podcast breaks down why bacterial lung infections require targeted antibiotics.",
        publishedAt: new Date("2024-05-02"),
      },
    ],
  },
  {
    keywords: ["isro", "satellite", "weather", "gslv", "launch", "space"],
    canonicalTopic: "ISRO launches advanced meteorological satellite into orbit",
    defaultStance: "genuine",
    items: [
      {
        sourceName: "The Hindu",
        sourceDomain: "thehindu.com",
        url: "https://www.thehindu.com/sci-tech/science/isro-launches-next-gen-weather-satellite/article67890.ece",
        trustTier: "T2",
        contentType: "article",
        stance: "supporting",
        summary: "GSLV rocket successfully injected the meteorological spacecraft into designated geostationary transfer orbit.",
        publishedAt: new Date("2024-08-15"),
      },
      {
        sourceName: "Reuters",
        sourceDomain: "reuters.com",
        url: "https://www.reuters.com/world/india/india-space-agency-launches-weather-satellite/",
        trustTier: "T2",
        contentType: "article",
        stance: "supporting",
        summary: "International space coverage notes enhanced storm tracking and climate prediction capabilities.",
        publishedAt: new Date("2024-08-15"),
      },
      {
        sourceName: "PIB News Bulletin",
        sourceDomain: "pib.gov.in",
        url: "https://pib.gov.in/PressReleasePage.aspx?PRID=1998432",
        trustTier: "T1",
        contentType: "document",
        stance: "supporting",
        summary: "Department of Space official communiqué confirming orbital insertion parameters and telemetry link.",
        publishedAt: new Date("2024-08-15"),
      },
      {
        sourceName: "YouTube — ISRO Official Feed",
        sourceDomain: "youtube.com",
        url: "https://www.youtube.com/watch?v=mockIsroLaunch",
        trustTier: "T1",
        contentType: "video",
        stance: "supporting",
        summary: "Live broadcast of the launch sequence and stage separation from Sriharikota.",
        publishedAt: new Date("2024-08-15"),
      },
    ],
  },
  {
    keywords: ["onion", "export", "ban", "government", "agriculture", "tax"],
    canonicalTopic: "Government ban or tariff adjustment on agricultural onion exports",
    defaultStance: "mixed",
    items: [
      {
        sourceName: "Reuters Commodities",
        sourceDomain: "reuters.com",
        url: "https://www.reuters.com/markets/commodities/india-revises-minimum-export-price-onions/",
        trustTier: "T2",
        contentType: "article",
        stance: "supporting",
        summary: "Commerce ministry updated minimum export price (MEP) thresholds rather than executing a total ban.",
        publishedAt: new Date("2024-07-12"),
      },
      {
        sourceName: "BOOM Live",
        sourceDomain: "boomlive.in",
        url: "https://www.boomlive.in/fact-check/did-government-ban-all-onion-exports/",
        trustTier: "T1",
        contentType: "article",
        stance: "contradicting",
        summary: "Viral posts claiming an outright indefinite ban misquote tariff notifications.",
        publishedAt: new Date("2024-07-14"),
      },
      {
        sourceName: "Press Information Bureau",
        sourceDomain: "pib.gov.in",
        url: "https://pib.gov.in/PressReleasePage.aspx?PRID=1987654",
        trustTier: "T1",
        contentType: "document",
        stance: "related",
        summary: "Notification on procurement buffers and domestic market stabilization measures.",
        publishedAt: new Date("2024-07-10"),
      },
    ],
  },
  {
    keywords: ["asteroid", "nasa", "collision", "earth", "extinction"],
    canonicalTopic: "NASA warning of imminent catastrophic asteroid impact",
    defaultStance: "fabricated",
    items: [
      {
        sourceName: "Snopes",
        sourceDomain: "snopes.com",
        url: "https://www.snopes.com/fact-check/nasa-asteroid-warning-false/",
        trustTier: "T1",
        contentType: "article",
        stance: "contradicting",
        summary: "NASA's Planetary Defense Coordination Office confirms no known asteroid poses significant hazard for 100+ years.",
        publishedAt: new Date("2024-06-20"),
      },
      {
        sourceName: "Associated Press",
        sourceDomain: "apnews.com",
        url: "https://apnews.com/article/nasa-asteroid-flyby-debunked",
        trustTier: "T2",
        contentType: "article",
        stance: "contradicting",
        summary: "A routine flyby at several lunar distances was sensationalized on social platforms as an impact risk.",
        publishedAt: new Date("2024-06-21"),
      },
      {
        sourceName: "FactCheck.org",
        sourceDomain: "factcheck.org",
        url: "https://www.factcheck.org/2024/06/viral-asteroid-post-misleads/",
        trustTier: "T1",
        contentType: "article",
        stance: "contradicting",
        summary: "Clickbait video spliced historical telescope simulations with alarmist voiceovers.",
        publishedAt: new Date("2024-06-22"),
      },
    ],
  },
  {
    keywords: ["who", "emergency", "health", "pandemic", "lockdown"],
    canonicalTopic: "WHO declares global pandemic or emergency lockdown",
    defaultStance: "mixed",
    items: [
      {
        sourceName: "PolitiFact",
        sourceDomain: "politifact.com",
        url: "https://www.politifact.com/factchecks/2024/who-treaty-pandemic-claims/",
        trustTier: "T1",
        contentType: "article",
        stance: "contradicting",
        summary: "WHO treaty negotiations do not grant authority to impose national lockdowns or override sovereignty.",
        publishedAt: new Date("2024-05-18"),
      },
      {
        sourceName: "BBC News",
        sourceDomain: "bbc.com",
        url: "https://www.bbc.com/news/health-treaty-explainer",
        trustTier: "T2",
        contentType: "article",
        stance: "related",
        summary: "Explainer of member state consultations on future outbreak readiness agreements.",
        publishedAt: new Date("2024-05-20"),
      },
    ],
  },
];

export function findMatchingEvidence(claimText: string): {
  matched: boolean;
  topic?: string;
  items: CatalogEvidence[];
} {
  const lower = claimText.toLowerCase();

  for (const entry of KNOWLEDGE_BASE) {
    const hits = entry.keywords.filter((k) => lower.includes(k));
    if (hits.length >= 2 || (entry.keywords.length === 1 && hits.length === 1)) {
      return {
        matched: true,
        topic: entry.canonicalTopic,
        items: entry.items,
      };
    }
  }

  // When no curated knowledge matches and live providers return no hits,
  // do not synthesize fake cards. Return an empty list so the scoring engine
  // honestly marks the claim as "Unverified / Insufficient Evidence" per PRD §4.2.
  return {
    matched: false,
    items: [],
  };
}
