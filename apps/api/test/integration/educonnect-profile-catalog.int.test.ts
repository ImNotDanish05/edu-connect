import type { CourseCard, Me, Page } from "@open-lms/types";
import { beforeAll, describe, expect, test } from "vitest";
import { db } from "../../src/db/kysely";
import { as, createCourse, createUser, type TestUser } from "./harness";
import { token, updateCourse } from "./learning-helpers";

describe("educonnect: profile (1.1) & catalog educationLevel filter (1.2)", () => {
  const word = token();
  let student: TestUser;
  let owner: TestUser;
  let sdCourseId: string;
  let smaCourseId: string;

  beforeAll(async () => {
    student = await createUser({ role: "LEARNER" });
    owner = await createUser({ role: "INSTRUCTOR" });
    const sdCourse = await createCourse({ owner, accessMode: "FREE" });
    const smaCourse = await createCourse({ owner, accessMode: "PAID", price: { IDR: 59000 } });
    sdCourseId = sdCourse.id;
    smaCourseId = smaCourse.id;
    await updateCourse(sdCourseId, { title: `${word} IPAS SD`, education_levels: ["SD"] });
    await updateCourse(smaCourseId, { title: `${word} Ekonomi SMA`, education_levels: ["SMA"] });
  });

  test("updates SD/SMP/SMA student profile with Kurikulum Merdeka tags and rejects KULIAH / gradeYear 13", async () => {
    const res = await as(student)
      .patch("/api/users/me")
      .send({
        educationLevel: "SD",
        gradeYear: 5,
        interests: ["ipas-sd", "matematika", "ipas-sd"],
        learningGoals: "Menguasai IPAS dan berhitung pecahan",
      })
      .expect(200);
    const body = res.body as Me;
    expect(body.educationLevel).toBe("SD");
    expect(body.gradeYear).toBe(5);
    expect(body.interests).toEqual(["ipas-sd", "matematika"]);
    expect(body.learningGoals).toBe("Menguasai IPAS dan berhitung pecahan");
    expect(body.isMentor).toBe(false);

    await as(student).patch("/api/users/me").send({ educationLevel: "KULIAH" }).expect(400);
    await as(student).patch("/api/users/me").send({ gradeYear: 13 }).expect(400);
    await as(student).patch("/api/users/me").send({ interests: ["akuntansi"] }).expect(400);

    const fetched = (await as(student).get("/api/users/me").expect(200)).body as Me;
    expect(fetched.educationLevel).toBe("SD");
    expect(fetched.gradeYear).toBe(5);
    await db.updateTable("users").set({ education_level: "SMA", grade_year: 11 }).where("id", "=", student.id).execute();
  });

  test("filters catalog courses by educationLevel", async () => {
    const all = (await as(student).get(`/api/catalog/courses?q=${word}`).expect(200)).body as Page<CourseCard>;
    expect(all.items.map((c) => c.id).sort()).toEqual([sdCourseId, smaCourseId].sort());

    const sdOnly = (await as(student).get(`/api/catalog/courses?q=${word}&educationLevel=SD`).expect(200)).body as Page<CourseCard>;
    expect(sdOnly.items.map((c) => c.id)).toEqual([sdCourseId]);
    expect(sdOnly.items[0]?.educationLevels).toEqual(["SD"]);

    const smaOnly = (await as(student).get(`/api/catalog/courses?q=${word}&educationLevel=SMA`).expect(200)).body as Page<CourseCard>;
    expect(smaOnly.items.map((c) => c.id)).toEqual([smaCourseId]);
  });
});
