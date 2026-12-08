export type ParsedGitHubRepo = {
  owner: string;
  repo: string;
};

export type GitHubImportPayload = {
  title: string;
  description: string;
  githubUrl: string;
  url: string;
  tags: string[];
  defaultBranch: string;
};

const SAFE_SLUG_RE = /^[A-Za-z0-9_.-]+$/;

export function parseGitHubRepoUrl(rawInput: string): ParsedGitHubRepo | null {
  const trimmed = rawInput.trim();
  if (!trimmed || trimmed.includes("..") || trimmed.includes("\\")) return null;

  // Support shorthand "owner/repo"
  if (!trimmed.includes("://") && !trimmed.startsWith("github.com")) {
    const parts = trimmed.replace(/^\/+|\/+$/g, "").split("/");
    if (parts.length !== 2) return null;
    const [owner, rawRepo] = parts;
    const repo = rawRepo.replace(/\.git$/i, "");
    if (
      !owner ||
      !repo ||
      owner.includes("..") ||
      repo.includes("..") ||
      !SAFE_SLUG_RE.test(owner) ||
      !SAFE_SLUG_RE.test(repo)
    ) {
      return null;
    }
    return { owner, repo };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  const host = parsed.hostname.toLowerCase();
  if (host !== "github.com" && host !== "www.github.com") {
    return null;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 2) return null;

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, "");

  if (
    !owner ||
    !repo ||
    owner.includes("..") ||
    repo.includes("..") ||
    !SAFE_SLUG_RE.test(owner) ||
    !SAFE_SLUG_RE.test(repo)
  ) {
    return null;
  }

  return { owner, repo };
}

export function extractTitleFromMarkdown(markdown: string, fallbackRepo: string): string {
  const match = markdown.match(/^\s*#\s+(.+?)\s*$/m);
  if (match && match[1]) {
    const cleaned = match[1]
      .replace(/!\[.*?\]\(.*?\)/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim();
    if (cleaned.length >= 2 && cleaned.length <= 100) {
      return cleaned;
    }
  }

  return fallbackRepo
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeHomepageUrl(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) return "";
  const candidate = raw.trim().startsWith("http") ? raw.trim() : `https://${raw.trim()}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export async function importGitHubRepository(rawInput: string): Promise<GitHubImportPayload> {
  const parsed = parseGitHubRepoUrl(rawInput);
  if (!parsed) {
    throw new Error("Please enter a valid GitHub repository URL (e.g. https://github.com/owner/repo).");
  }

  const { owner, repo } = parsed;
  const headers: Record<string, string> = {
    "User-Agent": "portfolio-v3-studio",
    Accept: "application/vnd.github+json",
  };

  const repoRes = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers,
    cache: "no-store",
  });

  if (repoRes.status === 404) {
    throw new Error(`Repository ${owner}/${repo} was not found or is private.`);
  }
  if (!repoRes.ok) {
    throw new Error(`GitHub API returned status ${repoRes.status} while fetching repository metadata.`);
  }

  const repoJson = (await repoRes.json()) as {
    name?: string;
    html_url?: string;
    homepage?: string | null;
    description?: string | null;
    language?: string | null;
    topics?: string[];
    default_branch?: string;
  };

  let readmeText = "";
  const readmeRes = await fetch(`https://api.github.com/repos/${owner}/${repo}/readme`, {
    headers: {
      "User-Agent": "portfolio-v3-studio",
      Accept: "application/vnd.github.raw+json",
    },
    cache: "no-store",
  });

  if (readmeRes.ok) {
    readmeText = (await readmeRes.text()).trim();
  }

  const description =
    readmeText ||
    repoJson.description?.trim() ||
    `# ${repoJson.name ?? repo}\n\nImported from GitHub.`;

  const tagSet = new Map<string, string>();
  if (repoJson.language?.trim()) {
    tagSet.set(repoJson.language.trim().toLowerCase(), repoJson.language.trim());
  }
  for (const topic of repoJson.topics ?? []) {
    const clean = topic.trim();
    if (clean && !tagSet.has(clean.toLowerCase())) {
      tagSet.set(clean.toLowerCase(), clean);
    }
  }

  return {
    title: extractTitleFromMarkdown(readmeText, repoJson.name ?? repo),
    description,
    githubUrl: repoJson.html_url ?? `https://github.com/${owner}/${repo}`,
    url: normalizeHomepageUrl(repoJson.homepage),
    tags: Array.from(tagSet.values()).slice(0, 10),
    defaultBranch: repoJson.default_branch ?? "main",
  };
}
