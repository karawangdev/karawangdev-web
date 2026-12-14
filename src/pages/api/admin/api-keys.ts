import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { deleteAdminApiKey, getAdminDashboardData, revokeAdminApiKey } from '../../../lib/db';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: { action?: unknown; id?: unknown };
  try {
    body = (await request.json()) as { action?: unknown; id?: unknown };
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const action = String(body.action ?? '').trim().toLowerCase();
  const id = Number(body.id);
  if (!Number.isInteger(id) || id <= 0) {
    return jsonResponse({ error: 'ID API key tidak valid.' }, 400);
  }

  if (action === 'revoke') {
    const revoked = await revokeAdminApiKey(guard.db, id);
    if (!revoked) {
      return jsonResponse({ error: 'API key sudah tidak aktif atau tidak ditemukan.' }, 404);
    }
  } else if (action === 'delete') {
    const deleted = await deleteAdminApiKey(guard.db, id);
    if (!deleted) {
      return jsonResponse({ error: 'API key tidak ditemukan.' }, 404);
    }
  } else {
    return jsonResponse({ error: 'Aksi tidak valid.' }, 400);
  }

  const data = await getAdminDashboardData(guard.db);
  return jsonResponse({ ok: true, data });
};
