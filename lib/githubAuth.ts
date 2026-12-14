import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";

export const OAUTH_SESSION_COOKIE = "osw_gh_session";
export const OAUTH_STATE_COOKIE = "osw_gh_state";

type OAuthSessionPayload = {
  login: string;
  accessToken: string;
  expiresAt: number;
};

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
}

function deriveEncryptionKey(): Buffer | null {
  const secret = process.env.AUTH_SECRET || process.env.GITHUB_CLIENT_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(`osw-gh-oauth:${secret}`).digest();
}

export function sealGitHubOAuthSession(payload: { login: string; accessToken: string }): string | null {
  const key = deriveEncryptionKey();
  if (!key) return null;

  const fullPayload: OAuthSessionPayload = {
    login: payload.login,
    accessToken: payload.accessToken,
    expiresAt: Date.now() + 8 * 60 * 60 * 1000,
  };
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(fullPayload), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("base64url")}.${tag.toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function unsealGitHubOAuthSession(tokenValue: string): { login: string; accessToken: string } | null {
  const key = deriveEncryptionKey();
  if (!key || !tokenValue) return null;

  const parts = tokenValue.split(".");
  if (parts.length !== 3) return null;

  try {
    const iv = Buffer.from(parts[0], "base64url");
    const tag = Buffer.from(parts[1], "base64url");
    const encrypted = Buffer.from(parts[2], "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, iv);
    decipher.setAuthTag(tag);
    const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
    const parsed = JSON.parse(plain) as Partial<OAuthSessionPayload>;
    if (
      typeof parsed.login !== "string" ||
      typeof parsed.accessToken !== "string" ||
      typeof parsed.expiresAt !== "number" ||
      parsed.expiresAt <= Date.now()
    ) {
      return null;
    }
    return { login: parsed.login, accessToken: parsed.accessToken };
  } catch {
    return null;
  }
}

export async function readGitHubOAuthSession(): Promise<{ login: string; accessToken: string } | null> {
  if (!isGitHubOAuthConfigured()) return null;
  try {
    const store = await cookies();
    const raw = store.get(OAUTH_SESSION_COOKIE)?.value;
    if (!raw) return null;
    return unsealGitHubOAuthSession(raw);
  } catch {
    return null;
  }
}
