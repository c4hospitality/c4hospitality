import { createClient, type SupabaseClient } from '@supabase/supabase-js';

function cleanEnvValue(raw: unknown): string {
  return typeof raw === 'string' ? raw.trim().replace(/^["']|["']$/g, '').trim() : '';
}

const supabaseUrl = cleanEnvValue(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = cleanEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY);

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !supabaseUrl.includes('your-project-ref'),
);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function getReadableAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : 'Authentication failed.';
  if (/failed to fetch|networkerror|load failed/i.test(raw)) {
    let host = '';
    try {
      host = supabaseUrl ? new URL(supabaseUrl).host : '';
    } catch {
      host = '';
    }
    return `Cannot reach the Supabase server${host ? ` (${host})` : ''}. Verify VITE_SUPABASE_URL matches your active Supabase project, then rebuild or restart.`;
  }
  return raw;
}

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured yet. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment variables and run the SQL migrations in /supabase/migrations.',
    );
  }
  return supabase;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_DOC_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
]);

export async function uploadValidatedAsset(
  bucket: 'hotel-images' | 'room-images' | 'website-media' | 'booking-documents' | 'customer-documents' | 'company-documents',
  folder: string,
  file: File,
): Promise<{ path: string; publicUrl?: string }> {
  const client = requireSupabase();
  const isPublicBucket = bucket === 'hotel-images' || bucket === 'room-images' || bucket === 'website-media';
  const allowed = isPublicBucket ? ALLOWED_IMAGE_TYPES : ALLOWED_DOC_TYPES;
  const maxBytes = isPublicBucket ? 5 * 1024 * 1024 : 10 * 1024 * 1024;

  if (!allowed.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type || 'unknown'}`);
  }
  if (file.size > maxBytes) {
    throw new Error(`File exceeds maximum allowed size of ${isPublicBucket ? '5 MB' : '10 MB'}.`);
  }

  const cleanExt = (file.name.split('.').pop() || 'bin').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8);
  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'uploads';
  const storagePath = `${safeFolder}/${crypto.randomUUID()}.${cleanExt}`;

  const { error } = await client.storage.from(bucket).upload(storagePath, file, {
    contentType: file.type,
    upsert: false,
  });
  if (error) {
    throw new Error(error.message);
  }

  if (isPublicBucket) {
    const { data } = client.storage.from(bucket).getPublicUrl(storagePath);
    return { path: storagePath, publicUrl: data.publicUrl };
  }
  return { path: storagePath };
}

export async function getPrivateDocumentSignedUrl(
  bucket: 'booking-documents' | 'customer-documents' | 'company-documents',
  storagePath: string,
  expiresInSeconds = 300,
): Promise<string> {
  const client = requireSupabase();
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(storagePath, expiresInSeconds);
  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate secure document link.');
  }
  return data.signedUrl;
}
