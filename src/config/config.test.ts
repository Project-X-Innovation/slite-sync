import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { mkdtemp, rm } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";

// We need to mock `os.homedir` BEFORE importing the config module,
// so that getConfigDir() / getConfigPath() resolve to our temp directory.

let tempDir: string;

vi.mock("os", async (importOriginal) => {
  const actual = (await importOriginal()) as typeof import("os");
  return {
    ...actual,
    homedir: () => tempDir,
  };
});

// Now import the config module — it will use our mocked homedir.
const {
  loadConfig,
  saveConfig,
  addProfile,
  switchProfile,
  listProfiles,
  getConfigDir,
  getConfigPath,
} = await import("./config.js");

describe("config module", () => {
  beforeEach(async () => {
    // Create a fresh temp directory for each test
    tempDir = await mkdtemp(join(tmpdir(), "slite-sync-test-"));
  });

  afterEach(async () => {
    // Clean up the temp directory
    await rm(tempDir, { recursive: true, force: true });
  });

  describe("loadConfig()", () => {
    it("returns empty config when no file exists", async () => {
      const config = await loadConfig();

      expect(config).toEqual({
        activeProfile: null,
        profiles: {},
      });
    });
  });

  describe("addProfile()", () => {
    it("creates a profile and sets it as active (first profile)", async () => {
      await addProfile("work", "key-work-123");

      const config = await loadConfig();
      expect(config.activeProfile).toBe("work");
      expect(config.profiles["work"]).toBeDefined();
      expect(config.profiles["work"].apiKey).toBe("key-work-123");
      expect(config.profiles["work"].addedAt).toBeTruthy();
    });

    it("adds second profile without changing active", async () => {
      await addProfile("work", "key-work-123");
      await addProfile("personal", "key-personal-456");

      const config = await loadConfig();
      // First profile stays active
      expect(config.activeProfile).toBe("work");
      // Both profiles exist
      expect(Object.keys(config.profiles)).toHaveLength(2);
      expect(config.profiles["work"].apiKey).toBe("key-work-123");
      expect(config.profiles["personal"].apiKey).toBe("key-personal-456");
    });
  });

  describe("switchProfile()", () => {
    it("changes the active profile", async () => {
      await addProfile("work", "key-work-123");
      await addProfile("personal", "key-personal-456");

      await switchProfile("personal");

      const config = await loadConfig();
      expect(config.activeProfile).toBe("personal");
    });

    it("throws for non-existent alias", async () => {
      await addProfile("work", "key-work-123");

      await expect(switchProfile("nonexistent")).rejects.toThrow(
        'Profile "nonexistent" does not exist',
      );
    });
  });

  describe("listProfiles()", () => {
    it("returns all profiles with correct active indicator", async () => {
      await addProfile("work", "key-work-123");
      await addProfile("personal", "key-personal-456");

      const profiles = await listProfiles();

      expect(profiles).toHaveLength(2);

      const workProfile = profiles.find((p) => p.alias === "work");
      const personalProfile = profiles.find((p) => p.alias === "personal");

      expect(workProfile).toBeDefined();
      expect(workProfile!.isActive).toBe(true);
      expect(workProfile!.addedAt).toBeTruthy();

      expect(personalProfile).toBeDefined();
      expect(personalProfile!.isActive).toBe(false);
      expect(personalProfile!.addedAt).toBeTruthy();
    });
  });
});
