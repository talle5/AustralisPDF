import { UserSummary } from "@editor/types/signingSession";

/** Local client-side mode has no remote user directory. */
export async function fetchUsers(): Promise<UserSummary[]> {
  return [];
}
