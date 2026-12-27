export type ProfileVisibility = 'public' | 'unlisted' | 'private';

export type ProjectStatus =
  | 'Idea'
  | 'Planning'
  | 'Building'
  | 'Prototype'
  | 'Launched'
  | 'Completed'
  | 'Paused';

export type LeaderboardPeriod = 'weekly' | 'monthly' | 'all_time';

export type ReportReason =
  | 'Spam'
  | 'Unsafe link'
  | 'Impersonation'
  | 'Harassment'
  | 'Misleading'
  | 'Other';

export interface CustomProfileSection {
  id: string;
  title: string;
  content: string;
  visible: boolean;
  order: number;
}

export interface ProfileLinkItem {
  id: string;
  label: string;
  url: string;
  platform?: string;
}

export interface PublicProfile {
  userId: string;
  username: string;
  displayName: string;
  bio: string;
  avatarPath?: string | null;
  avatarUrl?: string | null;
  coverPath?: string | null;
  coverUrl?: string | null;
  customSections: CustomProfileSection[];
  interests: string[];
  skills: string[];
  socialLinks: ProfileLinkItem[];
  externalLinks: ProfileLinkItem[];
  featuredAchievements: string[];
  visibility: ProfileVisibility;
  leaderboardOptIn: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FounderProject {
  id: string;
  userId: string;
  title: string;
  shortDescription: string;
  description: string;
  category: string;
  status: ProjectStatus;
  thumbnailPath?: string | null;
  thumbnailUrl?: string | null;
  websiteUrl?: string | null;
  repositoryUrl?: string | null;
  resourceLinks: ProfileLinkItem[];
  visibility: ProfileVisibility;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
  authorUsername?: string;
  authorDisplayName?: string;
}

export interface LeaderboardBreakdown {
  consistency: number;
  goals: number;
  learning: number;
  projects: number;
  achievements: number;
  companion: number;
  total: number;
}

export interface LeaderboardEntry {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  avatarUrl?: string | null;
  periodType: LeaderboardPeriod;
  periodStart: string;
  score: number;
  consistencyScore: number;
  goalScore: number;
  learningScore: number;
  projectScore: number;
  achievementScore: number;
  companionScore: number;
  updatedAt: string;
}

export interface LeaderboardEvent {
  id: string;
  eventType:
    | 'consistency_day'
    | 'goal_completed'
    | 'learning_milestone'
    | 'project_milestone'
    | 'achievement_earned'
    | 'companion_care';
  points: number;
  sourceReference: string;
  createdAt: string;
}

export interface DiveDraftBundle {
  profile: PublicProfile;
  projects: FounderProject[];
}

export interface DiveSchemaResult<T> {
  data: T;
  schemaReady: boolean;
  error?: string;
  hasMore?: boolean;
}
