import { createFirebaseRepositories } from "./firebase";
import type { DataRepositories } from "./interfaces";

let cachedRepos: DataRepositories | null = null;

/**
 * Single entry point for all data access across LensFlow.
 * Currently backed by Firebase/Firestore.
 * To migrate to PostgreSQL / Cloud SQL later:
 *   1. Implement `DataRepositories` in `./postgres/index.ts`
 *   2. Switch `NEXT_PUBLIC_DATA_PROVIDER=postgres`
 */
export function getRepositories(): DataRepositories {
  if (cachedRepos) return cachedRepos;

  const provider = process.env.NEXT_PUBLIC_DATA_PROVIDER ?? "firebase";
  if (provider === "postgres") {
    throw new Error(
      "PostgreSQL repository adapter is not wired yet. Switch NEXT_PUBLIC_DATA_PROVIDER=firebase."
    );
  }

  cachedRepos = createFirebaseRepositories();
  return cachedRepos;
}
