import { describe, expect, it } from "vitest";
import { computeCompatibility } from "@/lib/educonnect/mentor-match";

describe("mentor compatibility score (Feature 1.3)", () => {
  const mentor = {
    educationLevels: ["SMA" as const],
    interests: ["ekonomi" as const, "persiapan-snbt" as const, "matematika" as const],
    specialties: ["Ekonomi SMA", "Persiapan SNBT"],
    isVerified: true,
  };

  it("returns null when student has no educationLevel and no interests", () => {
    expect(
      computeCompatibility(
        { educationLevel: null, gradeYear: null, interests: [], learningGoals: null },
        mentor,
      ),
    ).toBeNull();
  });

  it("scores 100 on a full match (level 35 + 3 interests 45 + goal keyword 10 + verified 10)", () => {
    const res = computeCompatibility(
      {
        educationLevel: "SMA",
        gradeYear: 11,
        interests: ["ekonomi", "persiapan-snbt", "matematika"],
        learningGoals: "Lolos SNBT Ekonomi FEB UNDIP",
      },
      mentor,
    );
    expect(res).not.toBeNull();
    expect(res!.score).toBe(100);
    expect(res!.reasons).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/Membimbing jenjang SMA/),
        expect.stringMatching(/3 minat sama/),
        expect.stringMatching(/Mentor terverifikasi/),
      ]),
    );
  });

  it("gives partial score when level does not match and mentor is unverified", () => {
    const res = computeCompatibility(
      {
        educationLevel: "SD",
        gradeYear: 5,
        interests: ["ekonomi", "biologi", "fisika"],
        learningGoals: null,
      },
      { ...mentor, isVerified: false },
    );
    expect(res).not.toBeNull();
    // 0 (level) + 15 (1 of 3 interests) + 0 (goal) + 0 (verified) = 15
    expect(res!.score).toBe(15);
  });
});
