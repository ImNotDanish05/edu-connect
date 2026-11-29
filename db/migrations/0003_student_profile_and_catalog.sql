-- EduConnect Features 1.1, 1.2 & Plan: strictly SD, SMP, and SMA/SMK (grades 1–12).
CREATE TYPE education_level AS ENUM ('SD', 'SMP', 'SMA');

-- 1. Student learning profile on users
ALTER TABLE users
  ADD COLUMN education_level education_level,
  ADD COLUMN grade_year      smallint CHECK (grade_year BETWEEN 1 AND 12),
  ADD COLUMN interests       text[] NOT NULL DEFAULT '{}' CHECK (cardinality(interests) <= 10),
  ADD COLUMN learning_goals  text CHECK (length(learning_goals) <= 500);

CREATE INDEX users_education_level_idx ON users (education_level) WHERE education_level IS NOT NULL;
CREATE INDEX users_interests_idx ON users USING gin (interests);

-- 2. Education level tags on courses catalog for SD / SMP / SMA-SMK filtering
ALTER TABLE courses
  ADD COLUMN education_levels education_level[] NOT NULL DEFAULT '{}';

CREATE INDEX courses_education_levels_idx ON courses USING gin (education_levels);

-- 3. Monthly 1-on-1 mentoring session quota on subscription plans (default 6x/month)
ALTER TABLE plans
  ADD COLUMN monthly_mentor_sessions smallint NOT NULL DEFAULT 6 CHECK (monthly_mentor_sessions BETWEEN 0 AND 60);
