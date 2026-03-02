import { homedir } from "os";
import { join } from "path";
import { readFile, writeFile, mkdir } from "fs/promises";

// ── Types ────────────────────────────────────────────────────────────────────

export interface ProfileEntry {
  apiKey: string;
  addedAt: string;
}

export interface SliteSyncConfig {
  activeProfile: string | null;
  profiles: Record<string, ProfileEntry>;
}

export interface ProfileInfo {
  alias: string;
  isActive: boolean;
  addedAt: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

function defaultConfig(): SliteSyncConfig {
  return {
    activeProfile: null,
    profiles: {},
  };
}

// ── Path functions ───────────────────────────────────────────────────────────

export function getConfigDir(): string {
  return join(homedir(), ".slite-sync");
}

export function getConfigPath(): string {
  return join(getConfigDir(), "config.json");
}

// ── Core I/O ─────────────────────────────────────────────────────────────────

export async function loadConfig(): Promise<SliteSyncConfig> {
  try {
    const raw = await readFile(getConfigPath(), "utf-8");
    const parsed: unknown = JSON.parse(raw);

    // Basic shape validation
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "activeProfile" in parsed &&
      "profiles" in parsed
    ) {
      return parsed as SliteSyncConfig;
    }

    return defaultConfig();
  } catch {
    // File doesn't exist or is unreadable — return default
    return defaultConfig();
  }
}

export async function saveConfig(config: SliteSyncConfig): Promise<void> {
  const dir = getConfigDir();
  await mkdir(dir, { recursive: true });
  await writeFile(getConfigPath(), JSON.stringify(config, null, 2), "utf-8");
}

// ── Profile management ───────────────────────────────────────────────────────

export async function getActiveApiKey(): Promise<string | null> {
  const config = await loadConfig();

  if (!config.activeProfile) {
    return null;
  }

  const profile = config.profiles[config.activeProfile];
  return profile?.apiKey ?? null;
}

export async function addProfile(
  alias: string,
  apiKey: string,
): Promise<void> {
  const config = await loadConfig();

  const isFirst = Object.keys(config.profiles).length === 0;

  config.profiles[alias] = {
    apiKey,
    addedAt: new Date().toISOString(),
  };

  if (isFirst) {
    config.activeProfile = alias;
  }

  await saveConfig(config);
}

export async function switchProfile(alias: string): Promise<void> {
  const config = await loadConfig();

  if (!(alias in config.profiles)) {
    throw new Error(`Profile "${alias}" does not exist`);
  }

  config.activeProfile = alias;
  await saveConfig(config);
}

export async function listProfiles(): Promise<ProfileInfo[]> {
  const config = await loadConfig();

  return Object.entries(config.profiles).map(([alias, entry]) => ({
    alias,
    isActive: alias === config.activeProfile,
    addedAt: entry.addedAt,
  }));
}
