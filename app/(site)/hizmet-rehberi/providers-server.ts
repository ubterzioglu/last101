import 'server-only';

import { createClient } from '@supabase/supabase-js';
import { unstable_cache } from 'next/cache';
import { PUBLIC_PROVIDERS_TAG } from '@/lib/cache/revalidate-public';
import type { ProviderType } from '@/lib/rehber/types';
import {
  citySlug,
  compareProviders,
  normalizeCityName,
  shortenDescription,
  summarizeDirectory,
  type DirectoryCity,
  type DirectoryProvider,
  type DirectoryTag,
  type ProviderDirectory,
} from './directory';

/** ISR fallback; admin writes call revalidatePublicProviders(). */
export const PROVIDERS_REVALIDATE_SECONDS = 600;

/** PostgREST returns at most 1000 rows per request. */
const PAGE_SIZE = 1000;
const MAX_PAGES = 20;

const PROVIDER_SELECT =
  'id, type, display_name, city, address, phone, website, appointment_url, notes_public, provider_tags(tag_id)';

interface ProviderRow {
  id: string;
  type: ProviderType;
  display_name: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  appointment_url: string | null;
  notes_public: string | null;
  provider_tags: { tag_id: string }[] | null;
}

function cleanEnv(value: string | undefined): string {
  const raw = String(value ?? '').trim();
  return raw.replace(/^(['"])(.*)\1$/, '$2').trim();
}

function createProvidersReadClient() {
  const url = cleanEnv(process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL);
  const key = [
    process.env.SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY,
    process.env.SUPABASE_PUBLISHABLE_KEY,
  ]
    .map(cleanEnv)
    .find(Boolean);

  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

function optional(value: string | null | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

function toDirectoryProvider(row: ProviderRow): DirectoryProvider | null {
  const name = optional(row.display_name);
  const city = optional(row.city);
  if (!name || !city) return null;

  const tagIds = (row.provider_tags ?? []).map((tag) => tag.tag_id).filter(Boolean);
  const description = optional(row.notes_public);

  return {
    id: row.id,
    type: row.type,
    name,
    city,
    citySlug: citySlug(normalizeCityName(city)),
    ...(optional(row.address) ? { address: optional(row.address) } : {}),
    ...(optional(row.phone) ? { phone: optional(row.phone) } : {}),
    ...(optional(row.website) ? { website: optional(row.website) } : {}),
    ...(optional(row.appointment_url) ? { appointmentUrl: optional(row.appointment_url) } : {}),
    ...(description ? { description: shortenDescription(description) } : {}),
    ...(tagIds.length > 0 ? { tagIds } : {}),
  };
}

async function readDirectory(): Promise<ProviderDirectory> {
  const client = createProvidersReadClient();
  if (!client) {
    return { providers: [], ...summarizeDirectory([], []) };
  }

  const rows: ProviderRow[] = [];
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const from = page * PAGE_SIZE;
    const { data, error } = await client
      .from('providers')
      .select(PROVIDER_SELECT)
      .eq('status', 'active')
      .order('id', { ascending: true })
      .range(from, from + PAGE_SIZE - 1);

    if (error) throw new Error(`providers read failed: ${error.message}`);
    rows.push(...((data ?? []) as unknown as ProviderRow[]));
    if (!data || data.length < PAGE_SIZE) break;
  }

  const { data: tagRows, error: tagError } = await client.from('tags').select('id, type, label');
  if (tagError) throw new Error(`tags read failed: ${tagError.message}`);

  const providers = rows
    .map(toDirectoryProvider)
    .filter((provider): provider is DirectoryProvider => provider !== null)
    .sort(compareProviders);
  const tags = ((tagRows ?? []) as DirectoryTag[]).sort((a, b) => a.label.localeCompare(b.label, 'tr-TR'));

  return { providers, ...summarizeDirectory(providers, tags) };
}

/**
 * Every active provider, lean and sorted, with cities and used tags.
 * Cached (tag PUBLIC_PROVIDERS_TAG); a failed read throws so nothing empty is cached.
 */
export const getProviderDirectory = unstable_cache(readDirectory, ['public-providers', 'directory-v1'], {
  tags: [PUBLIC_PROVIDERS_TAG],
  revalidate: PROVIDERS_REVALIDATE_SECONDS,
});

/** The directory, or an empty one when the read fails (the page shows a notice). */
export async function getProviderDirectorySafe(): Promise<{ directory: ProviderDirectory; failed: boolean }> {
  try {
    return { directory: await getProviderDirectory(), failed: false };
  } catch (error) {
    console.error('[hizmet-rehberi]', error);
    return { directory: { providers: [], ...summarizeDirectory([], []) }, failed: true };
  }
}

export interface CityDirectory {
  city: DirectoryCity;
  providers: DirectoryProvider[];
  /** Other city pages, largest first. */
  otherCities: DirectoryCity[];
}

/** Providers of one city page, or null when the slug has no page. */
export async function getCityDirectory(slug: string): Promise<CityDirectory | null> {
  const directory = await getProviderDirectory();
  const city = directory.cityPages.find((entry) => entry.slug === slug);
  if (!city) return null;

  return {
    city,
    providers: directory.providers.filter((provider) => provider.citySlug === slug),
    otherCities: directory.cityPages.filter((entry) => entry.slug !== slug),
  };
}

/** Sitemap paths of the city pages; empty when the directory cannot be read. */
export async function getHizmetRehberiCitySitemapPaths(): Promise<string[]> {
  const { directory } = await getProviderDirectorySafe();
  return directory.cityPages.map((city) => `/hizmet-rehberi/${city.slug}`);
}
