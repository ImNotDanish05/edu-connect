import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { AdminStats } from "@open-lms/types";

const mockStats: AdminStats = {
  range: { from: "2026-11-01", to: "2026-11-29", timezone: "UTC" },
  revenue: [
    { currency: "IDR", gross: 500000, refunded: 0, net: 500000, orders: 4 },
    { currency: "USD", gross: 9900, refunded: 0, net: 9900, orders: 1 },
    { currency: "INR", gross: 149900, refunded: 0, net: 149900, orders: 1 },
  ],
  mrr: [
    { currency: "IDR", amountMinor: 250000, subscribers: 2 },
    { currency: "USD", amountMinor: 1900, subscribers: 1 },
  ],
  totals: {
    learners: 12,
    newLearners: 3,
    activeLearners: 8,
    enrollments: 20,
    newEnrollments: 6,
    completions: 4,
    certificates: 1,
    publishedCourses: 12,
    pendingGrading: 0,
    openReports: 0,
    refunds: 0,
  },
  daily: [{ date: "2026-11-29", signups: 1, enrollments: 2, completions: 1, orders: 1 }],
  topCourses: [],
  educonnect: {
    mentorsActive: 7,
    mentorsVerified: 7,
    mentorsUndip: 5,
    sessionsTotal: 4,
    sessionsPending: 1,
    sessionsConfirmed: 2,
    sessionsCompleted: 1,
    opportunitiesActive: 9,
    opportunitiesTotal: 10,
    opportunityBookmarks: 3,
    profiledLearners: 2,
  },
};

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/admin",
  useRouter: () => ({ replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/api", () => ({
  api: () => ({
    admin: {
      stats: vi.fn().mockResolvedValue(mockStats),
      statsCsv: vi.fn(),
    },
  }),
}));

vi.mock("@/components/admin/shell", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/components/admin/shell")>();
  return {
    ...actual,
    useAdminSession: () => ({
      role: "ADMIN",
      isInstructor: false,
      allCourses: true,
      permissions: { overview: true, courses: true, grading: true, learners: true, certificates: true, moderation: true, mentoring: true, opportunities: true, kitbox: true, orders: true, plans: true, coupons: true, staff: true, settings: true, audit: true },
    }),
    Chart: ({ title }: { title: string }) => <div data-testid="mock-chart">{title}</div>,
  };
});

import { AdminOverview } from "@/components/admin/ops/overview";

describe("AdminOverview", () => {
  it("renders live EduConnect DB metrics and restricts revenue/MRR display to IDR", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <AdminOverview />
      </QueryClientProvider>,
    );

    const eco = await screen.findByTestId("overview-educonnect");
    expect(eco).toHaveTextContent("Siswa Terprofil");
    expect(eco).toHaveTextContent("Mentor Aktif");
    expect(eco).toHaveTextContent("5 Mitra UNDIP");
    expect(eco).toHaveTextContent("Sesi Mentoring");
    expect(eco).toHaveTextContent("1 menunggu");
    expect(eco).toHaveTextContent("Peluang Aktif");

    const rev = screen.getByTestId("overview-revenue");
    expect(rev).toHaveTextContent("Rp");
    expect(rev).not.toHaveTextContent("$");
    expect(rev).not.toHaveTextContent("₹");

    const mrr = screen.getByTestId("overview-mrr");
    expect(mrr).toHaveTextContent("Rp");
    expect(mrr).not.toHaveTextContent("$");
  });
});
