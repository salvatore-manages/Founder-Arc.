export type PrimaryTab = 'home' | 'memo' | 'more';

export type MoreSectionId =
  | 'hub'
  | 'companion'
  | 'analytics'
  | 'history'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'comparison'
  | 'games'
  | 'tools'
  | 'guides'
  | 'reminders'
  | 'settings';

export type StorageMode = 'supabase' | 'local';

export type DashboardPreference =
  | 'Minimal'
  | 'Analytical'
  | 'Colorful and Organized'
  | 'Calendar-focused';

export type GraphGranularity = 'daily' | 'weekly' | 'monthly' | 'yearly';

export type GraphRange = '7d' | '14d' | '30d' | '12w' | '12m' | 'yearly';

export type PriorityLevel = 'low' | 'medium' | 'high';

export type CompanionSpecies = 'cat' | 'dog' | 'bunny' | 'fox' | 'penguin';

export type CompanionBehaviorState =
  | 'IDLE'
  | 'WALKING'
  | 'SITTING'
  | 'SLEEPING'
  | 'HAPPY'
  | 'CURIOUS'
  | 'CELEBRATING'
  | 'RESTING';

export type CompanionAccessoryId =
  | 'scarf'
  | 'glasses'
  | 'beanie'
  | 'star_pin'
  | 'sprout';

export type CompanionEnvironmentId =
  | 'cozy_desk'
  | 'sunlit_garden'
  | 'night_studio'
  | 'cloud_rooftop';

export interface CompanionEventRecord {
  id: string;
  label: string;
  xpEarned: number;
  createdAt: string;
}

export interface CompanionProfile {
  name: string;
  species: CompanionSpecies;
  equippedAccessory: CompanionAccessoryId | null;
  activeEnvironment: CompanionEnvironmentId;
  paused: boolean;
  pauseNote?: string;
  floatingEnabled: boolean;
  reducedMotion: boolean;
  interactionBonusXp: number;
  lastInteractionAt?: string;
  recentEvents: CompanionEventRecord[];
}

export type ReminderTone = 'playful' | 'gentle' | 'direct';

export type RoleOption =
  | 'Student'
  | 'Aspiring Founder'
  | 'Startup Founder'
  | 'Independent Creator'
  | 'Professional'
  | 'Other';

export type InterestOption =
  | 'AI'
  | 'Software Development'
  | 'Cybersecurity'
  | 'Automation'
  | 'Design'
  | 'Filmmaking'
  | 'Marketing'
  | 'Finance'
  | 'Hardware'
  | 'Research'
  | 'Other';

export type ChallengeOption =
  | 'Consistency'
  | 'Time Management'
  | 'Focus'
  | 'Remembering Tasks'
  | 'Learning'
  | 'Execution'
  | 'Motivation';

export type TypicalDayOption =
  | 'Morning-focused'
  | 'Afternoon-focused'
  | 'Evening-focused'
  | 'Flexible';

export type TrackOption =
  | 'Projects'
  | 'Habits'
  | 'Learning'
  | 'Tasks'
  | 'Achievements'
  | 'Meetings'
  | 'Personal Development';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  firstName: string;
  avatarUrl?: string;
}

export interface OnboardingAnswers {
  currentStep: number;
  completed: boolean;
  roleDescription: RoleOption | '';
  primaryInterests: InterestOption[];
  currentlyBuilding: string;
  biggestGoals: [string, string, string];
  biggestChallenge: ChallengeOption | '';
  typicalDay: TypicalDayOption | '';
  dailyReminderTime: string;
  trackingFocus: TrackOption[];
  dashboardPreference: DashboardPreference;
  usefulNote: string;
  completedAt?: string;
}

export interface DashboardPreferences {
  layoutStyle: DashboardPreference;
  dailyReminderTime: string;
  activeGraphRange: GraphRange;
  browserNotificationsEnabled: boolean;
  benchmarkingOptIn: boolean;
  analyticsConsent: boolean;
  petName?: string;
  companion?: CompanionProfile;
  reminderTimezone?: string;
  quietHoursStart?: string;
  quietHoursEnd?: string;
  reminderTone?: ReminderTone;
}

export interface UserGoal {
  id: string;
  title: string;
  description?: string;
  category: string;
  status: 'active' | 'completed' | 'archived';
  priority: PriorityLevel;
  targetDate?: string;
  source: 'onboarding' | 'manual';
  createdAt: string;
}

export interface ActivityRecord {
  id: string;
  title: string;
  category: string;
  activityDate: string; // YYYY-MM-DD
  activityTime?: string; // HH:MM
  priority: PriorityLevel;
  isMilestone?: boolean;
  completed: boolean;
  completedAt?: string;
  durationMinutes?: number;
  goalId?: string;
  notes?: string;
  createdAt: string;
}

export interface ReminderRecord {
  id: string;
  title: string;
  message?: string;
  timeOfDay: string; // HH:MM
  cadence: 'daily' | 'weekdays' | 'once';
  recurringDays: string[]; // ['Mon', 'Tue', ...]
  enabled: boolean;
  source: 'onboarding' | 'manual';
  createdAt: string;
}

export interface MemoImageRecord {
  id: string;
  memoId: string;
  storagePath: string;
  signedUrl?: string; // runtime signed URL for private bucket display (or local data URL in preview)
  altText?: string;
  createdAt: string;
}

export interface MemoRecord {
  id: string;
  title: string;
  body: string;
  memoDate: string; // YYYY-MM-DD
  tags: string[];
  externalUrls: string[];
  isFavorite: boolean;
  images: MemoImageRecord[];
  createdAt: string;
}

export interface AchievementRecord {
  id: string;
  title: string;
  description?: string;
  achievedOn: string; // YYYY-MM-DD
  createdAt: string;
}

export type GameKey = 'memory_match' | 'pattern_recognition';

export interface GameScoreRecord {
  id: string;
  gameKey: GameKey;
  score: number;
  durationSeconds?: number;
  playedAt: string;
}

export type ToolCategory =
  | 'AI Tools'
  | 'Coding and Development'
  | 'Cybersecurity'
  | 'Automation'
  | 'Design'
  | 'Video Editing'
  | 'Marketing'
  | 'Productivity'
  | 'Finance'
  | 'Business and Startup'
  | 'Research'
  | 'No-code Development';

export type PricingClassification = 'Free' | 'Paid' | 'Freemium';

export interface FounderToolItem {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  websiteUrl: string;
  pricing: PricingClassification;
  features: string[];
  tags: string[];
}

export interface AutomationGuideItem {
  id: string;
  title: string;
  summary: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  toolsRequired: string[];
  steps: string[];
  externalLinks: { label: string; url: string }[];
  pricing: PricingClassification;
}

export interface WorkspaceData {
  profile: UserProfile;
  onboarding: OnboardingAnswers;
  preferences: DashboardPreferences;
  goals: UserGoal[];
  activities: ActivityRecord[];
  reminders: ReminderRecord[];
  memos: MemoRecord[];
  achievements: AchievementRecord[];
  gameScores: GameScoreRecord[];
}

export interface DiscoverResource {
  id: string;
  title: string;
  source: string;
  summary: string;
  readTime: string;
  interests: InterestOption[];
  url: string;
}
