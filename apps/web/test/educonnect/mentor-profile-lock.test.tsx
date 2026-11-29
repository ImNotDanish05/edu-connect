import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import type { MentorDetail, MentoringQuota } from "@open-lms/types";
import { TooltipProvider } from "@open-lms/ui";

let authStatus: "loading" | "signed-out" | "signed-in" = "signed-in";
let quotaData: MentoringQuota | undefined;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ status: authStatus }),
}));

const demoMentor: MentorDetail = {
  id: "m1",
  username: "rizky-pratama",
  displayName: "Rizky Pratama",
  avatarUrl: null,
  headline: "Mentor FEB UNDIP",
  bio: "Bio",
  institution: "FEB UNDIP",
  major: "Ekonomi",
  isUndipPartner: true,
  deliveryMode: "HYBRID",
  specialties: ["Ekonomi SMA"],
  interests: ["ekonomi"],
  educationLevels: ["SMA"],
  sessionMinutes: 60,
  pricePerSession: 0,
  isVerified: true,
  sessionsCompleted: 10,
  compatibility: null,
  availability: [{ weekday: 1, startMinute: 960, endMinute: 1200 }],
};

vi.mock("@/lib/educonnect/hooks", () => ({
  useMentorDetail: () => ({ isPending: false, data: demoMentor }),
  useMentorSlots: () => ({ data: [] }),
  useMentoringQuota: () => ({ isPending: false, data: quotaData }),
  useRequestSession: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

import { MentorProfilePage } from "@/components/educonnect/mentors/mentor-profile-page";

const renderProfile = () =>
  render(
    <TooltipProvider>
      <MentorProfilePage username="rizky-pratama" />
    </TooltipProvider>,
  );

describe("MentorProfilePage booking subscription lock", () => {
  beforeEach(() => {
    authStatus = "signed-in";
    quotaData = { usedThisMonth: 0, monthlyLimit: 6, remainingThisMonth: 6, hasActivePlan: false };
  });

  it("locks booking and links to /plans when signed in without active subscription", () => {
    renderProfile();
    expect(screen.getByTestId("mentoring-quota-pill")).toHaveTextContent("Booking Terkunci");
    expect(screen.getByTestId("mentoring-upgrade-cta")).toHaveAttribute("href", "/plans");
    expect(screen.queryByTestId("open-booking-dialog")).not.toBeInTheDocument();
  });

  it("allows booking when subscribed with remaining quota", () => {
    quotaData = { usedThisMonth: 3, monthlyLimit: 6, remainingThisMonth: 3, hasActivePlan: true };
    renderProfile();
    expect(screen.getByTestId("open-booking-dialog")).toBeInTheDocument();
    expect(screen.queryByTestId("mentoring-upgrade-cta")).not.toBeInTheDocument();
  });

  it("locks booking when monthly quota is exhausted", () => {
    quotaData = { usedThisMonth: 6, monthlyLimit: 6, remainingThisMonth: 0, hasActivePlan: true };
    renderProfile();
    expect(screen.getByTestId("mentoring-quota-exhausted")).toBeDisabled();
  });

  it("prompts guest to log in and subscribe", () => {
    authStatus = "signed-out";
    quotaData = undefined;
    renderProfile();
    expect(screen.getByTestId("mentoring-login-cta")).toHaveAttribute("href", "/login?next=%2Fmentors%2Frizky-pratama");
  });
});
