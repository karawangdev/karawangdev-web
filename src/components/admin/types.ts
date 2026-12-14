import type { AdminDashboardData } from '../../lib/db';

export type AdminTabKey =
  | 'overview'
  | 'applications'
  | 'partners'
  | 'events'
  | 'jobs'
  | 'projects'
  | 'devlogs'
  | 'members'
  | 'milestones'
  | 'releases'
  | 'automation';

export interface IntegrationHealth {
  discordAnnouncements: boolean;
  discordWeeklyDigest: boolean;
  discordShowcase: boolean;
  discordAdmin: boolean;
  discordIntroduce: boolean;
  cronSecret: boolean;
  githubOAuth: boolean;
  sessionSecret: boolean;
}

export type CallAdminApiFn = (
  endpoint: string,
  payload: Record<string, unknown>,
  key: string,
  successText: string
) => Promise<boolean>;

export interface AdminConsoleSharedProps {
  data: AdminDashboardData;
  busyKey: string | null;
  callAdminApi: CallAdminApiFn;
  onNavigate: (tab: AdminTabKey) => void;
}
