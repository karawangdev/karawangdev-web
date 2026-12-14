import React, { useMemo, useState } from 'react';
import {
  ExternalLink,
  MessageSquareWarning,
  Search,
  Shield,
  ShieldCheck,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { AdminDashboardData } from '../../lib/db';
import {
  COMMUNITY_ROLE_BADGES,
  getMemberAvailability,
  MEMBER_AVAILABILITIES,
  parseCommunityBadges,
} from '../../lib/member';
import { getShowcaseTopicMeta, SHOWCASE_TOPICS } from '../../lib/showcase';
import type { CallAdminApiFn } from './types';

interface ShowcasePanelProps {
  data: AdminDashboardData;
  busyKey: string | null;
  callAdminApi: CallAdminApiFn;
}

export function AdminShowcasePanel({ data, busyKey, callAdminApi }: ShowcasePanelProps) {
  const [subTab, setSubTab] = useState<'projects' | 'pages' | 'feedbacks'>('projects');
  const [projectFilter, setProjectFilter] = useState<'all' | 'official' | 'member' | 'hidden'>('all');
  const [search, setSearch] = useState('');

  const pageByProjectId = useMemo(() => {
    const map = new Map<number, { slug: string; preset: string; is_published: number }>();
    for (const pp of data.projectPages ?? []) {
      map.set(pp.project_id, { slug: pp.slug, preset: pp.preset, is_published: pp.is_published });
    }
    return map;
  }, [data.projectPages]);

  const filteredProjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.projects.filter((p) => {
      if (projectFilter === 'official' && p.category !== 'official') return false;
      if (projectFilter === 'member' && p.category !== 'member') return false;
      if (projectFilter === 'hidden' && p.is_active === 1) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        (p.author_username ?? '').toLowerCase().includes(q) ||
        p.repo_url.toLowerCase().includes(q)
      );
    });
  }, [data.projects, projectFilter, search]);

  const feedbacks = data.feedbacks ?? [];
  const projectPages = data.projectPages ?? [];

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('projects')}
            className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold ${
              subTab === 'projects'
                ? 'border-zinc-950 bg-zinc-950 text-zinc-50 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
            }`}
          >
            Showcase ({data.projects.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('pages')}
            className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold ${
              subTab === 'pages'
                ? 'border-zinc-950 bg-zinc-950 text-zinc-50 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
            }`}
          >
            Landing Pages /p/ ({projectPages.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('feedbacks')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold ${
              subTab === 'feedbacks'
                ? 'border-zinc-950 bg-zinc-950 text-zinc-50 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-300'
            }`}
          >
            <MessageSquareWarning className="h-3.5 w-3.5" />
            Builder Feedback ({feedbacks.length})
          </button>
        </div>

        {subTab === 'projects' && (
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari project / @author..."
              className="w-full rounded-full border border-zinc-200 bg-white py-1.5 pl-8 pr-3 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-950"
            />
          </div>
        )}
      </div>

      {subTab === 'projects' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {(['all', 'official', 'member', 'hidden'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setProjectFilter(f)}
                className={`rounded-full border px-3 py-1 font-mono text-[11px] uppercase ${
                  projectFilter === f
                    ? 'border-emerald-500 bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300'
                    : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredProjects.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
                Tidak ada project sesuai filter.
              </div>
            ) : (
              filteredProjects.map((proj) => {
                const page = pageByProjectId.get(proj.id);
                return (
                  <div
                    key={proj.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                            proj.is_active === 1
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-zinc-200 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400'
                          }`}
                        >
                          {proj.is_active === 1 ? 'visible' : 'hidden'}
                        </span>
                        <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                          {proj.category}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${getShowcaseTopicMeta(proj.topic).badgeClass}`}
                        >
                          {getShowcaseTopicMeta(proj.topic).label}
                        </span>
                        {page && (
                          <a
                            href={`/p/${encodeURIComponent(page.slug)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-700 hover:bg-cyan-500/20 dark:text-cyan-300"
                          >
                            <Sparkles className="h-2.5 w-2.5" /> /p/{page.slug}
                          </a>
                        )}
                        {proj.author_username && (
                          <span className="font-mono text-[11px] text-zinc-500">@{proj.author_username}</span>
                        )}
                      </div>
                      <h3 className="truncate text-sm font-bold text-zinc-950 dark:text-zinc-50">{proj.name}</h3>
                      <a
                        href={proj.repo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        {proj.repo_url} <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <select
                        aria-label={`Ubah kategori ${proj.name}`}
                        disabled={busyKey !== null}
                        value={proj.topic || 'other'}
                        onChange={(e) => {
                          const nextTopic = e.target.value;
                          const label = getShowcaseTopicMeta(nextTopic).label;
                          void callAdminApi(
                            '/api/admin/projects',
                            { action: 'update', id: proj.id, topic: nextTopic },
                            `proj-topic-${proj.id}`,
                            `Kategori topik ${proj.name} diubah ke ${label}.`
                          );
                        }}
                        className="rounded-full border border-zinc-300 bg-white px-3 py-1 font-mono text-[11px] text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:bg-zinc-900 dark:text-zinc-200"
                      >
                        {SHOWCASE_TOPICS.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            '/api/admin/projects',
                            { action: 'update', id: proj.id, is_active: proj.is_active === 1 ? 0 : 1 },
                            `proj-vis-${proj.id}`,
                            `Project ${proj.name} ${proj.is_active === 1 ? 'disembunyikan' : 'ditampilkan'}.`
                          )
                        }
                        className="rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] hover:bg-zinc-100 dark:border-white/15 dark:hover:bg-white/10"
                      >
                        {proj.is_active === 1 ? 'Sembunyikan' : 'Tampilkan'}
                      </button>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            '/api/admin/projects',
                            {
                              action: 'update',
                              id: proj.id,
                              category: proj.category === 'official' ? 'member' : 'official',
                            },
                            `proj-cat-${proj.id}`,
                            `Kategori ${proj.name} dipindahkan ke ${proj.category === 'official' ? 'member' : 'official'}.`
                          )
                        }
                        className="rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] hover:bg-zinc-100 dark:border-white/15 dark:hover:bg-white/10"
                      >
                        Jadikan {proj.category === 'official' ? 'Member' : 'Official'}
                      </button>
                      <button
                        type="button"
                        disabled={busyKey !== null}
                        onClick={() =>
                          callAdminApi(
                            '/api/admin/projects',
                            { action: 'delete', id: proj.id },
                            `proj-del-${proj.id}`,
                            `Project ${proj.name} dihapus permanen.`
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                        title="Hapus project"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {subTab === 'pages' && (
        <div className="space-y-3">
          {projectPages.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
              Belum ada custom landing page `/p/[slug]` dibuat member.
            </div>
          ) : (
            projectPages.map((pp) => (
              <div
                key={pp.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                        pp.is_published === 1
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {pp.is_published === 1 ? 'published' : 'draft'}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 uppercase text-zinc-500 dark:border-white/10">
                      preset: {pp.preset}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 uppercase text-zinc-500 dark:border-white/10">
                      accent: {pp.accent}
                    </span>
                    {pp.author_username && <span className="text-zinc-500">@{pp.author_username}</span>}
                  </div>
                  <p className="text-sm font-bold text-zinc-950 dark:text-zinc-50">{pp.project_name}</p>
                  <p className="font-mono text-[11px] text-zinc-500">
                    Slug: /p/{pp.slug} · Updated: {pp.updated_at}
                  </p>
                </div>

                {pp.is_published === 1 && (
                  <a
                    href={`/p/${encodeURIComponent(pp.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-1.5 font-mono text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    Buka Halaman <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'feedbacks' && (
        <div className="space-y-3">
          {feedbacks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
              Belum ada builder feedback di showcase.
            </div>
          ) : (
            feedbacks.map((fb) => (
              <div
                key={fb.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-start"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold uppercase text-emerald-700 dark:text-emerald-300">
                      {fb.tag}
                    </span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">{fb.project_name}</span>
                    <span className="text-zinc-500">oleh @{fb.username}</span>
                    <span className="text-zinc-400">{fb.created_at}</span>
                  </div>
                  <p className="text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">{fb.message}</p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {fb.landing_slug && (
                    <a
                      href={`/p/${encodeURIComponent(fb.landing_slug)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-full border border-zinc-200 px-3 py-1 font-mono text-[11px] text-zinc-700 hover:border-emerald-500/50 dark:border-white/15 dark:text-zinc-300"
                    >
                      Lihat /p/
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/feedback',
                        { action: 'delete', id: fb.id },
                        `fb-del-${fb.id}`,
                        `Feedback dari @${fb.username} dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    title="Hapus feedback"
                  >
                    <Trash2 className="h-3 w-3" /> Hapus
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}

interface MembersPanelProps {
  data: AdminDashboardData;
  currentUserId: number;
  currentUsername: string;
  busyKey: string | null;
  callAdminApi: CallAdminApiFn;
}

export function AdminMembersPanel({
  data,
  currentUserId,
  currentUsername,
  busyKey,
  callAdminApi,
}: MembersPanelProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'admin' | 'badged' | 'available'>('all');

  const filteredMembers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.members.filter((m) => {
      const badges = parseCommunityBadges(m.community_badges);
      const avail = getMemberAvailability(m.availability);
      if (filter === 'admin' && m.is_admin !== 1) return false;
      if (filter === 'badged' && badges.length === 0) return false;
      if (filter === 'available' && !avail) return false;
      if (!q) return true;
      return (
        m.username.toLowerCase().includes(q) ||
        (m.name ?? '').toLowerCase().includes(q) ||
        (m.zone ?? '').toLowerCase().includes(q) ||
        (m.role ?? '').toLowerCase().includes(q)
      );
    });
  }, [data.members, filter, search]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', `Semua (${data.members.length})`],
              ['admin', `Admin (${data.members.filter((m) => m.is_admin === 1).length})`],
              ['badged', `Role Badges (${data.members.filter((m) => parseCommunityBadges(m.community_badges).length > 0).length})`],
              ['available', `Open Availability (${data.members.filter((m) => Boolean(getMemberAvailability(m.availability))).length})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold ${
                filter === key
                  ? 'border-zinc-950 bg-zinc-950 text-zinc-50 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                  : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama, @user, kecamatan..."
            className="w-full rounded-full border border-zinc-200 bg-white py-1.5 pl-8 pr-3 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-950"
          />
        </div>
      </div>

      <div className="space-y-3">
        {filteredMembers.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
            Tidak ada member sesuai pencarian/filter.
          </div>
        ) : (
          filteredMembers.map((m) => {
            const isSelf = m.id === currentUserId;
            const serial = `KRW-DEV-#${String(m.id).padStart(3, '0')}`;
            const activeBadges = parseCommunityBadges(m.community_badges);
            const availabilityMeta = MEMBER_AVAILABILITIES.find((a) => a.key === m.availability) ?? null;

            return (
              <div
                key={m.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 xl:flex-row xl:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={m.avatar_url || `https://github.com/${m.username}.png`}
                    alt={m.username}
                    className="h-10 w-10 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-white/10"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/u/${m.username}`}
                        className="text-sm font-bold text-zinc-950 hover:text-emerald-600 dark:text-zinc-50 dark:hover:text-emerald-400"
                      >
                        {m.name || m.username}
                      </a>
                      <span className="font-mono text-[11px] text-zinc-500">@{m.username}</span>
                      <span className="font-mono text-[10px] text-amber-600 dark:text-amber-300">{serial}</span>
                      {m.is_admin === 1 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-emerald-700 dark:text-emerald-300">
                          <ShieldCheck className="h-3 w-3" /> Admin
                        </span>
                      )}
                      {availabilityMeta && (
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${availabilityMeta.pillClass}`}
                        >
                          {availabilityMeta.label}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-zinc-500">
                      {m.role || 'Developer'} · {m.zone || 'Karawang'} · {m.project_count} repo ·{' '}
                      {m.referral_count ?? 0} invite
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-zinc-400">
                        Role Badges:
                      </span>
                      {COMMUNITY_ROLE_BADGES.map((badge) => {
                        const granted = activeBadges.includes(badge.id);
                        return (
                          <button
                            key={badge.id}
                            type="button"
                            disabled={busyKey !== null}
                            title={badge.description}
                            onClick={() => {
                              const next = granted
                                ? activeBadges.filter((id) => id !== badge.id)
                                : [...activeBadges, badge.id];
                              void callAdminApi(
                                '/api/admin/members',
                                {
                                  action: 'set_badges',
                                  id: m.id,
                                  community_badges: next,
                                },
                                `member-badge-${m.id}-${badge.id}`,
                                granted
                                  ? `Badge ${badge.label} dicabut dari @${m.username}.`
                                  : `Badge ${badge.label} diberikan ke @${m.username}.`
                              );
                            }}
                            className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-bold transition-colors disabled:opacity-50 ${
                              granted
                                ? badge.tone === 'gold'
                                  ? 'border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300'
                                  : badge.tone === 'violet'
                                    ? 'border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-300'
                                    : badge.tone === 'sky'
                                      ? 'border-sky-500/50 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                      : 'border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'border-zinc-200 text-zinc-500 hover:border-emerald-500/50 hover:text-zinc-800 dark:border-white/10 dark:text-zinc-400 dark:hover:text-zinc-200'
                            }`}
                          >
                            {granted ? `✓ ${badge.label}` : `+ ${badge.label}`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null || isSelf}
                    title={isSelf ? `Login aktif sebagai @${currentUsername}` : 'Ubah status admin member'}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/members',
                        { action: 'toggle_admin', id: m.id, is_admin: m.is_admin !== 1 },
                        `member-admin-${m.id}`,
                        m.is_admin === 1
                          ? `Akses admin @${m.username} dicabut.`
                          : `@${m.username} sekarang memiliki akses admin.`
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold transition-colors disabled:opacity-45 ${
                      m.is_admin === 1
                        ? 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300'
                        : 'border-zinc-300 text-zinc-700 hover:border-emerald-500/60 hover:text-emerald-700 dark:border-white/15 dark:text-zinc-300'
                    }`}
                  >
                    <Shield className="h-3.5 w-3.5" />
                    {isSelf
                      ? 'Akun Kamu'
                      : m.is_admin === 1
                        ? 'Cabut Admin'
                        : 'Jadikan Admin'}
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
