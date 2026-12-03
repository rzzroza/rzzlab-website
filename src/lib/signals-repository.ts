import { promises as fs } from "node:fs";
import path from "node:path";
import {
  parseSignalsFile,
  signalsJson,
  type SignalsFile,
} from "./signals-schema";

export type SignalsRepositorySource =
  | "file"
  | "github-raw"
  | "github-api";

export interface SignalsRepository {
  readonly source: SignalsRepositorySource;
  read(): Promise<SignalsFile>;
  update<T>(
    mutator: (current: SignalsFile) => UpdateResult<T> | Promise<UpdateResult<T>>
  ): Promise<T>;
}

export interface UpdateResult<T> {
  next: SignalsFile;
  result: T;
}

const DEFAULT_REPO = "rzzroza/rzzlab-data";
const DEFAULT_BRANCH = "main";
const DEFAULT_PATH = "data/signals.json";
const REVALIDATE_SECONDS = 30;
const REPOSITORY_TIMEOUT_MS = 10_000;

export function signalsRepositoryConfig() {
  const repo = (process.env.SIGNALS_DATA_REPO || DEFAULT_REPO).trim();
  const branch = (process.env.SIGNALS_DATA_BRANCH || DEFAULT_BRANCH).trim();
  const filePath = (process.env.SIGNALS_DATA_PATH || DEFAULT_PATH)
    .trim()
    .replace(/^\/+/, "");
  const rawUrl =
    process.env.SIGNALS_DATA_URL?.trim() ||
    `https://raw.githubusercontent.com/${repo}/${branch}/${filePath}`;
  return { repo, branch, filePath, rawUrl };
}

function sameFile(a: SignalsFile, b: SignalsFile): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

async function readLocalFile(filePath: string): Promise<SignalsFile> {
  const raw = await fs.readFile(filePath, "utf8");
  return parseSignalsFile(JSON.parse(raw) as unknown);
}

async function writeLocalFile(filePath: string, file: SignalsFile): Promise<void> {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  const tempPath = `${filePath}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tempPath, signalsJson(file), "utf8");
  await fs.rename(tempPath, filePath);
}

export function createFileSignalsRepository(filePath: string): SignalsRepository {
  if (!filePath.trim()) throw new Error("SIGNALS_DATA_FILE is empty");
  return {
    source: "file",
    read: () => readLocalFile(filePath),
    async update<T>(
      mutator: (current: SignalsFile) => UpdateResult<T> | Promise<UpdateResult<T>>
    ) {
      const current = await readLocalFile(filePath);
      const { next, result } = await mutator(current);
      if (!sameFile(current, next)) await writeLocalFile(filePath, next);
      return result;
    },
  };
}

export function createRawSignalsRepository(rawUrl: string): SignalsRepository {
  const read = async (): Promise<SignalsFile> => {
    const response = await fetch(rawUrl, {
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS, tags: ["signals-data"] },
      signal: AbortSignal.timeout(REPOSITORY_TIMEOUT_MS),
    });
    if (!response.ok) {
      throw new Error(`GitHub data fetch failed (${response.status})`);
    }
    return parseSignalsFile((await response.json()) as unknown);
  };

  return {
    source: "github-raw",
    read,
    async update() {
      throw new Error(
        "Signals repository is read-only. Run the GitHub Actions job or configure GITHUB_DATA_TOKEN for direct writes."
      );
    },
  };
}

interface GitHubFileResponse {
  content?: string;
  encoding?: string;
  sha: string;
}

function githubHeaders(token: string): HeadersInit {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "rzzlab-data-store",
  };
}

function decodeGitHubContent(payload: GitHubFileResponse): SignalsFile {
  if (!payload.content) {
    throw new Error("GitHub data file has no content");
  }
  const json = Buffer.from(payload.content, "base64").toString("utf8");
  return parseSignalsFile(JSON.parse(json) as unknown);
}

export function createGitHubSignalsRepository(options: {
  repo: string;
  branch: string;
  filePath: string;
  token: string;
}): SignalsRepository {
  const { repo, branch, filePath, token } = options;
  const endpoint = `https://api.github.com/repos/${repo}/contents/${filePath
    .split("/")
    .map(encodeURIComponent)
    .join("/")}?ref=${encodeURIComponent(branch)}`;

  const readWithSha = async (fresh = false): Promise<{
    file: SignalsFile;
    sha?: string;
  }> => {
    const response = await fetch(endpoint, {
      headers: githubHeaders(token),
      signal: AbortSignal.timeout(REPOSITORY_TIMEOUT_MS),
      ...(fresh
        ? { cache: "no-store" as const }
        : { next: { revalidate: REVALIDATE_SECONDS, tags: ["signals-data"] } }),
    });
    if (response.status === 404) {
      return {
        file: {
          version: 1,
          updatedAt: new Date(0).toISOString(),
          signals: [],
        },
      };
    }
    if (!response.ok) {
      throw new Error(`GitHub Contents API read failed (${response.status})`);
    }
    const payload = (await response.json()) as GitHubFileResponse;
    return { file: decodeGitHubContent(payload), sha: payload.sha };
  };

  return {
    source: "github-api",
    async read() {
      return (await readWithSha()).file;
    },
    async update<T>(
      mutator: (current: SignalsFile) => UpdateResult<T> | Promise<UpdateResult<T>>
    ) {
      const maxAttempts = 3;
      for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
        // Read the current SHA without Next's data cache before compare-and-swap writes.
        const { file: current, sha } = await readWithSha(true);
        const { next, result } = await mutator(current);
        if (sameFile(current, next)) return result;

        const response = await fetch(
          `https://api.github.com/repos/${repo}/contents/${filePath
            .split("/")
            .map(encodeURIComponent)
            .join("/")}`,
          {
            method: "PUT",
            headers: {
              ...githubHeaders(token),
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: `chore(data): update signals (${new Date().toISOString()})`,
              content: Buffer.from(signalsJson(next), "utf8").toString("base64"),
              branch,
              ...(sha ? { sha } : {}),
            }),
            signal: AbortSignal.timeout(REPOSITORY_TIMEOUT_MS),
          }
        );

        if (response.ok) return result;
        if ((response.status === 409 || response.status === 422) && attempt < maxAttempts) {
          continue;
        }
        throw new Error(`GitHub Contents API write failed (${response.status})`);
      }
      throw new Error("GitHub Contents API write failed after retries");
    },
  };
}

export function getSignalsRepository(): SignalsRepository {
  const filePath = process.env.SIGNALS_DATA_FILE?.trim();
  if (filePath) return createFileSignalsRepository(filePath);

  const { repo, branch, filePath: dataPath, rawUrl } = signalsRepositoryConfig();
  const token = process.env.GITHUB_DATA_TOKEN?.trim();
  if (token) {
    return createGitHubSignalsRepository({
      repo,
      branch,
      filePath: dataPath,
      token,
    });
  }
  return createRawSignalsRepository(rawUrl);
}
