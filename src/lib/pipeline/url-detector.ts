export type PlatformType =
  | "youtube"
  | "x"
  | "instagram"
  | "facebook"
  | "whatsapp"
  | "telegram"
  | "generic_news"
  | "unsupported";

export interface UrlDetectionResult {
  isValid: boolean;
  url: string;
  platform: PlatformType;
  hostname: string;
  isClosedPlatform: boolean;
  isRestricted: boolean;
  restrictionReason?: "paywall" | "login_walled" | "closed_network" | "deleted" | "non_news";
  userMessage?: string;
}

/**
 * Detects Server-Side Request Forgery (SSRF) targets.
 * Denies loopback, private RFC-1918 networks, link-local, cloud metadata,
 * internal hostnames, and non-standard web ports.
 */
export function isSsrfTarget(hostname: string, port?: string): boolean {
  const cleanHost = hostname.toLowerCase().trim().replace(/^www\./, "");

  // Hostname blacklists
  if (
    cleanHost === "localhost" ||
    cleanHost.endsWith(".localhost") ||
    cleanHost.endsWith(".internal") ||
    cleanHost.endsWith(".local") ||
    cleanHost.endsWith(".lan") ||
    cleanHost.endsWith(".home") ||
    cleanHost.endsWith(".corp") ||
    cleanHost.endsWith(".arpa")
  ) {
    return true;
  }

  // IPv4 checks
  // 127.0.0.0/8 (Loopback)
  if (/^127\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;
  // 0.0.0.0/8
  if (/^0\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;
  // 10.0.0.0/8 (Private RFC-1918)
  if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;
  // 172.16.0.0/12 (172.16.0.0 - 172.31.255.255)
  if (/^172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;
  // 192.168.0.0/16 (Private RFC-1918)
  if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;
  // 169.254.0.0/16 (Link-local & AWS/GCP/Azure instance metadata)
  if (/^169\.254\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;
  // 100.64.0.0/10 (Carrier-grade NAT)
  if (/^100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}$/.test(cleanHost)) return true;

  // IPv6 checks
  if (
    cleanHost === "::1" ||
    cleanHost === "[::1]" ||
    cleanHost.startsWith("fc00:") ||
    cleanHost.startsWith("fe80:") ||
    cleanHost.startsWith("[fc00:") ||
    cleanHost.startsWith("[fe80:")
  ) {
    return true;
  }

  // Port restrictions
  if (port) {
    const numPort = parseInt(port, 10);
    const ALLOWED_PORTS = [80, 443, 8080, 8443];
    if (!ALLOWED_PORTS.includes(numPort)) {
      return true;
    }
  }

  return false;
}

export function detectUrlPlatform(inputUrl: string): UrlDetectionResult {
  const trimmed = inputUrl.trim();

  // Validate URL syntax
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(trimmed);
    if (!["http:", "https:"].includes(parsedUrl.protocol) || !parsedUrl.hostname.includes(".")) {
      throw new Error("Invalid web protocol or host");
    }
  } catch {
    return {
      isValid: false,
      url: trimmed,
      platform: "unsupported",
      hostname: "",
      isClosedPlatform: false,
      isRestricted: false,
      userMessage: "We couldn't open this link. Check the URL or try describing the claim instead.",
    };
  }

  // SSRF defense: block internal networks, loopback, and cloud metadata targets
  if (isSsrfTarget(parsedUrl.hostname, parsedUrl.port)) {
    return {
      isValid: false,
      url: trimmed,
      platform: "unsupported",
      hostname: parsedUrl.hostname,
      isClosedPlatform: false,
      isRestricted: true,
      restrictionReason: "non_news",
      userMessage:
        "For security and privacy reasons, internal network addresses, private IP ranges, and cloud metadata endpoints cannot be submitted.",
    };
  }

  const hostname = parsedUrl.hostname.toLowerCase().replace(/^www\./, "");
  const pathname = parsedUrl.pathname.toLowerCase();

  // WhatsApp closed platform boundary (Content Extraction §3)
  if (hostname.includes("whatsapp.com") || hostname === "wa.me") {
    return {
      isValid: true,
      url: trimmed,
      platform: "whatsapp",
      hostname,
      isClosedPlatform: true,
      isRestricted: true,
      restrictionReason: "closed_network",
      userMessage:
        "WhatsApp is an encrypted, closed platform without public URLs for message content. Please switch to 'Describe it instead' mode to paste the forwarded text directly.",
    };
  }

  // YouTube
  if (hostname.includes("youtube.com") || hostname === "youtu.be") {
    return {
      isValid: true,
      url: trimmed,
      platform: "youtube",
      hostname,
      isClosedPlatform: false,
      isRestricted: false,
    };
  }

  // X / Twitter
  if (hostname.includes("twitter.com") || hostname === "x.com") {
    const isRestricted = pathname.includes("login") || pathname.includes("protected");
    return {
      isValid: true,
      url: trimmed,
      platform: "x",
      hostname,
      isClosedPlatform: false,
      isRestricted,
      restrictionReason: isRestricted ? "login_walled" : undefined,
      userMessage: isRestricted
        ? "This post is protected or requires login. Describe the claim in your own words instead."
        : undefined,
    };
  }

  // Instagram
  if (hostname.includes("instagram.com")) {
    const isStoryOrPrivate = pathname.includes("/stories/") || pathname.includes("/direct/");
    return {
      isValid: true,
      url: trimmed,
      platform: "instagram",
      hostname,
      isClosedPlatform: false,
      isRestricted: isStoryOrPrivate,
      restrictionReason: isStoryOrPrivate ? "login_walled" : undefined,
      userMessage: isStoryOrPrivate
        ? "Instagram Stories and private messages cannot be verified via public link. Please describe the claim in text mode."
        : undefined,
    };
  }

  // Facebook
  if (hostname.includes("facebook.com") || hostname === "fb.watch") {
    const isPrivateGroup = pathname.includes("/groups/") && !pathname.includes("/public");
    return {
      isValid: true,
      url: trimmed,
      platform: "facebook",
      hostname,
      isClosedPlatform: false,
      isRestricted: isPrivateGroup,
      restrictionReason: isPrivateGroup ? "login_walled" : undefined,
      userMessage: isPrivateGroup
        ? "Private Facebook groups cannot be accessed. Describe the claim in text mode instead."
        : undefined,
    };
  }

  // Telegram
  if (hostname.includes("t.me") || hostname.includes("telegram.me")) {
    return {
      isValid: true,
      url: trimmed,
      platform: "telegram",
      hostname,
      isClosedPlatform: false,
      isRestricted: false,
    };
  }

  // Paywall or non-news markers (EC-04, EC-05)
  if (pathname.includes("login") || pathname.includes("subscribe") || pathname.includes("checkout")) {
    return {
      isValid: true,
      url: trimmed,
      platform: "generic_news",
      hostname,
      isClosedPlatform: false,
      isRestricted: true,
      restrictionReason: "paywall",
      userMessage: "This content appears to be behind a login or paywall. Try describing the claim in your own words.",
    };
  }

  // Non-news domains or non-content files
  if (pathname.endsWith(".pdf") || pathname.endsWith(".zip") || hostname.includes("amazon.") || hostname.includes("ebay.")) {
    return {
      isValid: true,
      url: trimmed,
      platform: "generic_news",
      hostname,
      isClosedPlatform: false,
      isRestricted: true,
      restrictionReason: "non_news",
      userMessage: "We couldn't identify a specific news claim on this page. Try describing the claim in text mode.",
    };
  }

  return {
    isValid: true,
    url: trimmed,
    platform: "generic_news",
    hostname,
    isClosedPlatform: false,
    isRestricted: false,
  };
}
