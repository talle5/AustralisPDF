import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { AppConfigProvider } from "@editor/contexts/AppConfigContext";
import {
  QuickNavHostProvider,
  useQuickNavHost,
} from "@editor/contexts/QuickNavHostContext";
import { QuickNavHostBridge } from "@editor/components/shared/quickNav/QuickNavHostBridge";
import { QuickNavRailAccount } from "@editor/components/shared/quickNav/QuickNavRailAccount";

vi.mock("@editor/services/thumbnailGenerationService", () => ({
  thumbnailGenerationService: { generateThumbnails: vi.fn(async () => []) },
}));

function Account() {
  const host = useQuickNavHost();
  return (
    <QuickNavRailAccount
      identity={host?.identity ?? null}
      onOpenSettings={() => {}}
      onOpenShortcut={() => {}}
    />
  );
}

describe("quick-nav identity without accounts", () => {
  it("renders without syncing an account identity into quick-nav", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter>
        <QueryClientProvider client={client}>
          <QuickNavHostProvider>
            <Account />
            <AppConfigProvider
              autoFetch={false}
              bootstrapMode="non-blocking"
              initialConfig={{ enableLogin: false }}
            >
              <QuickNavHostBridge />
            </AppConfigProvider>
          </QuickNavHostProvider>
        </QueryClientProvider>
      </MemoryRouter>,
    );

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
