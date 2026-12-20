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

vi.mock("@editor/components/shared/quickNav/useQuickNavToolReasons", () => ({
  useQuickNavToolReasons: () => null,
}));
vi.mock("@editor/services/thumbnailGenerationService", () => ({
  thumbnailGenerationService: { generateThumbnails: vi.fn(async () => []) },
}));

function RailState() {
  const host = useQuickNavHost();
  return (
    <>
      <output data-testid="access">{String(host?.portalAccess)}</output>
      <output data-testid="badge">{host?.signingBadge}</output>
      <output data-testid="items">{JSON.stringify(host?.signingItems)}</output>
    </>
  );
}

describe("quick-nav account state without accounts", () => {
  it("keeps portal access off and signing badge empty", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <MemoryRouter>
        <QuickNavHostProvider>
          <RailState />
          <QueryClientProvider client={client}>
            <AppConfigProvider
              autoFetch={false}
              bootstrapMode="non-blocking"
              initialConfig={{ storageGroupSigningEnabled: false }}
            >
              <QuickNavHostBridge />
            </AppConfigProvider>
          </QueryClientProvider>
        </QuickNavHostProvider>
      </MemoryRouter>,
    );

    expect(screen.getByTestId("access")).toHaveTextContent("false");
    expect(screen.getByTestId("badge")).toHaveTextContent("0");
    expect(screen.getByTestId("items")).toHaveTextContent("[]");
  });
});
