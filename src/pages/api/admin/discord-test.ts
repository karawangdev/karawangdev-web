import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { postDiscordWebhook } from '../../../lib/discord';

const WEBHOOK_KEYS = new Map<string, keyof Env>([
  ['DISCORD_WEBHOOK_ANNOUNCEMENTS', 'DISCORD_WEBHOOK_ANNOUNCEMENTS'],
  ['DISCORD_WEBHOOK_WEEKLY_DIGEST', 'DISCORD_WEBHOOK_WEEKLY_DIGEST'],
  ['DISCORD_WEBHOOK_SHOWCASE', 'DISCORD_WEBHOOK_SHOWCASE'],
  ['DISCORD_WEBHOOK_ADMIN', 'DISCORD_WEBHOOK_ADMIN'],
  ['DISCORD_WEBHOOK_INTRODUCE', 'DISCORD_WEBHOOK_INTRODUCE'],
]);

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: { channel?: unknown };
  try {
    body = (await request.json()) as { channel?: unknown };
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const channel = String(body.channel ?? '').trim();
  const envKey = WEBHOOK_KEYS.get(channel);
  if (!envKey) {
    return jsonResponse({ error: 'Channel webhook tidak dikenal.' }, 400);
  }

  const env = locals.runtime?.env;
  const webhookUrl = env?.[envKey] as string | undefined;
  const result = await postDiscordWebhook(webhookUrl, {
    content: `🧪 Test koneksi webhook **${channel}** dari Admin Panel KarawangDev berhasil (@${guard.user.username}).`,
  });

  if (!result.ok) {
    return jsonResponse({ ok: false, error: result.error || 'Gagal mengirim test webhook.' }, 502);
  }

  return jsonResponse({ ok: true, channel });
};
