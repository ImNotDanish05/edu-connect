import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Classroom, ClassroomItem } from "@open-lms/types";
import { TooltipProvider } from "@open-lms/ui";

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
});

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

import { ClassroomProvider } from "@/components/classroom/classroom-context";
import { CurriculumPanel } from "@/components/classroom/curriculum-panel";

const item = (id: string, title: string, completed = false): ClassroomItem => ({
  id,
  kind: "LECTURE",
  title,
  lectureKind: "VIDEO",
  durationSeconds: 60,
  isPreview: false,
  progress: { completed, completedAt: completed ? "2026-01-01T00:00:00Z" : null, positionSeconds: 0, watchedPercent: completed ? 100 : 0 },
  status: null,
  bookmarked: false,
});

function renderPanel(items: ClassroomItem[]) {
  const classroom: Classroom = {
    course: { id: "c1", slug: "demo", title: "Demo", coverUrl: null, certificateEnabled: false, allowDownloads: false },
    role: "LEARNER",
    enrollment: { id: "e1", progressPercent: 0, completedItems: items.filter((i) => i.progress.completed).length, totalItems: items.length, completedAt: null, validUntil: null },
    sections: [{ id: "s1", title: "Bagian 1", items, completedCount: items.filter((i) => i.progress.completed).length }],
    resumeItemId: items[0]?.id ?? null,
    certificate: null,
    settings: { videoCompletePercent: 90 },
  };
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider delayDuration={0}>
        <ClassroomProvider
          value={{
            slug: "demo",
            classroom,
            itemId: items[0]?.id ?? null,
            player: { current: null },
            finished: null,
            setFinished: vi.fn(),
            openCurriculum: vi.fn(),
          }}
        >
          <CurriculumPanel />
        </ClassroomProvider>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe("CurriculumPanel sequential lock", () => {
  it("locks items after the first incomplete item and shows hover message", async () => {
    const user = userEvent.setup();
    renderPanel([item("i1", "Video 1", false), item("i2", "Artikel 2", false)]);

    expect(screen.getAllByTestId("curriculum-item")).toHaveLength(1);
    const locked = screen.getByTestId("curriculum-item-locked");
    expect(locked).toHaveAttribute("aria-disabled", "true");
    expect(locked).toHaveAttribute("aria-label", expect.stringContaining("Mark as done atau Next"));

    await user.hover(locked);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("Selesaikan materi sebelumnya (klik Mark as done atau Next) untuk membuka");
  });

  it("unlocks the next item once the previous item is completed", () => {
    renderPanel([item("i1", "Video 1", true), item("i2", "Artikel 2", false)]);
    expect(screen.getAllByTestId("curriculum-item")).toHaveLength(2);
    expect(screen.queryByTestId("curriculum-item-locked")).not.toBeInTheDocument();
  });
});
