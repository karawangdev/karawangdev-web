import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Check,
  CheckCircle2,
  Download,
  ExternalLink,
  MapPin,
  Megaphone,
  Pencil,
  Plus,
  Send,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminDashboardData,
  AdminEventRsvpRow,
  CommunityPartner,
  EventItem,
  WebReleaseCategory,
  WebReleaseItem,
  WebReleaseStatus,
} from '../lib/db';
import { AUTO_MILESTONE_SPECS, buildAutoMilestoneSnapshot } from '../lib/milestones';
import EventVenueMap from './EventVenueMap';
import AdminSidebar from './admin/AdminSidebar';
import AdminOverview from './admin/AdminOverview';
import { AdminMembersPanel, AdminShowcasePanel } from './admin/AdminCommunityPanels';
import {
  AdminAutomationPanel,
  AdminDevlogsPanel,
  AdminMilestonesPanel,
} from './admin/AdminOpsPanels';
import type { AdminTabKey, IntegrationHealth } from './admin/types';

interface Props {
  initialData: AdminDashboardData;
  integrationHealth: IntegrationHealth;
  currentUserId: number;
  currentUsername: string;
}

const PARTNER_CATEGORIES = ['community', 'campus', 'coworking', 'company', 'media'] as const;

const VENUE_PRESETS = [
  {
    label: 'Galuh Mas',
    location: 'Galuh Mas, Telukjambe Timur',
    address: 'Kawasan Komersial Galuh Mas, Telukjambe Timur, Karawang 41361',
    lat: -6.3228,
    lng: 107.2896,
    format: 'offline' as const,
  },
  {
    label: 'Unsika',
    location: 'Unsika Tech Hub, Karawang',
    address: 'Jl. HS. Ronggo Waluyo, Telukjambe Timur, Karawang 41361',
    lat: -6.3235,
    lng: 107.3065,
    format: 'offline' as const,
  },
  {
    label: 'Karawang Barat',
    location: 'Resinda / Karawang Barat',
    address: 'Jl. Resinda Raya, Purwadana, Telukjambe Timur, Karawang 41361',
    lat: -6.3062,
    lng: 107.2775,
    format: 'offline' as const,
  },
  {
    label: 'KIIC',
    location: 'Kawasan Industri KIIC',
    address: 'Jl. Permata Raya, KIIC, Telukjambe Barat, Karawang 41361',
    lat: -6.3641,
    lng: 107.2712,
    format: 'offline' as const,
  },
  {
    label: 'Discord Online',
    location: 'Online (Discord KarawangDev)',
    address: 'Discord Server KarawangDev (Voice & Stage Channel)',
    lat: null,
    lng: null,
    format: 'online' as const,
  },
];

export default function AdminConsole({
  initialData,
  integrationHealth,
  currentUserId,
  currentUsername,
}: Props) {
  const [data, setData] = useState<AdminDashboardData>(initialData);
  const [tab, setTab] = useState<AdminTabKey>('overview');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Partner form state
  const [editingPartnerId, setEditingPartnerId] = useState<number | null>(null);
  const [partnerName, setPartnerName] = useState('');
  const [partnerCategory, setPartnerCategory] = useState('community');
  const [partnerWebsite, setPartnerWebsite] = useState('');
  const [partnerLogo, setPartnerLogo] = useState('');
  const [partnerDesc, setPartnerDesc] = useState('');
  const [partnerActive, setPartnerActive] = useState(true);

  // Event form state
  const [editingEventId, setEditingEventId] = useState<number | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventRegUrl, setEventRegUrl] = useState('');
  const [eventStatus, setEventStatus] = useState<'upcoming' | 'past'>('upcoming');
  const [eventIsDemo, setEventIsDemo] = useState(false);
  const [eventPartnerId, setEventPartnerId] = useState<string>('');
  const [eventDesc, setEventDesc] = useState('');
  const [eventFormat, setEventFormat] = useState<'offline' | 'online' | 'hybrid'>('offline');
  const [eventAddress, setEventAddress] = useState('');
  const [eventLat, setEventLat] = useState('');
  const [eventLng, setEventLng] = useState('');
  const [eventMapsUrl, setEventMapsUrl] = useState('');
  const [eventQuota, setEventQuota] = useState('');
  const [eventDuration, setEventDuration] = useState('120');
  const [eventSpeaker, setEventSpeaker] = useState('');
  const [eventRsvpEnabled, setEventRsvpEnabled] = useState(true);

  // Selected event for managing RSVPs
  const [rsvpInspectEvent, setRsvpInspectEvent] = useState<EventItem | null>(null);
  const [rsvpRows, setRsvpRows] = useState<AdminEventRsvpRow[]>([]);
  const [rsvpCheckinCode, setRsvpCheckinCode] = useState<string | null>(null);
  const [rsvpLoading, setRsvpLoading] = useState(false);

  // Web Release / Changelog form state
  const [editingReleaseId, setEditingReleaseId] = useState<number | null>(null);
  const [releaseVersion, setReleaseVersion] = useState('');
  const [releaseTitle, setReleaseTitle] = useState('');
  const [releaseSummary, setReleaseSummary] = useState('');
  const [releaseHighlights, setReleaseHighlights] = useState('');
  const [releaseCategory, setReleaseCategory] = useState<WebReleaseCategory>('feature');
  const [releaseStatus, setReleaseStatus] = useState<WebReleaseStatus>('queued');
  const [releaseCtaLabel, setReleaseCtaLabel] = useState('');
  const [releaseCtaUrl, setReleaseCtaUrl] = useState('');

  const pendingCount = useMemo(
    () => data.applications.filter((a) => a.status === 'pending').length,
    [data.applications]
  );

  const queuedReleaseCount = useMemo(
    () => (data.releases ?? []).filter((r) => r.status === 'queued').length,
    [data.releases]
  );

  const pendingJobsCount = useMemo(
    () => (data.jobs ?? []).filter((j) => j.status === 'pending').length,
    [data.jobs]
  );

  const activeApiKeysCount = useMemo(
    () => (data.apiKeys ?? []).filter((k) => k.is_active === 1).length,
    [data.apiKeys]
  );

  const unlockedMilestonesCount = useMemo(() => {
    const activeProjectCount = data.projects.filter((p) => p.is_active === 1).length;
    const realEventCount = data.events.filter((e) => Number(e.is_demo ?? 0) === 0).length;
    return buildAutoMilestoneSnapshot(
      {
        members: data.members.length,
        projects: activeProjectCount,
        events: realEventCount,
      },
      data.achievedMilestones ?? []
    ).unlockedCount;
  }, [data.members.length, data.projects, data.events, data.achievedMilestones]);

  async function callAdminApi(endpoint: string, payload: Record<string, unknown>, key: string, successText: string) {
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; data?: AdminDashboardData };
      if (!res.ok || !json.ok || !json.data) {
        setFeedback({ type: 'err', text: json.error || 'Terjadi kesalahan saat memproses aksi.' });
        return false;
      }
      setData(json.data);
      setFeedback({ type: 'ok', text: successText });
      return true;
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server admin.' });
      return false;
    } finally {
      setBusyKey(null);
    }
  }

  function resetPartnerForm() {
    setEditingPartnerId(null);
    setPartnerName('');
    setPartnerCategory('community');
    setPartnerWebsite('');
    setPartnerLogo('');
    setPartnerDesc('');
    setPartnerActive(true);
  }

  function startEditPartner(p: CommunityPartner) {
    setEditingPartnerId(p.id);
    setPartnerName(p.name);
    setPartnerCategory(p.category || 'community');
    setPartnerWebsite(p.website_url || '');
    setPartnerLogo(p.logo_url || '');
    setPartnerDesc(p.description || '');
    setPartnerActive(p.is_active === 1);
    setTab('partners');
  }

  async function handlePartnerSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const ok = await callAdminApi(
      '/api/admin/partners',
      {
        action: 'save',
        id: editingPartnerId,
        name: partnerName,
        category: partnerCategory,
        website_url: partnerWebsite,
        logo_url: partnerLogo,
        description: partnerDesc,
        is_active: partnerActive,
      },
      'save-partner',
      editingPartnerId ? 'Data partner berhasil diperbarui.' : 'Partner baru berhasil ditambahkan.'
    );
    if (ok) resetPartnerForm();
  }

  function resetEventForm() {
    setEditingEventId(null);
    setEventTitle('');
    setEventDate('');
    setEventLocation('');
    setEventRegUrl('');
    setEventStatus('upcoming');
    setEventIsDemo(false);
    setEventPartnerId('');
    setEventDesc('');
    setEventFormat('offline');
    setEventAddress('');
    setEventLat('');
    setEventLng('');
    setEventMapsUrl('');
    setEventQuota('');
    setEventDuration('120');
    setEventSpeaker('');
    setEventRsvpEnabled(true);
  }

  function startEditEvent(ev: EventItem) {
    setEditingEventId(ev.id);
    setEventTitle(ev.title);
    setEventDate(ev.event_date);
    setEventLocation(ev.location);
    setEventRegUrl(ev.registration_url || '');
    setEventStatus(ev.status === 'past' ? 'past' : 'upcoming');
    setEventIsDemo(Number(ev.is_demo) === 1);
    setEventPartnerId(ev.partner_id ? String(ev.partner_id) : '');
    setEventDesc(ev.description);
    setEventFormat(ev.event_format || 'offline');
    setEventAddress(ev.venue_address || '');
    setEventLat(ev.latitude !== null && ev.latitude !== undefined ? String(ev.latitude) : '');
    setEventLng(ev.longitude !== null && ev.longitude !== undefined ? String(ev.longitude) : '');
    setEventMapsUrl(ev.maps_url || '');
    setEventQuota(ev.quota !== null && ev.quota !== undefined ? String(ev.quota) : '');
    setEventDuration(ev.duration_minutes ? String(ev.duration_minutes) : '120');
    setEventSpeaker(ev.speaker_name || '');
    setEventRsvpEnabled(Number(ev.rsvp_enabled ?? 1) === 1);
    setTab('events');
  }

  async function openEventRsvps(ev: EventItem) {
    setRsvpInspectEvent(ev);
    setRsvpLoading(true);
    setRsvpRows([]);
    setRsvpCheckinCode(null);
    try {
      const res = await fetch(`/api/admin/event-rsvps?event_id=${ev.id}`);
      const json = (await res.json()) as {
        ok?: boolean;
        rsvps?: AdminEventRsvpRow[];
        checkinCode?: string | null;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setFeedback({ type: 'err', text: json.error || 'Gagal memuat peserta event.' });
        return;
      }
      setRsvpRows(json.rsvps ?? []);
      setRsvpCheckinCode(json.checkinCode ?? null);
    } catch {
      setFeedback({ type: 'err', text: 'Gagal terhubung saat mengambil daftar RSVP.' });
    } finally {
      setRsvpLoading(false);
    }
  }

  async function handleAdminRsvpMutation(
    rsvpId: number,
    payload: { action: 'checkin' | 'set_status'; attended?: number; status?: string },
    successText: string
  ) {
    setBusyKey(`rsvp-${rsvpId}`);
    setFeedback(null);
    try {
      const res = await fetch('/api/admin/event-rsvps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rsvp_id: rsvpId, ...payload }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        rsvps?: AdminEventRsvpRow[];
        data?: AdminDashboardData;
      };
      if (!res.ok || !json.ok) {
        setFeedback({ type: 'err', text: json.error || 'Gagal memperbarui status peserta.' });
        return;
      }
      if (json.rsvps) setRsvpRows(json.rsvps);
      if (json.data) {
        setData(json.data);
        if (rsvpInspectEvent) {
          const updated = json.data.events.find((e) => e.id === rsvpInspectEvent.id) || null;
          setRsvpInspectEvent(updated);
        }
      }
      setFeedback({ type: 'ok', text: successText });
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi server admin RSVP.' });
    } finally {
      setBusyKey(null);
    }
  }

  function exportRsvpsCsv(ev: EventItem, rows: AdminEventRsvpRow[]) {
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = ['ticket_code', 'username', 'name', 'role', 'zone', 'status', 'attended', 'note', 'created_at'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          esc(r.ticket_code),
          esc(r.username),
          esc(r.name),
          esc(r.role),
          esc(r.zone),
          esc(r.status),
          esc(r.attended ? 'HADIR' : 'BELUM'),
          esc(r.note),
          esc(r.created_at),
        ].join(',')
      ),
    ];
    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rsvp-${ev.slug}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleEventSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const ok = await callAdminApi(
      '/api/admin/events',
      {
        action: 'save',
        id: editingEventId,
        title: eventTitle,
        description: eventDesc,
        event_date: eventDate,
        location: eventLocation,
        registration_url: eventRegUrl,
        status: eventStatus,
        is_demo: eventIsDemo,
        partner_id: eventPartnerId || null,
        event_format: eventFormat,
        venue_address: eventAddress,
        latitude: eventLat.trim() === '' ? null : Number(eventLat),
        longitude: eventLng.trim() === '' ? null : Number(eventLng),
        maps_url: eventMapsUrl,
        quota: eventQuota.trim() === '' ? null : Number(eventQuota),
        duration_minutes: eventDuration.trim() === '' ? 120 : Number(eventDuration),
        speaker_name: eventSpeaker,
        rsvp_enabled: eventRsvpEnabled,
      },
      'save-event',
      editingEventId ? 'Event berhasil diperbarui.' : 'Event baru berhasil dipublikasikan.'
    );
    if (ok) resetEventForm();
  }

  async function handleSendWeeklyDigest() {
    setBusyKey('weekly-digest');
    setFeedback(null);
    try {
      const res = await fetch('/api/cron/weekly-digest', { method: 'POST' });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        summary?: { members: number; leaders: number; projects: number; upcomingEvents: number };
      };
      if (!res.ok || !json.ok) {
        setFeedback({ type: 'err', text: json.error || 'Gagal mengirim digest Discord.' });
        return;
      }
      const s = json.summary;
      setFeedback({
        type: 'ok',
        text: s
          ? `Weekly Digest terkirim ke Discord (#weekly-digest): ${s.leaders} leaderboard, ${s.projects} top project, ${s.upcomingEvents} event aktif.`
          : 'Weekly Digest berhasil dikirim ke Discord!',
      });
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi endpoint digest.' });
    } finally {
      setBusyKey(null);
    }
  }

  function resetReleaseForm() {
    setEditingReleaseId(null);
    setReleaseVersion('');
    setReleaseTitle('');
    setReleaseSummary('');
    setReleaseHighlights('');
    setReleaseCategory('feature');
    setReleaseStatus('queued');
    setReleaseCtaLabel('');
    setReleaseCtaUrl('');
  }

  function startEditRelease(rel: WebReleaseItem) {
    setEditingReleaseId(rel.id);
    setReleaseVersion(rel.version);
    setReleaseTitle(rel.title);
    setReleaseSummary(rel.summary);
    setReleaseHighlights(rel.highlights || '');
    setReleaseCategory(rel.category || 'feature');
    setReleaseStatus(rel.status || 'queued');
    setReleaseCtaLabel(rel.cta_label || '');
    setReleaseCtaUrl(rel.cta_url || '');
    setTab('releases');
  }

  async function handleReleaseSubmit(e: React.SyntheticEvent) {
    e.preventDefault();
    const ok = await callAdminApi(
      '/api/admin/releases',
      {
        action: 'save',
        id: editingReleaseId,
        version: releaseVersion,
        title: releaseTitle,
        summary: releaseSummary,
        highlights: releaseHighlights,
        category: releaseCategory,
        status: releaseStatus,
        cta_label: releaseCtaLabel,
        cta_url: releaseCtaUrl,
      },
      'save-release',
      editingReleaseId
        ? 'Catatan rilis berhasil diperbarui.'
        : releaseStatus === 'queued'
          ? 'Catatan rilis ditambahkan ke antrean Jumat 17:00 WIB.'
          : 'Catatan rilis berhasil disimpan.'
    );
    if (ok) resetReleaseForm();
  }

  async function handleSendWebAnnouncement(releaseId?: number) {
    const key = releaseId ? `announce-release-${releaseId}` : 'web-announcement';
    setBusyKey(key);
    setFeedback(null);
    try {
      const res = await fetch('/api/cron/web-announcement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(releaseId ? { id: releaseId } : {}),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        skipped?: boolean;
        count?: number;
        versions?: string[];
        error?: string;
        data?: AdminDashboardData;
      };
      if (!res.ok || !json.ok) {
        setFeedback({ type: 'err', text: json.error || 'Gagal mengirim pengumuman update web ke Discord.' });
        return;
      }
      if (json.data) {
        setData(json.data);
      }
      if (json.skipped) {
        setFeedback({
          type: 'ok',
          text: 'Tidak ada update berstatus queued — pengumuman Jumat di-skip agar Discord tidak spam.',
        });
      } else {
        const vers = json.versions?.join(', ') || '';
        setFeedback({
          type: 'ok',
          text: `Update web (${vers}) berhasil diumumkan ke Discord (#announcements) dan dipublikasikan ke /changelog!`,
        });
      }
    } catch {
      setFeedback({ type: 'err', text: 'Gagal menghubungi endpoint pengumuman update web.' });
    } finally {
      setBusyKey(null);
    }
  }

  const TAB_TITLES: Record<AdminTabKey, { title: string; subtitle: string }> = {
    overview: {
      title: 'Overview Operasional',
      subtitle: 'Ringkasan antrean moderasi, pertumbuhan komunitas, dan aktivitas terbaru.',
    },
    applications: {
      title: 'Pengajuan Community Partner',
      subtitle: 'Review dan setujui pengajuan kolaborasi komunitas, kampus, atau media partner.',
    },
    partners: {
      title: 'Direktori Community Partners',
      subtitle: 'Tambah, ubah, atau nonaktifkan logo & profil partner di website.',
    },
    events: {
      title: 'Events, RSVP & Luma Sync',
      subtitle: 'Kelola agenda meetup, pin peta venue, daftar peserta RSVP, dan export CSV.',
    },
    jobs: {
      title: 'Moderasi Tech Jobs Board',
      subtitle: 'Approve atau tolak lowongan & proyek freelance sebelum tayang di /jobs dan Discord.',
    },
    projects: {
      title: 'Showcase, Landing /p/ & Feedback',
      subtitle: 'Moderasi repositori showcase, halaman /p/[slug], dan komentar builder.',
    },
    devlogs: {
      title: 'Moderasi Devlog Feed',
      subtitle: 'Pantau kiriman harian /feed ("Lagi Ngoprek Apa?") dan hapus post yang melanggar.',
    },
    members: {
      title: 'Members, Role Badges & Admin',
      subtitle: 'Cari member, atur badge komunitas, dan kelola hak akses admin pengurus.',
    },
    milestones: {
      title: 'Log Auto Milestones',
      subtitle: 'Pantau target otomatis member, showcase, & meetup beserta sinkronisasi Discord.',
    },
    releases: {
      title: 'Changelog & Friday Ship Notes',
      subtitle: 'Kelola catatan rilis /changelog dan jadwal pengumuman otomatis Jumat 17:00 WIB.',
    },
    automation: {
      title: 'Automation, Webhooks & API Keys',
      subtitle: 'Kontrol manual Discord webhook, status secret environment, dan monitoring API key.',
    },
  };

  return (
    <div className="mt-8 flex flex-col gap-6 lg:flex-row lg:items-start">
      <AdminSidebar
        activeTab={tab}
        onSelect={setTab}
        counts={{
          applications: data.applications.length,
          pendingApplications: pendingCount,
          partners: data.partners.length,
          events: data.events.length,
          jobs: (data.jobs ?? []).length,
          pendingJobs: pendingJobsCount,
          projects: data.projects.length,
          feedbacks: (data.feedbacks ?? []).length,
          devlogs: (data.devlogs ?? []).length,
          members: data.members.length,
          unlockedMilestones: unlockedMilestonesCount,
          totalMilestones: AUTO_MILESTONE_SPECS.length,
          releases: (data.releases ?? []).length,
          queuedReleases: queuedReleaseCount,
          activeApiKeys: activeApiKeysCount,
        }}
      />

      <div className="min-w-0 flex-1 space-y-5">
        {/* Contextual Section Header & Quick Discord Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 px-5 py-4 dark:border-white/10 dark:bg-zinc-950/85">
          <div>
            <h2 className="text-lg font-black tracking-tight text-zinc-950 dark:text-zinc-50">
              {TAB_TITLES[tab].title}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600 dark:text-zinc-400">
              {TAB_TITLES[tab].subtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={() => handleSendWebAnnouncement()}
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/45 bg-emerald-500/15 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-800 transition-colors hover:bg-emerald-500/25 disabled:opacity-50 dark:text-emerald-300"
            >
              <Megaphone className="h-3.5 w-3.5" />
              <span>
                {busyKey === 'web-announcement'
                  ? 'Mengirim...'
                  : `Update Jumat${queuedReleaseCount > 0 ? ` (${queuedReleaseCount})` : ''}`}
              </span>
            </button>
            <button
              type="button"
              disabled={busyKey !== null}
              onClick={handleSendWeeklyDigest}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#5865F2] px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#4752C4] disabled:opacity-50"
            >
              {busyKey === 'weekly-digest' ? 'Mengirim...' : 'Weekly Digest'}
            </button>
          </div>
        </div>

        {/* Status Toast */}
        {feedback && (
          <div
            role="status"
            className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 font-mono text-xs ${
              feedback.type === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
            }`}
          >
            <span>{feedback.text}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="opacity-70 hover:opacity-100"
              aria-label="Tutup pesan"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* TAB 0: Overview */}
        {tab === 'overview' && <AdminOverview data={data} onNavigate={setTab} />}

      {/* TAB 1: Partner Applications */}
      {tab === 'applications' && (
        <section className="space-y-4">
          {data.applications.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
              Belum ada pengajuan community partner masuk.
            </div>
          ) : (
            data.applications.map((app) => (
              <div
                key={app.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 md:flex-row md:items-start"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                        app.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : app.status === 'approved'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {app.status}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2.5 py-0.5 font-mono text-[10px] uppercase text-zinc-600 dark:border-white/10 dark:text-zinc-400">
                      {app.category}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{app.created_at}</span>
                  </div>

                  <h3 className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{app.organization_name}</h3>
                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{app.notes}</p>
                  <div className="flex flex-wrap items-center gap-4 font-mono text-[11px] text-zinc-500">
                    <span>PIC: <strong className="text-zinc-800 dark:text-zinc-200">{app.contact_name}</strong></span>
                    <span>Kontak: <strong className="text-zinc-800 dark:text-zinc-200">{app.contact_handle}</strong></span>
                    {app.website_url && (
                      <a
                        href={app.website_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
                      >
                        Website <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {app.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/partner-applications',
                          { id: app.id, action: 'approve' },
                          `app-approve-${app.id}`,
                          `${app.organization_name} disetujui dan masuk ke daftar Community Partners.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-1.5 font-mono text-xs font-bold text-white transition-colors hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {app.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/partner-applications',
                          { id: app.id, action: 'reject' },
                          `app-reject-${app.id}`,
                          `Pengajuan ${app.organization_name} ditandai rejected.`
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 px-3 py-1.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                    >
                      <X className="h-3.5 w-3.5" /> Tolak
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/partner-applications',
                        { id: app.id, action: 'delete' },
                        `app-del-${app.id}`,
                        'Log pengajuan dihapus.'
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-3 py-1.5 font-mono text-xs text-red-600 hover:bg-red-500/10 disabled:opacity-50 dark:text-red-400"
                    title="Hapus log pengajuan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 2: Community Partners */}
      {tab === 'partners' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handlePartnerSubmit}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                {editingPartnerId ? 'Edit Community Partner' : 'Tambah Community Partner'}
              </h2>
              {editingPartnerId && (
                <button
                  type="button"
                  onClick={resetPartnerForm}
                  className="font-mono text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Nama Komunitas / Instansi *</label>
                <input
                  required
                  value={partnerName}
                  onChange={(e) => setPartnerName(e.target.value)}
                  placeholder="Contoh: KarawangJS"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Kategori</label>
                  <select
                    value={partnerCategory}
                    onChange={(e) => setPartnerCategory(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  >
                    {PARTNER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    <input
                      type="checkbox"
                      checked={partnerActive}
                      onChange={(e) => setPartnerActive(e.target.checked)}
                      className="rounded border-zinc-300 accent-emerald-600"
                    />
                    Tampilkan (Active)
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Website URL</label>
                <input
                  type="url"
                  value={partnerWebsite}
                  onChange={(e) => setPartnerWebsite(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Logo URL (opsional)</label>
                <input
                  type="url"
                  value={partnerLogo}
                  onChange={(e) => setPartnerLogo(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Deskripsi Singkat</label>
                <textarea
                  rows={2}
                  value={partnerDesc}
                  onChange={(e) => setPartnerDesc(e.target.value)}
                  placeholder="Fokus komunitas / bentuk kolaborasi..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busyKey !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingPartnerId ? 'Simpan Perubahan Partner' : 'Tambah Partner'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {data.partners.map((p) => (
              <div
                key={p.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`h-2 w-2 rounded-full ${p.is_active === 1 ? 'bg-emerald-500' : 'bg-zinc-400'}`} />
                    <h3 className="truncate text-sm font-bold text-zinc-950 dark:text-zinc-50">{p.name}</h3>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                      {p.category}
                    </span>
                  </div>
                  {p.description && <p className="line-clamp-2 text-xs text-zinc-600 dark:text-zinc-400">{p.description}</p>}
                  {p.website_url && (
                    <a href={p.website_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-600 hover:underline dark:text-emerald-400">
                      {p.website_url} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => startEditPartner(p)}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 font-mono text-[11px] hover:border-emerald-500/60 dark:border-white/15"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/partners',
                        { action: 'delete', id: p.id },
                        `del-partner-${p.id}`,
                        `Partner ${p.name} dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="Hapus partner"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: Events */}
      {tab === 'events' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleEventSubmit}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                {editingEventId ? 'Edit Event' : 'Buat Event Baru'}
              </h2>
              {editingEventId && (
                <button
                  type="button"
                  onClick={resetEventForm}
                  className="font-mono text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Judul Event *</label>
                <input
                  required
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  placeholder="Contoh: KarawangDev Meetup #04"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Tanggal & Jam *</label>
                  <input
                    required
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    placeholder="2026-12-20 19:00 WIB"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Status</label>
                  <select
                    value={eventStatus}
                    onChange={(e) => setEventStatus(e.target.value === 'past' ? 'past' : 'upcoming')}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  >
                    <option value="upcoming">upcoming</option>
                    <option value="past">past</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Format</label>
                  <select
                    value={eventFormat}
                    onChange={(e) => {
                      const val = e.target.value;
                      setEventFormat(val === 'online' || val === 'hybrid' ? val : 'offline');
                    }}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  >
                    <option value="offline">offline</option>
                    <option value="online">online</option>
                    <option value="hybrid">hybrid</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Kuota Kursi</label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={eventQuota}
                    onChange={(e) => setEventQuota(e.target.value)}
                    placeholder="Bebas"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Durasi (mnt)</label>
                  <input
                    type="number"
                    min={15}
                    max={1440}
                    value={eventDuration}
                    onChange={(e) => setEventDuration(e.target.value)}
                    placeholder="120"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Pemateri / Host (opsional)</label>
                <input
                  value={eventSpeaker}
                  onChange={(e) => setEventSpeaker(e.target.value)}
                  placeholder="Nama pembicara atau tim host..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <div className="mb-1 flex flex-wrap items-center justify-between gap-1">
                  <label className="font-mono text-[11px] text-zinc-500">Nama Venue / Lokasi *</label>
                  <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400">Preset cepat:</span>
                </div>
                <div className="mb-2 flex flex-wrap gap-1">
                  {VENUE_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setEventLocation(preset.location);
                        setEventAddress(preset.address);
                        setEventLat(preset.lat !== null ? String(preset.lat) : '');
                        setEventLng(preset.lng !== null ? String(preset.lng) : '');
                        setEventFormat(preset.format);
                      }}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 font-mono text-[10px] text-zinc-700 hover:border-emerald-500 hover:text-emerald-600 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-300"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
                <input
                  required
                  value={eventLocation}
                  onChange={(e) => setEventLocation(e.target.value)}
                  placeholder="Galuh Mas / Online Discord"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Alamat Lengkap / Info Ruang</label>
                <input
                  value={eventAddress}
                  onChange={(e) => setEventAddress(e.target.value)}
                  placeholder="Jl. ... Karawang 41361 / link ruang online"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Latitude Pin</label>
                  <input
                    value={eventLat}
                    onChange={(e) => setEventLat(e.target.value)}
                    placeholder="-6.3228"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Longitude Pin</label>
                  <input
                    value={eventLng}
                    onChange={(e) => setEventLng(e.target.value)}
                    placeholder="107.2896"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
              </div>

              {eventFormat !== 'online' && (
                <div>
                  <p className="mb-1 font-mono text-[10px] text-zinc-500">
                    Klik di peta untuk set pin koordinat venue:
                  </p>
                  <EventVenueMap
                    latitude={eventLat.trim() !== '' && Number.isFinite(Number(eventLat)) ? Number(eventLat) : null}
                    longitude={eventLng.trim() !== '' && Number.isFinite(Number(eventLng)) ? Number(eventLng) : null}
                    title={eventTitle || 'Lokasi Event'}
                    location={eventLocation || 'Pilih titik di Karawang'}
                    venueAddress={eventAddress || null}
                    heightClass="h-44"
                    interactivePicker={true}
                    onPickLocation={(lat, lng) => {
                      setEventLat(String(lat));
                      setEventLng(String(lng));
                    }}
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Link Google Maps (opsional)</label>
                <input
                  type="url"
                  value={eventMapsUrl}
                  onChange={(e) => setEventMapsUrl(e.target.value)}
                  placeholder="https://maps.app.goo.gl/..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Co-Host / Community Partner</label>
                <select
                  value={eventPartnerId}
                  onChange={(e) => setEventPartnerId(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                >
                  <option value="">Official KarawangDev (tanpa partner)</option>
                  {data.partners.map((p) => (
                    <option key={p.id} value={String(p.id)}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Link Info / Daftar Eksternal (opsional)</label>
                <input
                  type="url"
                  value={eventRegUrl}
                  onChange={(e) => setEventRegUrl(e.target.value)}
                  placeholder="https://lu.ma/..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Deskripsi Agenda *</label>
                <textarea
                  required
                  rows={3}
                  value={eventDesc}
                  onChange={(e) => setEventDesc(e.target.value)}
                  placeholder="Ringkasan topik, pembicara, atau format sesi..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                  <input
                    type="checkbox"
                    checked={eventRsvpEnabled}
                    onChange={(e) => setEventRsvpEnabled(e.target.checked)}
                    className="rounded border-zinc-300 accent-emerald-500"
                  />
                  Aktifkan RSVP &amp; jatah kuota kursi di website
                </label>

                <label className="flex items-center gap-2 font-mono text-xs text-amber-700 dark:text-amber-300">
                  <input
                    type="checkbox"
                    checked={eventIsDemo}
                    onChange={(e) => setEventIsDemo(e.target.checked)}
                    className="rounded border-zinc-300 accent-amber-500"
                  />
                  Tandai sebagai Contoh / Demo (belum resmi)
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyKey !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <CalendarPlus className="h-3.5 w-3.5" />
              {editingEventId ? 'Simpan Perubahan Event' : 'Publikasikan Event'}
            </button>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {/* Attendees Drawer / Manager */}
            {rsvpInspectEvent && (
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/5 p-5 dark:bg-emerald-500/10">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                      Kelola Peserta RSVP
                    </p>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">
                      {rsvpInspectEvent.title}
                    </h3>
                    {rsvpCheckinCode && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 font-mono text-[11px]">
                        <span className="text-zinc-500">Kode Check-in Lokasi:</span>
                        <code className="rounded bg-zinc-900 px-2 py-0.5 font-bold text-emerald-400">
                          {rsvpCheckinCode}
                        </code>
                        <button
                          type="button"
                          onClick={() => {
                            const link = `${window.location.origin}/events?checkin=${encodeURIComponent(rsvpCheckinCode)}`;
                            void navigator.clipboard?.writeText(link);
                            setFeedback({ type: 'ok', text: `Link self check-in disalin: ${link}` });
                          }}
                          className="rounded border border-emerald-500/40 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                        >
                          Salin Link Check-in
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => exportRsvpsCsv(rsvpInspectEvent, rsvpRows)}
                      disabled={rsvpRows.length === 0}
                      className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-white px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40 dark:bg-zinc-950 dark:text-emerald-300"
                    >
                      <Download className="h-3 w-3" /> Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={() => setRsvpInspectEvent(null)}
                      className="rounded-full border border-zinc-300 p-1 text-zinc-500 hover:text-zinc-900 dark:border-white/15 dark:hover:text-zinc-100"
                      title="Tutup panel peserta"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {rsvpLoading ? (
                  <p className="mt-4 font-mono text-xs text-zinc-500">Memuat daftar peserta...</p>
                ) : rsvpRows.length === 0 ? (
                  <p className="mt-4 font-mono text-xs text-zinc-500">Belum ada member yang melakukan RSVP di event ini.</p>
                ) : (
                  <div className="mt-4 space-y-2">
                    {rsvpRows.map((row) => (
                      <div
                        key={row.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-3 dark:border-white/10 dark:bg-zinc-950"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {row.avatar_url && (
                            <img src={row.avatar_url} alt={row.username} className="h-8 w-8 rounded-full" />
                          )}
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-bold text-zinc-950 dark:text-zinc-50">
                                {row.name || `@${row.username}`}
                              </span>
                              <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                                @{row.username}
                              </span>
                              <span className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                                {row.ticket_code}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 font-mono text-[9.5px] font-bold uppercase ${
                                  row.status === 'confirmed'
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : row.status === 'waitlist'
                                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                                }`}
                              >
                                {row.status}
                              </span>
                            </div>
                            {row.note && (
                              <p className="mt-0.5 text-[11px] text-zinc-500">Catatan: {row.note}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {row.status === 'confirmed' && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                handleAdminRsvpMutation(
                                  row.id,
                                  { action: 'checkin', attended: row.attended ? 0 : 1 },
                                  row.attended
                                    ? `Check-in @${row.username} dibatalkan.`
                                    : `@${row.username} ditandai hadir!`
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold ${
                                row.attended
                                  ? 'bg-emerald-600 text-white'
                                  : 'border border-emerald-500/40 text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {row.attended ? 'Hadir ✓' : 'Check-in'}
                            </button>
                          )}
                          {row.status === 'waitlist' && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                handleAdminRsvpMutation(
                                  row.id,
                                  { action: 'set_status', status: 'confirmed' },
                                  `@${row.username} dinaikkan menjadi confirmed.`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"
                            >
                              Konfirmasi
                            </button>
                          )}
                          {row.status !== 'cancelled' && (
                            <button
                              type="button"
                              disabled={busyKey !== null}
                              onClick={() =>
                                handleAdminRsvpMutation(
                                  row.id,
                                  { action: 'set_status', status: 'cancelled' },
                                  `Reservasi @${row.username} dibatalkan.`
                                )
                              }
                              className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[10px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                            >
                              Batalkan
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {data.events.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-start"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        ev.status === 'upcoming'
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {ev.status}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-600 dark:border-white/10 dark:text-zinc-300">
                      {ev.event_format || 'offline'}
                    </span>
                    <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                      {ev.confirmed_count}
                      {ev.quota ? `/${ev.quota}` : ''} RSVP
                      {ev.waitlist_count > 0 ? ` (+${ev.waitlist_count} WL)` : ''}
                    </span>
                    {Number(ev.is_demo) === 1 && (
                      <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-amber-800 dark:text-amber-300">
                        DEMO / CONTOH
                      </span>
                    )}
                    {ev.partner_name && (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] text-emerald-700 dark:text-emerald-300">
                        Partner: {ev.partner_name}
                      </span>
                    )}
                    <span className="font-mono text-[11px] text-zinc-500">{ev.event_date}</span>
                  </div>
                  <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">{ev.title}</h3>
                  <p className="inline-flex flex-wrap items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
                    <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                    <span>{ev.location}</span>
                    {ev.latitude !== null && ev.longitude !== null && (
                      <span className="font-mono text-[10px] text-zinc-500">
                        ({ev.latitude.toFixed(4)}, {ev.longitude.toFixed(4)})
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => openEventRsvps(ev)}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    <Users className="h-3 w-3" /> Peserta
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() => startEditEvent(ev)}
                    className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 font-mono text-[11px] hover:border-emerald-500/60 dark:border-white/15"
                  >
                    <Pencil className="h-3 w-3" /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/events',
                        { action: 'delete', id: ev.id },
                        `del-event-${ev.id}`,
                        `Event "${ev.title}" dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="Hapus event"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3A: Jobs Board Moderation */}
      {tab === 'jobs' && (
        <section className="space-y-4">
          {(data.jobs ?? []).length === 0 ? (
            <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
              Belum ada pengajuan lowongan / proyek masuk.
            </div>
          ) : (
            (data.jobs ?? []).map((job) => (
              <div
                key={job.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 md:flex-row md:items-start"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                        job.status === 'pending'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : job.status === 'approved'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                      }`}
                    >
                      {job.status}
                    </span>
                    <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                      {job.job_type} · {job.work_mode}
                    </span>
                    <span className="font-mono text-[11px] text-zinc-500">{job.location}</span>
                    {job.posted_by_username && (
                      <span className="font-mono text-[11px] text-zinc-500">@{job.posted_by_username}</span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 dark:text-zinc-50">
                    {job.title} — {job.company_name}
                  </h3>
                  <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">{job.description}</p>
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-zinc-500">
                    {job.salary_range && <span>Budget/Gaji: {job.salary_range}</span>}
                    <a
                      href={job.apply_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-emerald-600 hover:underline dark:text-emerald-400"
                    >
                      Link Apply <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {job.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/jobs',
                          { id: job.id, action: 'approve' },
                          `job-approve-${job.id}`,
                          `Lowongan ${job.title} disetujui, tayang di /jobs, dan diumumkan ke Discord!`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 font-mono text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" /> Approve
                    </button>
                  )}
                  {job.status === 'approved' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/jobs',
                          { id: job.id, action: 'close' },
                          `job-close-${job.id}`,
                          `Lowongan ${job.title} ditutup.`
                        )
                      }
                      className="rounded-full border border-zinc-300 px-3 py-1.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-300"
                    >
                      Tutup
                    </button>
                  )}
                  {job.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/jobs',
                          { id: job.id, action: 'reject' },
                          `job-reject-${job.id}`,
                          `Lowongan ${job.title} ditolak.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1.5 font-mono text-xs text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-300"
                    >
                      <X className="h-3.5 w-3.5" /> Tolak
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busyKey !== null}
                    onClick={() =>
                      callAdminApi(
                        '/api/admin/jobs',
                        { id: job.id, action: 'delete' },
                        `job-del-${job.id}`,
                        `Lowongan ${job.title} dihapus.`
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-3 py-1.5 font-mono text-xs text-red-600 hover:bg-red-500/10 dark:text-red-400"
                    title="Hapus lowongan"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </section>
      )}

      {/* TAB 3B: Changelog & Web Releases */}
      {tab === 'releases' && (
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleReleaseSubmit}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white/90 p-5 dark:border-white/10 dark:bg-zinc-950/80 lg:col-span-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-zinc-950 dark:text-zinc-100">
                {editingReleaseId ? 'Edit Catatan Rilis' : 'Tulis Update Web Baru'}
              </h2>
              {editingReleaseId && (
                <button
                  type="button"
                  onClick={resetReleaseForm}
                  className="font-mono text-[11px] text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                >
                  Batal Edit
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Versi / Kode Rilis *</label>
                  <input
                    required
                    value={releaseVersion}
                    onChange={(e) => setReleaseVersion(e.target.value)}
                    placeholder="Contoh: v2.5.0"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Kategori</label>
                  <select
                    value={releaseCategory}
                    onChange={(e) => setReleaseCategory(e.target.value as WebReleaseCategory)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  >
                    <option value="feature">New Feature</option>
                    <option value="improvement">Improvement</option>
                    <option value="fix">Bug Fix</option>
                    <option value="ecosystem">Ecosystem</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Judul Update *</label>
                <input
                  required
                  value={releaseTitle}
                  onChange={(e) => setReleaseTitle(e.target.value)}
                  placeholder="Contoh: Friday Ship Notes & Halaman /changelog"
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Ringkasan Singkat *</label>
                <textarea
                  required
                  rows={2}
                  value={releaseSummary}
                  onChange={(e) => setReleaseSummary(e.target.value)}
                  placeholder="Jelaskan manfaat utama update ini untuk member..."
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">
                  Poin Highlights (1 baris = 1 bullet)
                </label>
                <textarea
                  rows={4}
                  value={releaseHighlights}
                  onChange={(e) => setReleaseHighlights(e.target.value)}
                  placeholder={'Halaman /changelog publik\nPengumuman otomatis tiap Jumat 17:00 WIB\nBanner What\'s New di halaman utama'}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">Label Tombol CTA (opsional)</label>
                  <input
                    value={releaseCtaLabel}
                    onChange={(e) => setReleaseCtaLabel(e.target.value)}
                    placeholder="Contoh: Coba Sekarang"
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] text-zinc-500">URL CTA (opsional)</label>
                  <input
                    value={releaseCtaUrl}
                    onChange={(e) => setReleaseCtaUrl(e.target.value)}
                    placeholder="/showcase atau https://..."
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 font-mono text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block font-mono text-[11px] text-zinc-500">Status Publikasi</label>
                <select
                  value={releaseStatus}
                  onChange={(e) => setReleaseStatus(e.target.value as WebReleaseStatus)}
                  className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs outline-none focus:border-emerald-500 dark:border-white/10 dark:bg-zinc-900"
                >
                  <option value="queued">Queued (Otomatis diumumkan Jumat 17:00 WIB)</option>
                  <option value="draft">Draft (Disimpan dulu, belum dijadwalkan)</option>
                  <option value="published">Published (Langsung tampil di /changelog)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyKey !== null}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-zinc-950 px-4 py-2.5 font-mono text-xs font-bold uppercase text-white hover:bg-emerald-600 disabled:opacity-50 dark:bg-emerald-400 dark:text-zinc-950 dark:hover:bg-emerald-300"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingReleaseId ? 'Simpan Perubahan Rilis' : 'Simpan Catatan Rilis'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-zinc-200 bg-white/80 px-4 py-3 text-xs dark:border-white/10 dark:bg-zinc-950/70">
              <p className="text-zinc-600 dark:text-zinc-400">
                Halaman publik: <a href="/changelog" target="_blank" rel="noopener noreferrer" className="font-mono font-bold text-emerald-600 hover:underline dark:text-emerald-400">/changelog ↗</a> · Antrean aktif Jumat 17:00 WIB: <strong>{queuedReleaseCount}</strong>
              </p>
              {queuedReleaseCount > 0 && (
                <button
                  type="button"
                  disabled={busyKey !== null}
                  onClick={() => handleSendWebAnnouncement()}
                  className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 font-mono text-[11px] font-bold text-white hover:bg-emerald-500 disabled:opacity-50"
                >
                  <Send className="h-3 w-3" /> Announce Semua Antrean
                </button>
              )}
            </div>

            {(data.releases ?? []).length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center font-mono text-xs text-zinc-500 dark:border-white/15">
                Belum ada catatan rilis di database.
              </div>
            ) : (
              (data.releases ?? []).map((rel) => (
                <div
                  key={rel.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-zinc-200 bg-white/90 p-4 dark:border-white/10 dark:bg-zinc-950/80 sm:flex-row sm:items-start"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 font-mono text-[10px] font-bold text-white dark:bg-emerald-400 dark:text-zinc-950">
                        {rel.version}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase ${
                          rel.status === 'queued'
                            ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                            : rel.status === 'published'
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'
                        }`}
                      >
                        {rel.status === 'queued' ? 'antre jumat' : rel.status}
                      </span>
                      <span className="rounded-full border border-zinc-200 px-2 py-0.5 font-mono text-[10px] uppercase text-zinc-500 dark:border-white/10">
                        {rel.category}
                      </span>
                      {rel.discord_announced_at && (
                        <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 font-mono text-[10px] text-indigo-700 dark:text-indigo-300">
                          Discord Sent
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-zinc-950 dark:text-zinc-50">{rel.title}</h3>
                    <p className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">{rel.summary}</p>
                    {rel.cta_url && (
                      <p className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                        CTA: {rel.cta_label || 'Coba'} → {rel.cta_url}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => handleSendWebAnnouncement(rel.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/10 px-3 py-1 font-mono text-[11px] font-semibold text-indigo-700 hover:bg-indigo-500/20 disabled:opacity-50 dark:text-indigo-300"
                      title="Publish ke /changelog dan kirim ke Discord #announcements"
                    >
                      <Send className="h-3 w-3" /> {rel.discord_announced_at ? 'Kirim Ulang' : 'Announce'}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/releases',
                          {
                            action: 'set_status',
                            id: rel.id,
                            status: rel.status === 'queued' ? 'draft' : 'queued',
                          },
                          `rel-queue-${rel.id}`,
                          rel.status === 'queued'
                            ? `${rel.version} dipindahkan ke Draft.`
                            : `${rel.version} dijadwalkan untuk pengumuman Jumat 17:00 WIB.`
                        )
                      }
                      className="rounded-full border border-zinc-300 px-3 py-1 font-mono text-[11px] hover:bg-zinc-100 dark:border-white/15 dark:hover:bg-white/10"
                    >
                      {rel.status === 'queued' ? 'Ke Draft' : 'Antre Jumat'}
                    </button>
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() => startEditRelease(rel)}
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-3 py-1 font-mono text-[11px] hover:border-emerald-500/60 dark:border-white/15"
                    >
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button
                      type="button"
                      disabled={busyKey !== null}
                      onClick={() =>
                        callAdminApi(
                          '/api/admin/releases',
                          { action: 'delete', id: rel.id },
                          `rel-del-${rel.id}`,
                          `Catatan rilis ${rel.version} dihapus.`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-red-500/30 px-2.5 py-1 font-mono text-[11px] text-red-600 hover:bg-red-500/10 dark:text-red-400"
                      title="Hapus catatan rilis"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 4+: Modular Community & Operations Panels */}
      {tab === 'projects' && (
        <AdminShowcasePanel data={data} busyKey={busyKey} callAdminApi={callAdminApi} />
      )}

      {tab === 'devlogs' && (
        <AdminDevlogsPanel data={data} busyKey={busyKey} callAdminApi={callAdminApi} />
      )}

      {tab === 'members' && (
        <AdminMembersPanel
          data={data}
          currentUserId={currentUserId}
          currentUsername={currentUsername}
          busyKey={busyKey}
          callAdminApi={callAdminApi}
        />
      )}

      {tab === 'milestones' && (
        <AdminMilestonesPanel data={data} busyKey={busyKey} callAdminApi={callAdminApi} />
      )}

      {tab === 'automation' && (
        <AdminAutomationPanel
          data={data}
          integrationHealth={integrationHealth}
          busyKey={busyKey}
          queuedReleaseCount={queuedReleaseCount}
          callAdminApi={callAdminApi}
          onSendWeeklyDigest={handleSendWeeklyDigest}
          onSendWebAnnouncement={() => handleSendWebAnnouncement()}
        />
      )}
      </div>
    </div>
  );
}
