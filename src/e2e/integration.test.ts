/**
 * slite-sync End-to-End Integration Test
 *
 * A standalone script (not a Vitest test) that exercises the full CLI lifecycle
 * against the real Slite API: create, get, search, update, verify, ask, cleanup.
 *
 * Prerequisites: A valid API key must be configured via `slite-sync setup`.
 * Run: npm run test:e2e
 */

import { execSync } from "child_process";
import { getActiveApiKey } from "../config/config.js";

// ── Configuration ────────────────────────────────────────────────────────────

const CLI = "npx tsx src/cli.ts";
const TIMESTAMP = Date.now();
const TEST_TITLE = `E2E Test ${TIMESTAMP}`;
const TEST_CONTENT = `This is an automated end-to-end test note created at ${TIMESTAMP}. The purpose is to verify the slite-sync CLI lifecycle.`;
const UPDATED_TITLE = `${TEST_TITLE} (updated)`;
const UPDATED_CONTENT = `Updated content for E2E test at ${TIMESTAMP}. This verifies the update command works correctly.`;

const SLITE_API_BASE = "https://api.slite.com";

// ── Helpers ──────────────────────────────────────────────────────────────────

function log(message: string): void {
  process.stdout.write(`${message}\n`);
}

function runCli(args: string): { stdout: string; exitCode: number } {
  try {
    const stdout = execSync(`${CLI} ${args}`, {
      encoding: "utf-8",
      timeout: 30_000,
      stdio: ["pipe", "pipe", "pipe"],
    });
    return { stdout, exitCode: 0 };
  } catch (err: unknown) {
    const error = err as { stdout?: string; stderr?: string; status?: number };
    const output = (error.stdout ?? "") + (error.stderr ?? "");
    return { stdout: output, exitCode: error.status ?? 1 };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function deleteNoteViaApi(
  noteId: string,
  apiKey: string,
): Promise<void> {
  const url = `${SLITE_API_BASE}/v1/notes/${encodeURIComponent(noteId)}`;
  const response = await fetch(url, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "<unreadable>");
    throw new Error(
      `DELETE /v1/notes/${noteId} failed: ${response.status} ${response.statusText} — ${body}`,
    );
  }
}

// ── Test steps ───────────────────────────────────────────────────────────────

let createdNoteId: string | null = null;
let stepsPassed = 0;
const TOTAL_STEPS = 7;

function stepHeader(step: number, description: string): void {
  log(`\n[${step}/${TOTAL_STEPS}] ${description}...`);
}

function stepPass(message: string): void {
  stepsPassed++;
  log(`  PASS -- ${message}`);
}

function stepFail(message: string): never {
  log(`  FAIL -- ${message}`);
  throw new Error(message);
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  log("=== slite-sync E2E Integration Test ===");

  // Pre-flight: ensure an API key is configured
  const apiKey = await getActiveApiKey();
  if (!apiKey) {
    log(
      "\nError: No API key configured. Run `slite-sync setup` before running E2E tests.",
    );
    process.exit(1);
  }

  try {
    // ── Step 1: Create a test note ───────────────────────────────────────
    stepHeader(1, "Create test note");

    const createResult = runCli(
      `create --title "${TEST_TITLE}" --content "${TEST_CONTENT}"`,
    );

    if (createResult.exitCode !== 0) {
      stepFail(`Exit code ${createResult.exitCode}. Output: ${createResult.stdout}`);
    }

    // Parse note ID from output like: Created: "E2E Test 123" (ID: abc123)
    const idMatch = createResult.stdout.match(/\(ID:\s*([^)]+)\)/);
    if (!idMatch?.[1]) {
      stepFail(`Could not parse note ID from output: ${createResult.stdout}`);
    }

    createdNoteId = idMatch![1].trim();
    stepPass(`Created "${TEST_TITLE}" (ID: ${createdNoteId})`);

    // ── Step 2: Get the note by ID ─────────────────────────────────────
    stepHeader(2, "Get note by ID");

    const getResult = runCli(`get ${createdNoteId}`);

    if (getResult.exitCode !== 0) {
      stepFail(`Exit code ${getResult.exitCode}. Output: ${getResult.stdout}`);
    }

    if (!getResult.stdout.includes(TEST_TITLE)) {
      stepFail(`Title not found in output. Output: ${getResult.stdout}`);
    }

    if (!getResult.stdout.includes(String(TIMESTAMP))) {
      stepFail(`Content marker (timestamp) not found in output. Output: ${getResult.stdout}`);
    }

    stepPass("Retrieved note, title matches, content matches");

    // ── Step 3: Search for the note ────────────────────────────────────
    stepHeader(3, "Search for note by title");

    let searchFound = false;

    for (let attempt = 1; attempt <= 3; attempt++) {
      const searchResult = runCli(`search "${TEST_TITLE}"`);

      if (
        searchResult.exitCode === 0 &&
        createdNoteId &&
        searchResult.stdout.includes(createdNoteId)
      ) {
        searchFound = true;
        break;
      }

      if (attempt < 3) {
        log(`  Attempt ${attempt}/3: note not yet indexed, waiting 3s...`);
        await sleep(3000);
      }
    }

    if (!searchFound) {
      stepFail(`Note ID ${createdNoteId} not found in search results after 3 attempts`);
    }

    stepPass(`Found note in search results (ID: ${createdNoteId})`);

    // ── Step 4: Update the note ────────────────────────────────────────
    stepHeader(4, "Update note content and title");

    const updateResult = runCli(
      `update ${createdNoteId} --content "${UPDATED_CONTENT}" --title "${UPDATED_TITLE}"`,
    );

    if (updateResult.exitCode !== 0) {
      stepFail(`Exit code ${updateResult.exitCode}. Output: ${updateResult.stdout}`);
    }

    if (!updateResult.stdout.includes(createdNoteId!)) {
      stepFail(`Note ID not in update output. Output: ${updateResult.stdout}`);
    }

    stepPass(`Updated "${UPDATED_TITLE}" (ID: ${createdNoteId})`);

    // ── Step 5: Get the updated note ───────────────────────────────────
    stepHeader(5, "Get note again to verify update");

    const getUpdatedResult = runCli(`get ${createdNoteId}`);

    if (getUpdatedResult.exitCode !== 0) {
      stepFail(
        `Exit code ${getUpdatedResult.exitCode}. Output: ${getUpdatedResult.stdout}`,
      );
    }

    if (!getUpdatedResult.stdout.includes(UPDATED_TITLE)) {
      stepFail(
        `Updated title not found in output. Output: ${getUpdatedResult.stdout}`,
      );
    }

    if (!getUpdatedResult.stdout.includes("Updated content")) {
      stepFail(
        `Updated content not found in output. Output: ${getUpdatedResult.stdout}`,
      );
    }

    stepPass("Content updated successfully");

    // ── Step 6: Ask about the note ─────────────────────────────────────
    stepHeader(6, "Ask about note content");

    const askResult = runCli(`ask "What does the E2E test note say?"`);

    if (askResult.exitCode !== 0) {
      stepFail(`Exit code ${askResult.exitCode}. Output: ${askResult.stdout}`);
    }

    // AI answers vary, so we just check that we got a non-empty response
    const answer = askResult.stdout.trim();
    if (answer.length === 0) {
      stepFail("Received empty answer from ask command");
    }

    const hasSource = answer.includes("Sources:");
    stepPass(`Received answer${hasSource ? " with sources" : " (no sources listed)"}`);

    // ── Step 7: Cleanup ────────────────────────────────────────────────
    stepHeader(7, "Cleanup: delete test note");

    await deleteNoteViaApi(createdNoteId!, apiKey);
    stepPass(`Deleted note ${createdNoteId}`);

    // Mark as cleaned up so the finally block doesn't try again
    createdNoteId = null;
  } finally {
    // Safety net: if any step failed after creation but before cleanup,
    // still try to delete the note
    if (createdNoteId) {
      log("\n[cleanup] Attempting to delete test note after failure...");
      try {
        const apiKey = await getActiveApiKey();
        if (apiKey) {
          await deleteNoteViaApi(createdNoteId, apiKey);
          log(`[cleanup] Deleted note ${createdNoteId}`);
        }
      } catch (cleanupErr) {
        const msg =
          cleanupErr instanceof Error ? cleanupErr.message : String(cleanupErr);
        log(`[cleanup] Warning: failed to delete note ${createdNoteId}: ${msg}`);
      }
    }
  }

  // ── Summary ────────────────────────────────────────────────────────────
  log(`\n=== All ${TOTAL_STEPS} steps passed ===\n`);
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  log(`\n=== E2E test failed: ${message} ===`);
  log(`=== ${stepsPassed}/${TOTAL_STEPS} steps passed ===\n`);
  process.exit(1);
});
