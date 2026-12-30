import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

/**
 * Admin guard smoke, generated from the file system.
 *
 * Every route handler under app/api whose path is an admin or corner/author
 * panel endpoint must refuse anonymous calls. The list is discovered at test
 * time, so a new admin route is covered without editing this file.
 */

const API_ROOT = path.join(process.cwd(), 'app', 'api');
const METHODS = ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'] as const;
type Method = (typeof METHODS)[number];

// Login/session endpoints are intentionally reachable without a session:
// GET reports `{ authenticated: false }`, DELETE clears a cookie, POST logs in.
const PUBLIC_BY_DESIGN = new Set(['/api/admin/session', '/api/corner-author-verify']);

const PROTECTED = /(^|\/)(admin($|\/|-)|[a-z-]*-admin-|corner-admin-|corner-author-)/;

const SAMPLE_ID = '00000000-0000-4000-8000-000000000000';

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full);
    return entry.name === 'route.ts' ? [full] : [];
  });
}

function toUrlPath(file: string): string {
  const relative = path.relative(API_ROOT, path.dirname(file)).split(path.sep).join('/');
  return `/api/${relative}`.replace(/\[[^\]]+\]/g, SAMPLE_ID);
}

function exportedMethods(file: string): Method[] {
  const source = fs.readFileSync(file, 'utf8');
  return METHODS.filter((method) =>
    new RegExp(`export\\s+(async\\s+)?(function|const)\\s+${method}\\b|export\\s*\\{[^}]*\\b${method}\\b`).test(source)
  );
}

const targets = walk(API_ROOT)
  .map((file) => ({ file, urlPath: toUrlPath(file) }))
  .filter(({ urlPath }) => PROTECTED.test(urlPath.slice('/api/'.length)) && !PUBLIC_BY_DESIGN.has(urlPath))
  .flatMap(({ file, urlPath }) => exportedMethods(file).map((method) => ({ method, urlPath })));

test('admin route discovery finds the admin API surface', () => {
  expect(targets.length).toBeGreaterThan(20);
});

for (const { method, urlPath } of targets) {
  test(`anon ${method} ${urlPath} is not authorized`, async ({ request }) => {
    const response = await request.fetch(urlPath, {
      method,
      data: method === 'GET' || method === 'DELETE' ? undefined : {},
      failOnStatusCode: false,
    });

    // Core invariant: an unauthenticated admin call must never succeed.
    // 401/403 is the normal answer; 400/404/405/429/503 are also "denied".
    const status = response.status();
    expect(status, `${method} ${urlPath} returned ${status}`).toBeGreaterThanOrEqual(400);
  });
}
