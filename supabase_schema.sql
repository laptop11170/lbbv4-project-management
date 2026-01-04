-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ENUMS
CREATE TYPE user_role AS ENUM ('CLIENT', 'MANAGER', 'EDITOR', 'SUPER_ADMIN');
CREATE TYPE project_status AS ENUM ('REQUESTED', 'ASSIGNED', 'EDITING', 'INTERNAL_REVIEW', 'REVISIONS', 'CLIENT_REVIEW', 'COMPLETED');
CREATE TYPE video_type AS ENUM ('SHORT', 'LONG');
CREATE TYPE channel_type AS ENUM ('DM', 'PROJECT');
CREATE TYPE version_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- PROFILES (Users)
-- Note: In a real Supabase app, this usually links to auth.users using a trigger.
-- For now, we allow inserting directly for the migration from mockDB.
CREATE TABLE profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email TEXT UNIQUE NOT NULL,
    full_name TEXT,
    role user_role NOT NULL DEFAULT 'CLIENT',
    avatar_url TEXT,
    
    -- Client specific fields
    credits_limit NUMERIC DEFAULT 0,
    credits_used NUMERIC DEFAULT 0,
    credit_cost_short NUMERIC DEFAULT 0.5,
    credit_cost_long NUMERIC DEFAULT 1.0,
    assigned_manager_id UUID REFERENCES profiles(id),

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- PROJECTS
CREATE TABLE projects (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title TEXT NOT NULL,
    video_type video_type NOT NULL,
    cost NUMERIC DEFAULT 0,
    instructions TEXT,
    assets_link TEXT,
    due_date TIMESTAMPTZ,
    status project_status DEFAULT 'REQUESTED',
    
    -- Deadline logic
    editor_deadline TIMESTAMPTZ,
    editor_hours_allocated NUMERIC,

    -- Relations
    client_id UUID REFERENCES profiles(id) NOT NULL,
    manager_id UUID REFERENCES profiles(id),
    editor_id UUID REFERENCES profiles(id),

    deliverable_link TEXT,

    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- PROJECT VERSIONS
CREATE TABLE project_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    status version_status DEFAULT 'PENDING',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- CHANNELS
CREATE TABLE channels (
    id TEXT PRIMARY KEY, -- Using TEXT to support legacy IDs like 'dm_u1_u2' if needed, or UUIDs
    type channel_type NOT NULL,
    name TEXT,
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- CHANNEL PARTICIPANTS
CREATE TABLE channel_participants (
    channel_id TEXT REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
    user_id UUID REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (channel_id, user_id)
);

-- COMMENTS (Messages)
CREATE TABLE comments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    channel_id TEXT REFERENCES channels(id) ON DELETE CASCADE NOT NULL,
    author_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    content TEXT NOT NULL,
    media_url TEXT,
    media_type TEXT,
    is_internal BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ACTIVITY LOGS
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
    actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
    action TEXT NOT NULL,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- SECURITY POLICIES (RLS)
-- For development clarity, we are enabling RLS but adding a policy to allow public access.
-- IMPORTANT: You should refine these policies before going to production!
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE channel_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE activity_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all access for dev" ON profiles FOR ALL USING (true);
CREATE POLICY "Allow all access for dev" ON projects FOR ALL USING (true);
CREATE POLICY "Allow all access for dev" ON project_versions FOR ALL USING (true);
CREATE POLICY "Allow all access for dev" ON channels FOR ALL USING (true);
CREATE POLICY "Allow all access for dev" ON channel_participants FOR ALL USING (true);
CREATE POLICY "Allow all access for dev" ON comments FOR ALL USING (true);
CREATE POLICY "Allow all access for dev" ON activity_logs FOR ALL USING (true);

-- SEED DATA (From mock-db.ts)
-- We use fixed UUIDs if you want to preserve exact relationships, or let them generate.
-- Since the mockDB used specific string IDs like "u_admin_1", we might can't use them directly as UUIDs.
-- Supabase/Postgres UUIDs must be valid UUID format (8-4-4-4-12 hex).
-- "u_admin_1" is NOT a valid UUID.
-- SOLUTION: We will let Postgres generate new UUIDs, but we need to capture them to set relationships.
-- Alternatively, we can use a temporary text mapping or just manually generate valid UUIDs for the seed.

-- Let's use some deterministic UUIDs for the seed data so we can link them easily.

-- Users
INSERT INTO profiles (id, full_name, email, role, avatar_url, credits_limit, credits_used, credit_cost_short, credit_cost_long)
VALUES 
    ('00000000-0000-0000-0000-000000000001', 'Super Boss', 'boss@studio.com', 'SUPER_ADMIN', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Boss', 0, 0, 0, 0),
    ('00000000-0000-0000-0000-000000000002', 'Sarah Manager', 'sarah@studio.com', 'MANAGER', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah', 0, 0, 0, 0),
    ('00000000-0000-0000-0000-000000000003', 'Mike Editor', 'mike@studio.com', 'EDITOR', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Mike', 0, 0, 0, 0),
    ('00000000-0000-0000-0000-000000000004', 'Jessica Editor', 'jess@studio.com', 'EDITOR', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jess', 0, 0, 0, 0);

-- Client (Acme Corp) - Linked to Sarah Manager
INSERT INTO profiles (id, full_name, email, role, avatar_url, credits_limit, credits_used, credit_cost_short, credit_cost_long, assigned_manager_id)
VALUES 
    ('00000000-0000-0000-0000-000000000005', 'Acme Corp', 'client@acme.com', 'CLIENT', 'https://api.dicebear.com/7.x/avataaars/svg?seed=Acme', 5, 1, 0.5, 1.0, '00000000-0000-0000-0000-000000000002');

-- Project (Q4 Marketing Teaser)
INSERT INTO projects (id, title, video_type, instructions, assets_link, due_date, status, client_id, manager_id)
VALUES
    ('00000000-0000-0000-0000-000000000006', 'Q4 Marketing Teaser', 'SHORT', 'Fast paced, upbeat music. Use the raw footage from the drive.', 'https://drive.google.com/drive/folders/mock', NOW() + INTERVAL '3 days', 'REQUESTED', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002');
