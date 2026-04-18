import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const CACHE_TTL_DAYS = 7;

/**
 * Create a Supabase admin client (bypasses RLS) for cache operations.
 */
function getAdminClient() {
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }
  return createClient(url, serviceKey);
}

/**
 * Normalize input into a deterministic, comparable string.
 * Strips extra whitespace, lowercases, and sorts keys for objects.
 */
export function normalizeInput(feature: string, input: Record<string, unknown>): string {
  const parts: string[] = [feature];

  // Sort keys deterministically
  const sortedKeys = Object.keys(input).sort();
  for (const key of sortedKeys) {
    let val = input[key];
    if (typeof val === 'string') {
      val = val
        .toLowerCase()
        .replace(/[\s\n\r\t]+/g, ' ')
        .trim()
        .slice(0, 500); // Cap length for hashing
    }
    if (typeof val === 'number') {
      // Bucket numeric values to increase cache hits
      // e.g., daysLeft: 28-34 all become 30
      val = bucketNumber(key, val as number);
    }
    if (val !== undefined && val !== null && val !== '') {
      parts.push(`${key}=${String(val)}`);
    }
  }

  return parts.join('|');
}

/**
 * Bucket numbers to increase cache hits.
 * daysLeft: round to nearest 7 (e.g., 28-34 → 30)
 */
function bucketNumber(key: string, val: number): number {
  if (key === 'daysLeft' || key === 'days_left') {
    return Math.round(val / 7) * 7 || 7;
  }
  return val;
}

/**
 * SHA-256 hash of the normalized input string.
 */
export async function hashInput(normalized: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(normalized);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Check the cache for a matching entry. Returns the cached response or null.
 */
export async function checkCache(feature: string, inputHash: string): Promise<unknown | null> {
  try {
    const supabase = getAdminClient();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - CACHE_TTL_DAYS);

    const { data, error } = await supabase
      .from('ai_cache')
      .select('id, response')
      .eq('feature', feature)
      .eq('input_hash', inputHash)
      .gte('created_at', cutoff.toISOString())
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;

    // Increment hit count asynchronously (fire-and-forget)
    supabase
      .from('ai_cache')
      .update({ hit_count: (data as any).hit_count ? (data as any).hit_count + 1 : 1 })
      .eq('id', data.id)
      .then(() => {});

    return data.response;
  } catch {
    return null;
  }
}

/**
 * Save a response to the cache.
 */
export async function saveCache(
  feature: string,
  inputHash: string,
  preview: string,
  response: unknown,
): Promise<void> {
  try {
    const supabase = getAdminClient();
    await supabase.from('ai_cache').upsert(
      {
        feature,
        input_hash: inputHash,
        input_preview: preview.slice(0, 200),
        response,
        hit_count: 0,
      },
      { onConflict: 'feature,input_hash' },
    );
  } catch {
    // Cache save failure is non-critical
  }
}

/**
 * Check user's daily usage for a feature. Returns { allowed, used, limit }.
 */
export async function checkUserQuota(
  userId: string,
  feature: string,
): Promise<{ allowed: boolean; used: number; limit: number }> {
  const limits: Record<string, number> = {
    'resume-analyze': 2,
    'studyplan-generate': 2,
    'interview-start': 3,
    'interview-reply': 20,
  };

  const limit = limits[feature] ?? 5;

  try {
    const supabase = getAdminClient();
    const today = new Date().toISOString().split('T')[0];

    const { data } = await supabase
      .from('ai_usage')
      .select('count')
      .eq('user_id', userId)
      .eq('feature', feature)
      .eq('usage_date', today)
      .maybeSingle();

    const used = data?.count ?? 0;
    return { allowed: used < limit, used, limit };
  } catch {
    // If quota check fails, allow the request (fail-open)
    return { allowed: true, used: 0, limit };
  }
}

/**
 * Increment user's daily usage count for a feature.
 */
export async function incrementUsage(userId: string, feature: string): Promise<void> {
  try {
    const supabase = getAdminClient();
    const today = new Date().toISOString().split('T')[0];

    // Upsert: insert with count=1 or increment existing
    const { data: existing } = await supabase
      .from('ai_usage')
      .select('id, count')
      .eq('user_id', userId)
      .eq('feature', feature)
      .eq('usage_date', today)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('ai_usage')
        .update({ count: existing.count + 1 })
        .eq('id', existing.id);
    } else {
      await supabase.from('ai_usage').insert({
        user_id: userId,
        feature,
        usage_date: today,
        count: 1,
      });
    }
  } catch {
    // Usage tracking failure is non-critical
  }
}
