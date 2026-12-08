import { execSync } from "child_process";

const isVercel = process.env.VERCEL === "1";
const dbUrl = process.env.DATABASE_URL || "";

if (!isVercel) {
  console.log("[db-sync] Skipping automatic DB push/seed outside Vercel.");
  process.exit(0);
}

if (!dbUrl || dbUrl.includes("[SENSITIVE]")) {
  console.log("[db-sync] Skipping DB push/seed: DATABASE_URL is not configured.");
  process.exit(0);
}

function runWithRetry(cmd, label, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      console.log(`[db-sync] ${label} (attempt ${attempt}/${maxAttempts})...`);
      execSync(cmd, { stdio: "inherit" });
      return true;
    } catch {
      if (attempt < maxAttempts) {
        console.warn(`[db-sync] ${label} failed on attempt ${attempt}, retrying in 3s...`);
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 3000);
      }
    }
  }
  return false;
}

const pushed = runWithRetry(
  "npx prisma db push --skip-generate",
  "Prisma db push"
);

if (!pushed) {
  console.warn(
    "[db-sync] Could not reach database server during build (likely cold start). Continuing Next.js build."
  );
  process.exit(0);
}

const seeded = runWithRetry("npx tsx prisma/seed.ts", "Idempotent seed", 2);
if (!seeded) {
  console.warn("[db-sync] Seed warning during build. Continuing Next.js build.");
} else {
  console.log("[db-sync] Database schema and seed are up to date!");
}
