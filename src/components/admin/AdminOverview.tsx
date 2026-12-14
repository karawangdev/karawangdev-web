import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Briefcase,
  CalendarPlus,
  FolderGit2,
  Heart,
  Inbox,
  KeyRound,
  Megaphone,
  MessageSquareCode,
  Users,
} from 'lucide-react';
import { getMemberAvailability, MEMBER_AVAILABILITIES } from '../../lib/member';
import type { AdminDashboardData } from '../../lib/db';
import type { AdminTabKey } from './types';

interface Props {
  data: AdminDashboardData;
  onNavigate: (tab: AdminTabKey) => void;
}

export default function AdminOverview({ data, onNavigate }: Props) {
  const pendingApps = data.applications.filter((a) => a.status === 'pending').length;
  const pendingJobs = (data.jobs ?? []).filter((j) => j.status === 'pending').length;
  const queuedReleases = (data.releases ?? []).filter((r) => r.status === 'queued').length;
  const activePartners = data.partners.filter((p) => p.is_active === 1).length;
  const activeProjects = data.projects.filter((p) => p.is_active === 1).length;
  const activeApiKeys = (data.apiKeys ?? []).filter((k) => k.is_active === 1).length;
  const realEvents = data.events.filter((e) => Number(e.is_demo ?? 0) === 0).length;

  const zoneBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of data.members) {
      const zone = (m.zone || 'Lainnya / Belum Set').trim() || 'Lainnya / Belum Set';
      counts.set(zone, (counts.get(zone) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [data.members]);

  const maxZoneCount = Math.max(1, ...zoneBreakdown.map(([, c]) => c));

  const availabilityStats = useMemo(() => {
    return MEMBER_AVAILABILITIES.map((meta) => ({
      key: meta.key,
      label: meta.label,
      count: data.members.filter((m) => getMemberAvailability(m.availability)?.key === meta.key).length,
    }));
  }, [data.members]);

  const recentMembers = useMemo(
    () => [...data.members].sort((a, b) => b.id - a.id).slice(0, 5),
    [data.members]
  );

  const recentDevlogs = useMemo(() => (data.devlogs ?? []).slice(0, 5), [data.devlogs]);
  const recentFeedbacks = useMemo(() => (data.feedbacks ?? []).slice(0, 5), [data.feedbacks]);

  const actionQueue: Array<{
    tab: AdminTabKey;
    label: string;
    value: number;
    desc: string;
    highlight: boolean;
    icon: React.ReactNode;
  }> = [
    {
      tab: 'applications',
      label: 'Pengajuan Partner',
      value: pendingApps,
      desc: pendingApps > 0 ? 'Menunggu review admin' : 'Semua pengajuan terproses',
      highlight: pendingApps > 0,
      icon: <Inbox className="h-4 w-4" />,
    },
    {
      tab: 'jobs',
      label: 'Moderasi Jobs Board',
      value: pendingJobs,
      desc: pendingJobs > 0 ? 'Lowongan baru butuh approval' : 'Antrean loker bersih',
      highlight: pendingJobs > 0,
      icon: <Briefcase className="h-4 w-4" />,
    },
    {
      tab: 'releases',
      label: 'Antrean Friday Notes',
      value: queuedReleases,
      desc: queuedReleases > 0 ? 'Siap rilis Jumat 17:00 WIB' : 'Belum ada rilis queued',
      highlight: queuedReleases > 0,
      icon: <Megaphone className="h-4 w-4" />,
    },
    {
      tab: 'automation',
      label: 'API Keys Aktif',
      value: activeApiKeys,
      desc: `${(data.apiKeys ?? []).length} total token diterbitkan`,
      highlight: false,
      icon: <KeyRound className="h-4 w-4" />,
    },
  ];

  const kpiCards = [
    { label: 'Members', value: data.members.length, sub: `${data.members.filter((m) => m.is_admin === 1).length} admin`, icon: <Users className="h-3.5 w-3.5" />, tab: 'members' as AdminTabKey },
    { label: 'Showcase Aktif', value: activeProjects, sub: `${(data.projectPages ?? []).length} landing /p/`, icon: <FolderGit2 className="h-3.5 w-3.5" />, tab: 'projects' as AdminTabKey },
    { label: 'Total Upvotes', value: data.stats?.upvoteCount ?? 0, sub: `${data.stats?.feedbackCount ?? 0} feedback`, icon: <Heart className="h-3.5 w-3.5" />, tab: 'projects' as AdminTabKey },
    { label: 'Events & Meetup', value: data.events.length, sub: `${realEvents} resmi · ${data.stats?.rsvpCount ?? 0} RSVP`, icon: <CalendarPlus className="h-3.5 w-3.5" />, tab: 'events' as AdminTabKey },
    { label: 'Devlog Feed', value: data.stats?.devlogCount ?? (data.devlogs ?? []).length, sub: `${activePartners} partner aktif`, icon: <MessageSquareCode className="h-3.5 w-3.5" />, tab: 'devlogs' as AdminTabKey },
  ];

  return (
    <div className="space-y-6">
      {/* 1. Action Queue */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
            Antrean &amp; Prioritas Admin
          </h2>
          <span className="font-mono text-[11px] text-zinc-500">Klik kartu untuk langsung kelola</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {actionQueue.map((item) => (
            <button
              key={item.tab}
              type="button"
              onClick={() => onNavigate(item.tab)}
              className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 ${
                item.highlight
                  ? 'border-amber-500/50 bg-amber-500/[0.07] hover:border-amber-500 dark:border-amber-400/45 dark:bg-amber-400/[0.08]'
                  : 'border-zinc-200 bg-white/90 hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/80'
              }`}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={
                    item.highlight
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }
                >
                  {item.icon}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-zinc-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-500" />
              </div>
              <div className="mt-3">
                <p className="font-mono text-2xl font-black text-zinc-950 dark:text-zinc-50">
                  {item.value}
                </p>
                <p className="mt-0.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">{item.label}</p>
                <p className="mt-0.5 font-mono text-[10.5px] text-zinc-500 dark:text-zinc-400">{item.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Ecosystem KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {kpiCards.map((kpi) => (
          <button
            key={kpi.label}
            type="button"
            onClick={() => onNavigate(kpi.tab)}
            className="rounded-2xl border border-zinc-200 bg-white/85 p-4 text-left transition-colors hover:border-emerald-500/50 dark:border-white/10 dark:bg-zinc-950/75"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <span>{kpi.label}</span>
              <span className="text-emerald-600 dark:text-emerald-400">{kpi.icon}</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-black text-zinc-950 dark:text-zinc-50">
              {kpi.value}
            </p>
            <p className="mt-0.5 font-mono text-[10.5px] text-zinc-500 dark:text-zinc-400">{kpi.sub}</p>
          </button>
        ))}
      </div>

      {/* 3. Zone & Availability Analytics */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              Sebaran Wilayah Member
            </h3>
            <span className="font-mono text-[10px] text-zinc-500">Top {zoneBreakdown.length} zona</span>
          </div>
          {zoneBreakdown.length === 0 ? (
            <p className="font-mono text-xs text-zinc-500">Belum ada data wilayah member.</p>
          ) : (
            <div className="space-y-3">
              {zoneBreakdown.map(([zone, count]) => {
                const pct = Math.round((count / maxZoneCount) * 100);
                return (
                  <div key={zone}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-zinc-800 dark:text-zinc-200">{zone}</span>
                      <span className="font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                        {count}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400"
                        style={{ width: `${Math.max(6, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              Ketersediaan &amp; Talenta Builder
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="font-mono text-[10px] font-bold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Kelola Members →
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {availabilityStats.map((item) => (
              <div
                key={item.key}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/80 p-3.5 dark:border-white/10 dark:bg-white/[0.03]"
              >
                <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500">{item.label}</p>
                <p className="mt-1 font-mono text-xl font-black text-zinc-950 dark:text-zinc-50">
                  {item.count}
                  <span className="ml-1 text-[11px] font-normal text-zinc-500">member</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Recent Activity Snapshot */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Latest Members */}
        <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              Member Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('members')}
              className="font-mono text-[10px] text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Lihat semua
            </button>
          </div>
          <div className="space-y-2.5">
            {recentMembers.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex min-w-0 items-center gap-2.5">
                  <img
                    src={m.avatar_url || `https://github.com/${m.username}.png`}
                    alt={m.username}
                    className="h-7 w-7 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-white/10"
                  />
                  <div className="min-w-0">
                    <a
                      href={`/u/${m.username}`}
                      className="block truncate font-semibold text-zinc-950 hover:text-emerald-600 dark:text-zinc-100 dark:hover:text-emerald-400"
                    >
                      {m.name || m.username}
                    </a>
                    <span className="font-mono text-[10px] text-zinc-500">
                      @{m.username} · {m.zone || 'Karawang'}
                    </span>
                  </div>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-amber-600 dark:text-amber-300">
                  #{String(m.id).padStart(3, '0')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Latest Devlogs */}
        <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              Devlog Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('devlogs')}
              className="font-mono text-[10px] text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Moderasi
            </button>
          </div>
          {recentDevlogs.length === 0 ? (
            <p className="font-mono text-xs text-zinc-500">Belum ada kiriman devlog.</p>
          ) : (
            <div className="space-y-2.5">
              {recentDevlogs.map((d) => (
                <div key={d.id} className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5 dark:border-white/10 dark:bg-white/[0.02]">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">@{d.username}</span>
                    <span className="uppercase text-zinc-400">{d.mood}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-700 dark:text-zinc-300">{d.content}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Feedbacks */}
        <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              Feedback Showcase Terbaru
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="font-mono text-[10px] text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Kelola
            </button>
          </div>
          {recentFeedbacks.length === 0 ? (
            <p className="font-mono text-xs text-zinc-500">Belum ada feedback showcase masuk.</p>
          ) : (
            <div className="space-y-2.5">
              {recentFeedbacks.map((fb) => (
                <div key={fb.id} className="rounded-xl border border-zinc-200/70 bg-zinc-50/70 p-2.5 dark:border-white/10 dark:bg-white/[0.02]">
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="truncate font-bold text-zinc-900 dark:text-zinc-100">
                      {fb.project_name}
                    </span>
                    <span className="uppercase text-emerald-600 dark:text-emerald-400">{fb.tag}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-700 dark:text-zinc-300">
                    @{fb.username}: {fb.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
