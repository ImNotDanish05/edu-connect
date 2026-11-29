-- EduConnect Feature 1.3: 1-on-1 Mentoring (UNDIP focus + partner universities, WIB scheduling).
CREATE TYPE mentor_session_status AS ENUM ('PENDING', 'CONFIRMED', 'DECLINED', 'CANCELED', 'COMPLETED');
CREATE TYPE mentor_delivery_mode AS ENUM ('ONLINE', 'OFFLINE', 'HYBRID');

CREATE TABLE mentor_profiles (
  id                 text PRIMARY KEY,
  user_id            text NOT NULL UNIQUE REFERENCES users (id) ON DELETE CASCADE,
  headline           text NOT NULL CHECK (length(headline) BETWEEN 1 AND 120),
  bio                text CHECK (length(bio) <= 2000),
  institution        text CHECK (length(institution) <= 120),
  major              text CHECK (length(major) <= 120),
  is_undip_partner   boolean NOT NULL DEFAULT false,
  delivery_mode      mentor_delivery_mode NOT NULL DEFAULT 'ONLINE',
  specialties        text[] NOT NULL DEFAULT '{}' CHECK (cardinality(specialties) <= 12),
  interests          text[] NOT NULL DEFAULT '{}' CHECK (cardinality(interests) <= 10),
  education_levels   education_level[] NOT NULL DEFAULT '{}',
  session_minutes    smallint NOT NULL DEFAULT 60 CHECK (session_minutes IN (30, 45, 60, 90)),
  price_per_session  integer NOT NULL DEFAULT 0 CHECK (price_per_session >= 0),
  is_verified        boolean NOT NULL DEFAULT false,
  verified_at        timestamptz(3),
  verified_by        text REFERENCES users (id) ON DELETE SET NULL,
  is_active          boolean NOT NULL DEFAULT true,
  sessions_completed integer NOT NULL DEFAULT 0,
  created_at         timestamptz(3) NOT NULL DEFAULT now(),
  updated_at         timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (is_undip_partner OR delivery_mode = 'ONLINE')
);
CREATE INDEX mentor_profiles_levels_idx ON mentor_profiles USING gin (education_levels);
CREATE INDEX mentor_profiles_specialties_idx ON mentor_profiles USING gin (specialties);
CREATE INDEX mentor_profiles_undip_idx ON mentor_profiles (is_undip_partner, is_active);

-- Weekly availability windows in WIB (Asia/Jakarta, UTC+7 fixed). 0 = Sunday .. 6 = Saturday.
CREATE TABLE mentor_availability (
  id           text PRIMARY KEY,
  mentor_id    text NOT NULL REFERENCES mentor_profiles (id) ON DELETE CASCADE,
  weekday      smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),
  start_minute smallint NOT NULL CHECK (start_minute BETWEEN 0 AND 1439),
  end_minute   smallint NOT NULL CHECK (end_minute <= 1440),
  CHECK (end_minute > start_minute),
  UNIQUE (mentor_id, weekday, start_minute)
);

CREATE TABLE mentor_sessions (
  id                  text PRIMARY KEY,
  mentor_id           text NOT NULL REFERENCES mentor_profiles (id) ON DELETE CASCADE,
  student_id          text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  scheduled_at        timestamptz(3) NOT NULL,
  duration_minutes    smallint NOT NULL,
  delivery_mode       mentor_delivery_mode NOT NULL DEFAULT 'ONLINE' CHECK (delivery_mode IN ('ONLINE', 'OFFLINE')),
  topic               text NOT NULL CHECK (length(topic) BETWEEN 3 AND 120),
  message             text CHECK (length(message) <= 1000),
  status              mentor_session_status NOT NULL DEFAULT 'PENDING',
  compatibility_score smallint CHECK (compatibility_score BETWEEN 0 AND 100),
  meeting_url         text CHECK (length(meeting_url) <= 500),
  location_note       text CHECK (length(location_note) <= 300),
  cancel_reason       text CHECK (length(cancel_reason) <= 300),
  canceled_by         text REFERENCES users (id) ON DELETE SET NULL,
  responded_at        timestamptz(3),
  completed_at        timestamptz(3),
  canceled_at         timestamptz(3),
  created_at          timestamptz(3) NOT NULL DEFAULT now(),
  updated_at          timestamptz(3) NOT NULL DEFAULT now(),
  CHECK (status <> 'CONFIRMED' OR delivery_mode <> 'ONLINE' OR meeting_url IS NOT NULL)
);
CREATE UNIQUE INDEX mentor_sessions_slot_uniq ON mentor_sessions (mentor_id, scheduled_at) WHERE status IN ('PENDING', 'CONFIRMED');
CREATE INDEX mentor_sessions_student_idx ON mentor_sessions (student_id, created_at DESC, id DESC);
CREATE INDEX mentor_sessions_student_month_idx ON mentor_sessions (student_id, scheduled_at) WHERE status IN ('PENDING', 'CONFIRMED', 'COMPLETED');
CREATE INDEX mentor_sessions_mentor_idx ON mentor_sessions (mentor_id, created_at DESC, id DESC);
