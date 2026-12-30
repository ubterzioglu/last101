import { NextRequest, NextResponse } from 'next/server';
import { hitRateLimit, PUBLIC_WRITE_LIMITS } from '@/lib/security/rate-limit';

// CSP ihlal raporlarını toplar (eski `report-uri` ve yeni Reporting API biçimleri).
// Raporlar yalnızca sunucu loguna yazılır; yanıt her zaman 204'tür.
const MAX_BODY_BYTES = 16 * 1024;

interface CspReportFields {
  'document-uri'?: string;
  documentURL?: string;
  'violated-directive'?: string;
  effectiveDirective?: string;
  'blocked-uri'?: string;
  blockedURL?: string;
  'source-file'?: string;
  sourceFile?: string;
}

function summarize(report: CspReportFields) {
  const trim = (value: unknown) => (typeof value === 'string' ? value.slice(0, 300) : undefined);
  return {
    document: trim(report['document-uri'] ?? report.documentURL),
    directive: trim(report['violated-directive'] ?? report.effectiveDirective),
    blocked: trim(report['blocked-uri'] ?? report.blockedURL),
    source: trim(report['source-file'] ?? report.sourceFile),
  };
}

export async function POST(request: NextRequest) {
  const limit = await hitRateLimit(request.headers, PUBLIC_WRITE_LIMITS.cspReport);
  if (!limit.allowed) return new NextResponse(null, { status: 204 });

  const length = Number(request.headers.get('content-length') || 0);
  if (length > MAX_BODY_BYTES) return new NextResponse(null, { status: 204 });

  try {
    const text = (await request.text()).slice(0, MAX_BODY_BYTES);
    const parsed: unknown = JSON.parse(text);
    const entries = Array.isArray(parsed) ? parsed : [parsed];
    for (const entry of entries.slice(0, 10)) {
      const record = entry as { 'csp-report'?: CspReportFields; body?: CspReportFields; type?: string };
      const report = record['csp-report'] ?? record.body;
      if (report) console.warn('[csp-violation]', JSON.stringify(summarize(report)));
    }
  } catch {
    // Bozuk rapor: yok say.
  }
  return new NextResponse(null, { status: 204 });
}
