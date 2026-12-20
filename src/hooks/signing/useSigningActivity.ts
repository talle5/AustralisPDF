import { useMemo, useSyncExternalStore } from "react";
import {
  getSigningSeenVersion,
  hasUnseenSigningActivity,
  subscribeSigningSeen,
} from "@editor/services/signingSeenStore";
import type { SigningItem, SigningMenuItem } from "@editor/utils/signingItems";

/** Shares unread indicators between the popover and expanded session table. */
export function useSigningActivity(items: SigningItem[]): SigningMenuItem[] {
  const accountId: string | null = null;
  const version = useSyncExternalStore(
    subscribeSigningSeen,
    getSigningSeenVersion,
    getSigningSeenVersion,
  );
  return useMemo(
    () =>
      items.map((item) => ({
        ...item,
        unread: hasUnseenSigningActivity(accountId, item),
      })),
    [items, accountId, version],
  );
}
