export type UserRole = 'CLIENT' | 'MANAGER' | 'EDITOR' | 'SUPER_ADMIN';

export type ProjectStatus =
  | 'REQUESTED'
  | 'ASSIGNED'
  | 'EDITING'
  | 'INTERNAL_REVIEW'
  | 'REVISIONS' // Internal revisions (Manager rejected or Client rejected -> Editor)
  | 'CLIENT_REVIEW'
  | 'COMPLETED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  // Client only fields
  credits_limit?: number;
  credits_used?: number;
  credit_settings?: {
    cost_short: number;
    cost_long: number;
  };
  assigned_manager_id?: string; // For Clients: which manager handles them
}

export type VideoType = 'SHORT' | 'LONG';

export interface ProjectVersion {
  id: string;
  name: string; // "Draft 1", "V2", "Final"
  url: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  created_at: string;
}

export interface Project {
  id: string;
  title: string;
  video_type: VideoType;
  cost?: number; // Calculated cost in credits
  instructions: string;
  assets_link: string; // URL
  due_date: string; // ISO Date
  status: ProjectStatus;
  // Editor Deadline logic
  editor_deadline?: string; // ISO String
  editor_hours_allocated?: number;

  client_id: string;
  manager_id?: string;
  editor_id?: string;

  deliverable_link?: string; // The final video link
  versions?: ProjectVersion[]; // History of drafts

  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: string;
  project_id: string;
  actor_id: string;
  action: string; // e.g., "Moved to Editing"
  timestamp: string;
}

export type ChannelType = 'DM' | 'PROJECT';

export interface Channel {
  id: string;
  type: ChannelType;
  name: string;
  avatar?: string;
  participants: User[]; // Full User objects (for role checking)
  last_message?: string;
  last_message_at?: string;
  unread_count?: number;
  project_id?: string; // Linked project if type is PROJECT
}

export interface Comment {
  id: string;
  project_id?: string; // Legacy/Optional: Keeping for backward compat if needed, or alias to channel_id
  channel_id: string; // The generic context ID (could be project ID or DM ID)
  author_id: string;
  content: string;
  media_url?: string;
  media_type?: 'audio' | 'image' | 'video' | 'file';
  is_internal: boolean;
  created_at: string;
}
