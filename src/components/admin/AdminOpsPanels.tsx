import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  KeyRound,
  MapPin,
  Megaphone,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { AdminDashboardData, DevlogMood } from '../../lib/db';
import { buildAutoMilestoneSnapshot, formatMilestoneDate } from '../../lib/milestones';
import type { CallAdminApiFn, IntegrationHealth } from './types';

interface DevlogsPanelProps {
  data: AdminDashboardData;
  busyKey: string | null;
  callAdminApi: CallAdminApiFn;
}

export function AdminDevlogsPanel({ data, busyKey, callAdminApi }: DevlogsPanelProps) {
  const [moodFilter, setMoodFilter] = useState<'all' | DevlogMood>('all');
  const [search, setSearch] = useState('');

  const items = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data.devlogs ?? []).filter((d) => {
      if (moodFilter !== 'all' && d.mood !== moodFilter) return false;
      if (!q) return true;
      return (
        d.content.toLowerCase().includes(q) ||
        d.username.toLowerCase().includes(q) ||
        (d.location ?? '').toLowerCase().includes(q)
      );
    });
  }, [data.devlogs, moodFilter, search]);

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {(['all', 'shipping', 'wfc', 'til', 'stuck'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMoodFilter(m)}
              className={`rounded-full border px-3 py-1 font-mono text-[11px] font-semibold uppercase ${
                moodFilter === m
                  ? 'border-zinc-950 bg-zinc-950 text-zinc-50 dark:border-emerald-400 dark:bg-emerald-400 dark:text-zinc-950'
                  : 'border-zinc-200 text-zinc-600 dark:border-white/10 dark:text-zinc-400'
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari isi devlog / @user..."
            className="w-full rounded-full border border-zinc-200 bg-white py-1.5 pl-8 pr-3 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-950"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
          Belum ada devlog sesuai filter.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 font-bold uppercase text-emerald-700 dark:text-emerald-300">
                    {item.mood}
                  </span>
                  <a
                    href={`/u/${item.username}`}
                    className="font-bold text-zinc-900 hover:text-emerald-600 dark:text-zinc-100 dark:hover:text-emerald-400"
                  >
                    @{item.username}
                  </a>
                  {item.location && (
                    <span className="inline-flex items-center gap-1 text-zinc-500">
                      <MapPin className="h-3 w-3 text-emerald-500" />
                      {item.location}
                    </span>
                  )}
                  <span className="text-zinc-400">{item.created_at}</span>
                </div>
                <p className="whitespace-pre-line text-xs leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {item.content}
                </p>
                {item.project_name && (
                  <p className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                    Project: {item.project_name}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() =>
                  callAdminApi(
                    '/api/admin/devlogs',
                    { action: 'delete', id: item.id },
                    `devlog-del-${item.id}`,
                    `Devlog dari @${item.username} dihapus.`
                  )
                }
                className="inline-flex shrink-0 items-center gap-1 self-start rounded-full border border-red-500/30 px-3 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
              >
                <Trash2 className="h-3 w-3" /> Hapus
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

interface MilestonesPanelProps {
  data: AdminDashboardData;
  busyKey: string | null;
  callAdminApi: CallAdminApiFn;
}

export function AdminMilestonesPanel({ data, busyKey, callAdminApi }: MilestonesPanelProps) {
  const snapshot = useMemo(() => {
    const activeProjectCount = data.projects.filter((p) => p.is_active === 1).length;
    const realEventCount = data.events.filter((e) => Number(e.is_demo ?? 0) === 0).length;
    return buildAutoMilestoneSnapshot(
      {
        members: data.members.length,
        projects: activeProjectCount,
        events: realEventCount,
      },
      data.achievedMilestones ?? []
    );
  }, [data.members.length, data.projects, data.events, data.achievedMilestones]);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
        <div>
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
            CHECKPOINT TELEMETRY
          </p>
          <h2 className="mt-1 text-lg font-black text-zinc-950 dark:text-zinc-50">
            {snapshot.unlockedCount} / {snapshot.evaluations.length} Milestone Tercapai
          </h2>
          <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
            Milestone otomatis mencatat pencapaian member, showcase aktif, dan meetup non-demo serta mengirim notifikasi Discord.
          </p>
        </div>

        <button
          type="button"
          disabled={busyKey !== null}
          onClick={() =>
            callAdminApi(
              '/api/admin/milestones',
              {},
              'sync-milestones',
              'Sinkronisasi milestone selesai.'
            )
          }
          className="inline-flex items-center gap-2 rounded-full bg-zinc-950 px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${busyKey === 'sync-milestones' ? 'animate-spin' : ''}`} />
          {busyKey === 'sync-milestones' ? 'Menyinkronkan...' : 'Sync Milestones'}
        </button>
      </div>

      {/* 3 Tracks */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {snapshot.tracks.map((track) => (
          <div
            key={track.category}
            className="rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80"
          >
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-zinc-500">
              <span>{track.categoryLabel}</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {track.nextTarget ? `${track.progressPercent}%` : 'MAX'}
              </span>
            </div>
            <p className="mt-1.5 font-mono text-lg font-black text-zinc-950 dark:text-zinc-50">
              {track.currentValue}
              {track.nextTarget ? ` / ${track.nextTarget.threshold}` : ''}{' '}
              <span className="text-xs font-normal text-zinc-500">{track.unitLabel}</span>
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-emerald-500 dark:bg-emerald-400"
                style={{ width: `${Math.max(4, track.progressPercent)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* 16 Checkpoint Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:auto-rows-fr lg:grid-cols-3">
        {snapshot.evaluations.map((ev) => (
          <div
            key={ev.spec.key}
            className={`flex h-full flex-col justify-between rounded-2xl border p-4 ${
              ev.unlocked
                ? 'border-emerald-500/45 bg-emerald-500/[0.06] dark:border-emerald-400/40'
                : 'border-zinc-200 bg-white/80 dark:border-white/10 dark:bg-zinc-950/60'
            }`}
          >
            <div>
              <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider">
                <span className="font-bold text-zinc-500">
                  {ev.spec.threshold} {ev.spec.unitLabel}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 font-bold ${
                    ev.unlocked
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-zinc-200/80 text-zinc-600 dark:bg-white/10 dark:text-zinc-400'
                  }`}
                >
                  {ev.unlocked ? 'UNLOCKED' : `${ev.currentValue}/${ev.spec.threshold}`}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-zinc-950 dark:text-zinc-50">{ev.spec.title}</h3>
              <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{ev.spec.description}</p>
            </div>
            <p className="mt-3 border-t border-zinc-200/70 pt-2.5 font-mono text-[10px] text-zinc-500 dark:border-white/10">
              {ev.unlocked
                ? ev.achievedAt
                  ? `Tercapai · ${formatMilestoneDate(ev.achievedAt)}`
                  : 'Tercapai'
                : `Progress ${ev.progressPercent}%`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

interface AutomationPanelProps {
  data: AdminDashboardData;
  integrationHealth: IntegrationHealth;
  busyKey: string | null;
  queuedReleaseCount: number;
  callAdminApi: CallAdminApiFn;
  onSendWeeklyDigest: () => void;
  onSendWebAnnouncement: () => void;
}

export function AdminAutomationPanel({
  data,
  integrationHealth,
  busyKey,
  queuedReleaseCount,
  callAdminApi,
  onSendWeeklyDigest,
  onSendWebAnnouncement,
}: AutomationPanelProps) {
  const apiKeys = data.apiKeys ?? [];
  const healthRows: Array<{ label: string; ok: boolean; desc: string; isDiscordWebhook?: boolean }> = [
    { label: 'DISCORD_WEBHOOK_ANNOUNCEMENTS', ok: integrationHealth.discordAnnouncements, desc: 'Friday Ship Notes & rilis web', isDiscordWebhook: true },
    { label: 'DISCORD_WEBHOOK_WEEKLY_DIGEST', ok: integrationHealth.discordWeeklyDigest, desc: 'Ringkasan mingguan Senin 09:00 WIB', isDiscordWebhook: true },
    { label: 'DISCORD_WEBHOOK_SHOWCASE', ok: integrationHealth.discordShowcase, desc: 'Notifikasi submit showcase & upvote milestone', isDiscordWebhook: true },
    { label: 'DISCORD_WEBHOOK_ADMIN', ok: integrationHealth.discordAdmin, desc: 'Notifikasi partner, jobs board, & moderasi', isDiscordWebhook: true },
    { label: 'DISCORD_WEBHOOK_INTRODUCE', ok: integrationHealth.discordIntroduce, desc: 'Perkenalan member pass baru', isDiscordWebhook: true },
    { label: 'CRON_SECRET', ok: integrationHealth.cronSecret, desc: 'Auth cron GitHub Actions → /api/cron/*' },
    { label: 'GITHUB_CLIENT_ID & SECRET', ok: integrationHealth.githubOAuth, desc: 'OAuth Login & sinkronisasi repo GitHub' },
    { label: 'SESSION_SECRET', ok: integrationHealth.sessionSecret, desc: 'Enkripsi cookie sesi member & admin' },
  ];

  const diagnosticLinks = [
    { label: 'Sitemap XML', href: '/sitemap.xml' },
    { label: 'LLMs Context', href: '/llms.txt' },
    { label: 'Community JSON API', href: '/api/v1/community.json' },
    { label: 'OpenAPI 3.1 Spec', href: '/openapi.json' },
    { label: 'Luma Calendar', href: 'https://luma.com/karawangdev' },
    { label: 'MDN HTTP Observatory', href: 'https://developer.mozilla.org/en-US/observatory/analyze?host=karawangdev.com' },
  ];

  return (
    <section className="space-y-6">
      {/* Discord Trigger Card */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/5 p-5 dark:bg-indigo-500/10">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Integrasi Webhook &amp; Jadwal Otomatis Discord
          </p>
          <p className="mt-1 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
            Weekly Digest otomatis jalan setiap <strong>Senin 09:00 WIB</strong>. Friday Ship Notes (Update Web) otomatis jalan setiap <strong>Jumat 17:00 WIB</strong> dari commit `main` / antrean.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={onSendWebAnnouncement}
            className="inline-flex items-center gap-2 rounded-full border border-emerald-500/45 bg-emerald-500/15 px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-800 hover:bg-emerald-500/25 disabled:opacity-50 dark:text-emerald-300"
          >
            <Megaphone className="h-3.5 w-3.5" />
            {busyKey === 'web-announcement'
              ? 'Mengirim...'
              : `Kirim Update Jumat${queuedReleaseCount > 0 ? ` (${queuedReleaseCount})` : ''}`}
          </button>
          <button
            type="button"
            disabled={busyKey !== null}
            onClick={onSendWeeklyDigest}
            className="inline-flex items-center gap-2 rounded-full bg-[#5865F2] px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-white hover:bg-[#4752C4] disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {busyKey === 'weekly-digest' ? 'Mengirim...' : 'Kirim Weekly Digest'}
          </button>
        </div>
      </div>

      {/* Env Bindings Health */}
      <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
        <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
          Status Konfigurasi Environment &amp; Secrets
        </h2>
        <p className="mt-1 text-xs text-zinc-500">
          Hanya menampilkan status terpasang/kosong (boolean), nilai token tidak pernah dikirim ke browser.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {healthRows.map((row) => (
            <div
              key={row.label}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.02]"
            >
              <div className="min-w-0">
                <p className="truncate font-mono text-[11px] font-bold text-zinc-900 dark:text-zinc-100">
                  {row.label}
                </p>
                <p className="text-[11px] text-zinc-500">{row.desc}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {row.isDiscordWebhook && row.ok && (
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/discord-test',
                        { channel: row.label },
                        `test-${row.label}`,
                        `Test webhook ${row.label} berhasil terkirim ke Discord.`
                      )
                    }
                    className="rounded-full border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-indigo-700 hover:bg-indigo-500/20 disabled:opacity-50 dark:text-indigo-300"
                  >
                    {busyKey === `test-${row.label}` ? '...' : 'Test'}
                  </button>
                )}
                <span
                  className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                    row.ok
                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  }`}
                >
                  {row.ok ? <CheckCircle2 className="h-3 w-3" /> : <ShieldAlert className="h-3 w-3" />}
                  {row.ok ? 'Configured' : 'Missing'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* API Keys Monitor */}
      <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
              <KeyRound className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Monitoring API Keys Member ({apiKeys.filter((k) => k.is_active === 1).length} aktif / {apiKeys.length} total)
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Token Open Karawang &amp; Kara AI milik member. Admin bisa mencabut (revoke) bila terjadi penyalahgunaan.
            </p>
          </div>
        </div>

        {apiKeys.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 p-6 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
            Belum ada member yang menerbitkan API key.
          </p>
        ) : (
          <div className="space-y-2.5">
            {apiKeys.map((k) => (
              <div
                key={k.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50/70 p-3.5 dark:border-white/10 dark:bg-white/[0.02] sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[10.5px]">
                    <span
                      className={`rounded-full px-2 py-0.5 font-bold uppercase ${
                        k.is_active === 1
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {k.is_active === 1 ? 'active' : 'revoked'}
                    </span>
                    <span className="font-bold text-zinc-900 dark:text-zinc-100">{k.name}</span>
                    <span className="text-zinc-500">@{k.github_username}</span>
                    <code className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200">
                      {k.key_prefix}••••{k.key_last4}
                    </code>
                  </div>
                  <p className="font-mono text-[10.5px] text-zinc-500">
                    Scopes: {k.scopes} · Created: {k.created_at}
                    {k.last_used_at ? ` · Last used: ${k.last_used_at}` : ' · Belum pernah dipakai'}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {k.is_active === 1 && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/api-keys',
                          { action: 'revoke', id: k.id },
                          `key-rev-${k.id}`,
                          `API key "${k.name}" milik @${k.github_username} dicabut.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 px-3 py-1 font-mono text-[11px] font-semibold text-amber-700 hover:bg-amber-500/10 disabled:opacity-50 dark:text-amber-300"
                    >
                      <Ban className="h-3 w-3" /> Revoke
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/api-keys',
                        { action: 'delete', id: k.id },
                        `key-del-${k.id}`,
                        `Log API key "${k.name}" dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    title="Hapus log key"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick Public Diagnostics Links */}
      <div className="rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80">
        <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
          Endpoint &amp; Diagnostik Cepat
        </h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {diagnosticLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-zinc-50 px-3.5 py-1.5 font-mono text-xs font-semibold text-zinc-700 hover:border-emerald-500/60 hover:text-emerald-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-zinc-300 dark:hover:text-emerald-400"
            >
              <span>{link.label}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
