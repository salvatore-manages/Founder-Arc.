export type PrimaryTab = 'home' | 'memo' | 'dive' | 'leaderboard' | 'profile' | 'more';

export type MoreSectionId =
  | 'hub'
  | 'companion'
  | 'studio'
  | 'timers'
  | 'notifications'
  | 'analytics'
  | 'history'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'comparison'
  | 'games'
  | 'alternatives'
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

export type VisualExperienceMode = 'glass' | 'minimal' | 'analytical' | 'garden';

export type FounderProfileType =
  | 'AI Engineer'
  | 'Cybersecurity Learner'
  | 'Automation Specialist'
  | 'AI Video Creator'
  | 'Software Developer'
  | 'Startup Founder'
  | 'Designer'
  | 'Digital Marketer'
  | 'Researcher'
  | 'Finance Learner'
  | 'Content Creator'
  | 'No-code Builder'
  | 'Generalist Founder'
  | 'Custom Profile';

export type DashboardWidgetId =
  | 'hero_greeting'
  | 'summary_stats'
  | 'progress_graph'
  | 'daily_focus'
  | 'active_goals'
  | 'companion_card'
  | 'reminders_card'
  | 'achievements_card'
  | 'quick_timer'
  | 'specialized_sections'
  | 'discover_shelf'
  | 'arcade_strip';

export interface DashboardWidgetConfig {
  id: DashboardWidgetId;
  visible: boolean;
  pinned: boolean;
  size: 'normal' | 'wide';
}

export interface DashboardLayoutPreset {
  id: string;
  name: string;
  accentColor: string;
  chartStyle: 'bars' | 'line' | 'area';
  showStreakMetric: boolean;
  showCompletionMetric: boolean;
  showAchievementsMetric: boolean;
  widgets: DashboardWidgetConfig[];
}

export interface SpecializedSectionEntry {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
}

export interface SpecializedSection {
  id: string;
  category: 'Productivity' | 'AI' | 'Cybersecurity' | 'Creative' | 'Business' | 'Automation' | 'Custom';
  title: string;
  description: string;
  entries: SpecializedSectionEntry[];
}

export type TimerMode = 'countdown' | 'stopwatch' | 'pomodoro' | 'interval';

export interface TimerPreset {
  id: string;
  name: string;
  mode: TimerMode;
  durationMinutes: number;
  breakMinutes: number;
  longBreakMinutes: number;
  repetitions: number;
  soundEnabled: boolean;
  notifyEnabled: boolean;
  color: string;
  linkedGoalId?: string;
  linkedProject?: string;
}

export interface FocusSessionRecord {
  id: string;
  presetName: string;
  mode: TimerMode;
  durationSeconds: number;
  completedAt: string;
  linkedGoalId?: string;
}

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
  foodInventory?: number;
  totalMealsFed?: number;
  petRemindersEnabled?: boolean;
  unlockedAnimations?: string[];
  lastInteractionAt?: string;
  recentEvents: CompanionEventRecord[];
}

export type ReminderTone =
  | 'playful'
  | 'gentle'
  | 'direct'
  | 'friendly'
  | 'genz'
  | 'professional'
  | 'motivational'
  | 'peaceful'
  | 'funny'
  | 'custom';

export interface RandomReminderSettings {
  enabled: boolean;
  eligibleDays: string[];
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  maxPerDay: number; // 1..5
  style: ReminderTone;
  customMessage?: string;
}

export interface NotificationRule {
  id: string;
  title: string;
  message: string;
  timeOfDay: string; // HH:MM
  days: string[];
  timezone: string;
  repeat: 'daily' | 'weekdays' | 'weekly' | 'once';
  linkedGoalId?: string;
  tone: ReminderTone;
  enabled: boolean;
}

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
  founderProfile?: FounderProfileType;
  customProfileLabel?: string;
  primaryInterests: InterestOption[];
  currentlyBuilding: string;
  biggestGoals: [string, string, string];
  biggestChallenge: ChallengeOption | '';
  typicalDay: TypicalDayOption | '';
  dailyReminderTime: string;
  trackingFocus: TrackOption[];
  dashboardPreference: DashboardPreference;
  visualMode?: VisualExperienceMode;
  usefulNote: string;
  completedAt?: string;
}

export interface DashboardPreferences {
  layoutStyle: DashboardPreference;
  visualMode?: VisualExperienceMode;
  founderProfile?: FounderProfileType;
  customProfileLabel?: string;
  activeLayoutId?: string;
  savedLayouts?: DashboardLayoutPreset[];
  specializedSections?: SpecializedSection[];
  timerPresets?: TimerPreset[];
  focusSessions?: FocusSessionRecord[];
  notificationRules?: NotificationRule[];
  randomReminderSettings?: RandomReminderSettings;
  customToneMessage?: string;
  favoriteToolIds?: string[];
  favoriteGuideIds?: string[];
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
  signedUrl?: string;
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

export type GameKey =
  | 'memory_match'
  | 'pattern_recognition'
  | 'logic_grid'
  | 'code_breaker'
  | 'speed_typing'
  | 'word_association'
  | 'focus_quest'
  | 'decision_simulator'
  | 'startup_architect'
  | 'idea_machine';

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

export type PricingClassification = 'Free' | 'Paid' | 'Freemium' | 'Open-source';

export interface FounderToolItem {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  websiteUrl: string;
  pricing: PricingClassification;
  features: string[];
  tags: string[];
  replaces?: string;
  limitations?: string;
  platforms?: string;
  lastVerified?: string;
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
  intro?: string;
  whyUseIt?: string;
  freeVsPaid?: string;
  troubleshooting?: string[];
  verificationStatus?: 'verified' | 'requires_verification';
  lastVerified?: string;
}

export interface FreeAlternativeItem {
  id: string;
  category:
    | 'AI'
    | 'Video Editing'
    | 'Design'
    | 'Productivity'
    | 'Automation'
    | 'Coding'
    | 'Research'
    | 'Project Management'
    | 'Marketing'
    | 'Analytics'
    | 'Writing'
    | 'Collaboration'
    | 'Website Development';
  replaces: string;
  name: string;
  websiteUrl: string;
  description: string;
  classification: 'Free' | 'Open-source' | 'Freemium' | 'Paid';
  features: string[];
  limitations: string;
  platforms: string;
  lastVerified: string;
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
