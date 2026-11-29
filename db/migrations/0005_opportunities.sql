-- EduConnect Features 1.4 & 1.5: Opportunity Hub (Scholarships & Competitions SD–SMA/SMK) + Bookmarks.
CREATE TYPE opportunity_kind AS ENUM ('SCHOLARSHIP', 'COMPETITION');
CREATE TYPE opportunity_status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE opportunities (
  id               text PRIMARY KEY,
  slug             citext NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  kind             opportunity_kind NOT NULL,
  title            text NOT NULL CHECK (length(title) BETWEEN 3 AND 160),
  organizer        text NOT NULL CHECK (length(organizer) BETWEEN 1 AND 120),
  summary          text NOT NULL CHECK (length(summary) <= 300),
  description      text NOT NULL CHECK (length(description) <= 10000),
  requirements     text[] NOT NULL DEFAULT '{}',
  benefits         text[] NOT NULL DEFAULT '{}',
  education_levels education_level[] NOT NULL DEFAULT '{}',
  tags             text[] NOT NULL DEFAULT '{}',
  location         text CHECK (length(location) <= 120),
  registration_url text NOT NULL CHECK (length(registration_url) <= 500),
  source_url       text CHECK (length(source_url) <= 500),
  opens_at         timestamptz(3),
  deadline_at      timestamptz(3) NOT NULL,
  is_verified      boolean NOT NULL DEFAULT false,
  verified_at      timestamptz(3),
  verified_by      text REFERENCES users (id) ON DELETE SET NULL,
  status           opportunity_status NOT NULL DEFAULT 'DRAFT',
  save_count       integer NOT NULL DEFAULT 0,
  created_by       text REFERENCES users (id) ON DELETE SET NULL,
  created_at       timestamptz(3) NOT NULL DEFAULT now(),
  updated_at       timestamptz(3) NOT NULL DEFAULT now()
);
CREATE INDEX opportunities_public_idx ON opportunities (deadline_at, id) WHERE status = 'PUBLISHED';
CREATE INDEX opportunities_levels_idx ON opportunities USING gin (education_levels);
CREATE INDEX opportunities_title_trgm ON opportunities USING gin (title gin_trgm_ops);

CREATE TABLE saved_opportunities (
  user_id        text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  opportunity_id text NOT NULL REFERENCES opportunities (id) ON DELETE CASCADE,
  created_at     timestamptz(3) NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, opportunity_id)
);
CREATE INDEX saved_opportunities_user_idx ON saved_opportunities (user_id, created_at DESC, opportunity_id DESC);
