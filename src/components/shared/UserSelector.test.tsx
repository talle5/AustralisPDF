import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MantineProvider } from "@mantine/core";
import { MemoryRouter } from "react-router-dom";
import { TestQueryProvider } from "@editor/tests/utils/TestQueryProvider";
import UserSelector from "@editor/components/shared/UserSelector";
import { fetchUsers } from "@editor/api/users";
import { alert } from "@editor/components/toast";

vi.mock("@editor/api/users", () => ({ fetchUsers: vi.fn() }));
vi.mock("@editor/components/toast", () => ({ alert: vi.fn() }));
vi.mock("react-i18next", () => {
  const t = (_k: string, fallback?: string) => fallback ?? _k;
  return { useTranslation: () => ({ t }) };
});

const mockFetch = vi.mocked(fetchUsers);

function renderSelector() {
  return render(
    <MantineProvider>
      <MemoryRouter>
        <TestQueryProvider>
          <UserSelector value={[]} onChange={() => {}} />
        </TestQueryProvider>
      </MemoryRouter>
    </MantineProvider>,
  );
}

describe("UserSelector", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockFetch.mockResolvedValue([]);
  });

  it("loads users and renders empty state when none are returned", async () => {
    renderSelector();

    await waitFor(() => expect(mockFetch).toHaveBeenCalledTimes(1));
    expect(
      await screen.findByText("No other users found."),
    ).toBeInTheDocument();
  });

  it("reports a query failure once", async () => {
    mockFetch.mockRejectedValue(new Error("Unable to load users"));
    renderSelector();

    await waitFor(() => expect(alert).toHaveBeenCalledTimes(1));
    expect(alert).toHaveBeenCalledWith({
      alertType: "error",
      title: "common.error",
      body: "Failed to load users",
    });
  });
});
