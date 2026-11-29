import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  listKitboxPackages,
  resetDemoData,
  submitKitboxRequest,
} from "@/lib/educonnect/mock-store";

describe("KitBox store & revision rules (Features 1.7 & 1.8)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetDemoData();
  });

  it("seeds 4 SD-SMA/SMK packages (SD, SMP IPA, SMP IPS, SMA/SMK) with zero KULIAH and zero Soshum", () => {
    const pkgs = listKitboxPackages();
    expect(pkgs).toHaveLength(4);
    expect(pkgs.map((p) => p.id)).toEqual([
      "pkg_01_sd",
      "pkg_02_smp",
      "pkg_02b_smp_soshum",
      "pkg_03_sma",
    ]);

    for (const pkg of pkgs) {
      expect(pkg.educationLevels).not.toContain("KULIAH");
      expect(pkg.name).not.toMatch(/soshum/i);
      expect(pkg.contentOptions?.some((o) => /soshum/i.test(o))).toBe(false);
      expect(pkg.contentOptions?.length ?? 0).toBeGreaterThanOrEqual(2);
    }

    const sdPkg = pkgs.find((p) => p.id === "pkg_01_sd")!;
    expect(sdPkg.contents.some((item) => item.includes("/"))).toBe(true);
  });

  it("requires and stores selectedOption when submitting a claim request", () => {
    expect(() =>
      submitKitboxRequest({
        packageId: "pkg_02b_smp_soshum",
        recipientName: "Nadia Putri",
        phone: "081234567890",
        educationLevel: "SMP",
        institution: "SMPN 2 Semarang",
        shippingAddress: "Jl. Brigjen Katamso No. 10, Semarang",
        city: "Semarang",
        reason: "Membutuhkan buku latihan IPS dan atlas untuk persiapan ujian sekolah SMP.",
      }),
    ).toThrow(/pilih salah satu opsi isi paket/i);

    const created = submitKitboxRequest({
      packageId: "pkg_02b_smp_soshum",
      selectedOption: "Fokus IPS Terpadu (Sejarah, Geografi, Ekonomi)",
      recipientName: "Nadia Putri",
      phone: "081234567890",
      educationLevel: "SMP",
      institution: "SMPN 2 Semarang",
      shippingAddress: "Jl. Brigjen Katamso No. 10, Semarang",
      city: "Semarang",
      reason: "Membutuhkan buku latihan IPS dan atlas untuk persiapan ujian sekolah SMP.",
    });

    expect(created.selectedOption).toBe("Fokus IPS Terpadu (Sejarah, Geografi, Ekonomi)");
    expect(created.package.id).toBe("pkg_02b_smp_soshum");
  });

  it("migrates legacy localStorage kitbox packages while preserving existing stock and requests", async () => {
    window.localStorage.setItem(
      "educonnect.mock.v1",
      JSON.stringify({
        profile: { educationLevel: "SMA", gradeYear: 11, interests: [], learningGoals: null },
        activeMentorId: "mnt_01_rizky",
        mentors: [],
        sessions: [],
        opportunities: [],
        savedOpportunityIds: [],
        kitboxPackages: [
          {
            id: "pkg_01_sd",
            slug: "starter-kit-sd-ceria",
            name: "Starter Kit SD Ceria",
            summary: "Old summary",
            contents: ["2 Buku Bacaan & Latihan Matematika Dasar SD"],
            educationLevels: ["SD"],
            stock: 5,
            imageUrl: null,
            status: "ACTIVE",
          },
          {
            id: "pkg_02_smp",
            slug: "paket-sains-dan-matematika-smp",
            name: "Paket Sains & Matematika SMP",
            summary: "Old SMP",
            contents: ["Old"],
            contentOptions: ["Fokus Matematika & Aljabar SMP"],
            educationLevels: ["SMP"],
            stock: 4,
            imageUrl: null,
            status: "ACTIVE",
          },
          {
            id: "pkg_03_sma",
            slug: "kit-persiapan-snbt-dan-akuntansi-sma",
            name: "Kit Persiapan SNBT & Akuntansi SMA",
            summary: "Old SMA",
            contents: ["1 Buku Pengantar Akuntansi & Ekonomi SMA"],
            educationLevels: ["SMA", "KULIAH"],
            stock: 3,
            imageUrl: null,
            status: "ACTIVE",
          },
        ],
        kitboxRequests: [{ id: "req_legacy", package: { id: "pkg_01_sd", name: "Starter Kit SD Ceria" }, status: "SUBMITTED", recipientName: "Budi", city: "Semarang", reason: "Butuh buku", adminNote: null, createdAt: "2026-11-20T00:00:00Z", updatedAt: "2026-11-20T00:00:00Z" }],
        kitboxDonations: [],
        baseImpact: { itemsDonated: 110, donors: 40, kitsDelivered: 63, studentsHelped: 63 },
      }),
    );

    vi.resetModules();
    const freshStore = await import("@/lib/educonnect/mock-store");
    const migrated = freshStore.listKitboxPackages();

    expect(migrated).toHaveLength(4);
    expect(migrated.find((p) => p.id === "pkg_01_sd")?.stock).toBe(5);
    expect(migrated.find((p) => p.id === "pkg_02_smp")?.name).toBe("Paket IPA & Matematika SMP");
    expect(migrated.find((p) => p.id === "pkg_03_sma")?.educationLevels).toEqual(["SMA"]);
    expect(migrated.some((p) => p.id === "pkg_02b_smp_soshum")).toBe(true);
    expect(freshStore.listMyKitboxRequests().some((r) => r.id === "req_legacy")).toBe(true);
  });
});
