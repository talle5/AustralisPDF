import type {
  SignRequestSummary,
  SessionSummary,
} from "@editor/types/signingSession";

export interface SigningSessions {
  signRequests: SignRequestSummary[];
  mySessions: SessionSummary[];
}

/** Local client-side mode has no remote signing session backend. */
export async function fetchSigningSessions(): Promise<SigningSessions> {
  return { signRequests: [], mySessions: [] };
}
