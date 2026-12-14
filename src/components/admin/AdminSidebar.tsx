import React, { useState } from 'react';
import {
  Activity,
  Briefcase,
  CalendarPlus,
  ChevronDown,
  FolderGit2,
  Handshake,
  Inbox,
  LayoutDashboard,
  Megaphone,
  Menu,
  MessageSquareCode,
  Settings2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import type { AdminTabKey } from './types';

interface NavItem {
  key: AdminTabKey;
  label: string;
  count?: number;
  badge?: number;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

interface Props {
  activeTab: AdminTabKey;
  onSelect: (tab: AdminTabKey) => void;
  counts: {
    applications: number;
    pendingApplications: number;
    partners: number;
    events: number;
    jobs: number;
    pendingJobs: number;
    projects: number;
    feedbacks: number;
    devlogs: number;
    members: number;
    unlockedMilestones: number;
    totalMilestones: number;
    releases: number;
    queuedReleases: number;
    activeApiKeys: number;
  };
}

export default function AdminSidebar({ activeTab, onSelect, counts }: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const groups: NavGroup[] = [
    {
      title: 'Utama',
      items: [
        {
          key: 'overview',
          label: 'Overview',
          icon: <LayoutDashboard className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'Moderasi & Konten',
      items: [
        {
          key: 'applications',
          label: 'Pengajuan Partner',
          count: counts.applications,
          badge: counts.pendingApplications,
          icon: <Inbox className="h-4 w-4" />,
        },
        {
          key: 'partners',
          label: 'Community Partners',
          count: counts.partners,
          icon: <Handshake className="h-4 w-4" />,
        },
        {
          key: 'jobs',
          label: 'Jobs Board',
          count: counts.jobs,
          badge: counts.pendingJobs,
          icon: <Briefcase className="h-4 w-4" />,
        },
        {
          key: 'projects',
          label: 'Showcase & Feedback',
          count: counts.projects,
          badge: counts.feedbacks > 0 ? undefined : undefined,
          icon: <FolderGit2 className="h-4 w-4" />,
        },
        {
          key: 'devlogs',
          label: 'Devlog Feed',
          count: counts.devlogs,
          icon: <MessageSquareCode className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'Komunitas & Acara',
      items: [
        {
          key: 'events',
          label: 'Events & RSVP',
          count: counts.events,
          icon: <CalendarPlus className="h-4 w-4" />,
        },
        {
          key: 'members',
          label: 'Members & Badges',
          count: counts.members,
          icon: <Users className="h-4 w-4" />,
        },
        {
          key: 'milestones',
          label: 'Milestones Log',
          count: counts.unlockedMilestones,
          icon: <Trophy className="h-4 w-4" />,
        },
      ],
    },
    {
      title: 'Operasional & Otomasi',
      items: [
        {
          key: 'releases',
          label: 'Changelog & Rilis',
          count: counts.releases,
          badge: counts.queuedReleases,
          icon: <Megaphone className="h-4 w-4" />,
        },
        {
          key: 'automation',
          label: 'Automation & API',
          count: counts.activeApiKeys,
          icon: <Settings2 className="h-4 w-4" />,
        },
      ],
    },
  ];

  const activeItem = groups.flatMap((g) => g.items).find((i) => i.key === activeTab);

  const handleChoose = (key: AdminTabKey) => {
    onSelect(key);
    setMobileOpen(false);
  };

  const renderGroups = () => (
    <div className="space-y-5">
      {groups.map((group) => (
        <div key={group.title}>
          <p className="mb-1.5 px-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-400 dark:text-zinc-500">
            {group.title}
          </p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleChoose(item.key)}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-zinc-950 text-zinc-50 shadow-sm dark:bg-emerald-400 dark:text-zinc-950'
                      : 'text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-white/5'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <span className={active ? 'opacity-100' : 'text-zinc-400 dark:text-zinc-500'}>
                      {item.icon}
                    </span>
                    <span className="truncate">{item.label}</span>
                  </span>

                  <span className="flex shrink-0 items-center gap-1.5 font-mono text-[10px]">
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 font-bold ${
                          active
                            ? 'bg-amber-400 text-zinc-950 dark:bg-zinc-950 dark:text-amber-300'
                            : 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {typeof item.count === 'number' && (
                      <span className={active ? 'opacity-75' : 'text-zinc-400 dark:text-zinc-500'}>
                        {item.count}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <aside className="lg:w-64 lg:shrink-0">
      {/* Mobile Sidebar Switcher */}
      <div className="lg:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          className="flex w-full items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/95 px-4 py-3 text-left shadow-sm dark:border-white/10 dark:bg-zinc-950/90"
        >
          <span className="flex items-center gap-2.5">
            {mobileOpen ? <X className="h-4 w-4 text-emerald-600 dark:text-emerald-400" /> : <Menu className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />}
            <span>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                Menu Admin
              </span>
              <span className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                {activeItem?.label ?? 'Overview'}
              </span>
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${mobileOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {mobileOpen && (
          <nav
            aria-label="Navigasi Admin Mobile"
            className="mt-2 rounded-2xl border border-zinc-200 bg-white/95 p-3 shadow-lg dark:border-white/10 dark:bg-zinc-950/95"
          >
            {renderGroups()}
          </nav>
        )}
      </div>

      {/* Desktop Sticky Sidebar */}
      <nav
        aria-label="Navigasi Sidebar Admin"
        className="hidden rounded-2xl border border-zinc-200 bg-white/90 p-4 shadow-sm dark:border-white/10 dark:bg-zinc-950/85 dark:shadow-none lg:sticky lg:top-24 lg:block"
      >
        <div className="mb-4 flex items-center justify-between border-b border-zinc-200/80 pb-3 dark:border-white/10">
          <span className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
            <Activity className="h-3.5 w-3.5" />
            Admin Navigation
          </span>
          <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
            LIVE D1
          </span>
        </div>

        {renderGroups()}
      </nav>
    </aside>
  );
}
