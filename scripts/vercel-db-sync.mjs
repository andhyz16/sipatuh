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

console.log("[db-sync] Running prisma db push on Vercel PostgreSQL...");
execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

console.log("[db-sync] Running idempotent database seed...");
execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });

console.log("[db-sync] Database schema and seed are up to date!");
