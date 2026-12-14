import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { getAdminDashboardData } from '../../../lib/db';
import { checkAndSyncMilestones } from '../../../lib/milestones';

export const POST: APIRoute = async ({ cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  const newlyUnlocked = await checkAndSyncMilestones(guard.db, locals.runtime?.env);
  const data = await getAdminDashboardData(guard.db);
  return jsonResponse({
    ok: true,
    newlyUnlockedCount: newlyUnlocked.length,
    newlyUnlockedTitles: newlyUnlocked.map((m) => m.title),
    data,
  });
};
