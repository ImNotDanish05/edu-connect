import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Me } from "@open-lms/types";
import { me as baseMe } from "../fixtures";

let authState: { status: "loading" | "signed-out" | "signed-in"; user: Me | null; setUser: ReturnType<typeof vi.fn> } = {
  status: "signed-in",
  user: baseMe,
  setUser: vi.fn(),
};

vi.mock("@/lib/auth", () => ({
  useAuth: () => authState,
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ProfileCompletionBanner } from "@/components/educonnect/profile/profile-completion-banner";

function renderBanner() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ProfileCompletionBanner />
    </QueryClientProvider>,
  );
}

describe("ProfileCompletionBanner", () => {
  beforeEach(() => {
    authState = { status: "signed-in", user: baseMe, setUser: vi.fn() };
  });

  it("hides when signed out (guest) or loading", () => {
    authState = { status: "signed-out", user: null, setUser: vi.fn() };
    const { rerender } = renderBanner();
    expect(screen.queryByTestId("profile-completion-banner")).not.toBeInTheDocument();
    expect(screen.queryByTestId("profile-active-banner")).not.toBeInTheDocument();

    authState = { status: "loading", user: null, setUser: vi.fn() };
    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <ProfileCompletionBanner />
      </QueryClientProvider>,
    );
    expect(screen.queryByTestId("profile-completion-banner")).not.toBeInTheDocument();
  });

  it("hides for non-LEARNER roles (ADMIN, INSTRUCTOR, SUPPORT, FINANCE) and mentors", () => {
    for (const role of ["ADMIN", "INSTRUCTOR", "SUPPORT", "FINANCE"] as const) {
      authState = { status: "signed-in", user: { ...baseMe, role }, setUser: vi.fn() };
      const { unmount } = renderBanner();
      expect(screen.queryByTestId("profile-completion-banner")).not.toBeInTheDocument();
      expect(screen.queryByTestId("profile-active-banner")).not.toBeInTheDocument();
      unmount();
    }

    authState = { status: "signed-in", user: { ...baseMe, role: "LEARNER", isMentor: true }, setUser: vi.fn() };
    renderBanner();
    expect(screen.queryByTestId("profile-completion-banner")).not.toBeInTheDocument();
  });

  it("shows completion prompt for signed-in LEARNER without profile and active banner when complete", async () => {
    authState = {
      status: "signed-in",
      user: { ...baseMe, role: "LEARNER", isMentor: false, educationLevel: null, interests: [] },
      setUser: vi.fn(),
    };
    renderBanner();
    expect(await screen.findByTestId("profile-completion-banner")).toBeInTheDocument();

    authState = {
      status: "signed-in",
      user: { ...baseMe, role: "LEARNER", isMentor: false, educationLevel: "SMA", gradeYear: 11, interests: ["matematika"] },
      setUser: vi.fn(),
    };
    renderBanner();
    expect(await screen.findByTestId("profile-active-banner")).toBeInTheDocument();
  });
});
