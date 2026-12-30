import { SectionHeader } from '@/components/site/SectionHeader';
import { Section } from '@/components/ui/Section';

interface CostRow {
  label: string;
  value: string;
}

// Monthly figures checked 2026-12-30 (sources in the section text):
// - WG room: WG-Gesucht / Moses Mendelssohn Institut, Wintersemester 2026/27: national average ~510 €
//   (warm), median Berlin 650 €, Hamburg 650 €, München 850 €.
//   https://www.wg-gesucht.de/presse/studentische-wohnkosten/wintersemester-2026-2027-wg-zimmer-mieten
// - Health: employee share of statutory KV + PV in 2027 = (14,6 % + 2,9 % avg. Zusatzbeitrag) / 2
//   + 1,8 % PV + 0,9 % childless surcharge = 11,45 % of 2.000–4.000 € gross (= lib/salary 2027 values).
//   https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/zusatzbeitragssatz-gkv-2027-festgelegt.html
// - Deutschlandticket: 63 € in 2026, 66,80 € from 1 January 2027 (Verkehrsministerkonferenz,
//   StMB Bayern press release 30.09.2026).
//   https://www.stmb.bayern.de/med/pressemitteilungen/pressearchiv/2026/115/index.php
// - Food and internet: unchanged estimates (Destatis household budget survey as orientation).
const COST_ROWS: CostRow[] = [
  { label: 'Kira (tek kişi, WG odası)', value: '€400 – €850' },
  { label: 'Sağlık sigortası (çalışan payı)', value: '€230 – €460' },
  { label: 'Yemek & market', value: '€200 – €350' },
  { label: 'Ulaşım (Deutschlandticket)', value: '€66,80' },
  { label: 'İnternet & telefon', value: '€30 – €50' },
];

// 400 + 230 + 200 + 66,80 + 30 = 926,80 and 850 + 460 + 350 + 66,80 + 50 = 1.776,80 (rounded).
const COST_TOTAL: CostRow = { label: 'Toplam (tahmini)', value: '€927 – €1.777' };

const SOURCES = [
  { label: 'Destatis', href: 'https://www.destatis.de' },
  {
    label: 'WG-Gesucht (kış dönemi 2026/27)',
    href: 'https://www.wg-gesucht.de/presse/studentische-wohnkosten/wintersemester-2026-2027-wg-zimmer-mieten',
  },
  {
    label: 'Deutschlandticket 2027',
    href: 'https://www.stmb.bayern.de/med/pressemitteilungen/pressearchiv/2026/115/index.php',
  },
  {
    label: 'Federal Sağlık Bakanlığı (ek prim 2027)',
    href: 'https://www.bundesgesundheitsministerium.de/presse/pressemitteilungen/zusatzbeitragssatz-gkv-2027-festgelegt.html',
  },
];

// brand-800 (not 700): these links sit on the band surface, where brand-700 is 4.26:1.
const SOURCE_LINK_CLASS = 'text-brand-800 underline underline-offset-4 transition-colors hover:text-ink';

/** Monthly cost estimate: text left, table in a featured card right. */
export function HomeCostSection() {
  return (
    <Section tone="band" aria-labelledby="home-cost-title">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-[38px]">
        <SectionHeader
          id="home-cost-title"
          title="Almanya'da Yaşam Maliyeti Ne Kadar?"
          description={
            <>
              2027 yılı itibarıyla Almanya&apos;da tek kişi için tahmini aylık temel gider kalemleri aşağıdadır.
              Şehir ve yaşam tarzına göre değişir: bir WG odasının ortalama kirası yaklaşık €510; Berlin ve Hamburg&apos;da
              €650, Münih&apos;te €850 civarındadır. Sağlık sigortası satırı, 2.000 – 4.000 € brüt maaş alan çocuksuz bir
              çalışanın yasal sağlık ve bakım sigortası payıdır (%11,45). Son kontrol: Aralık 2026. Kaynaklar:{' '}
              {SOURCES.map((source, index) => (
                <span key={source.href}>
                  {index > 0 && ', '}
                  <a href={source.href} target="_blank" rel="noopener noreferrer" className={SOURCE_LINK_CLASS}>
                    {source.label}
                  </a>
                </span>
              ))}
              .
            </>
          }
        />
        <div className="overflow-hidden rounded-card border border-line bg-white shadow-float">
          <table className="w-full text-left text-sm md:text-base">
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="px-5 py-3.5 font-semibold text-ink">Kalem</th>
                <th scope="col" className="px-5 py-3.5 text-right font-semibold text-ink">Tahmini Aylık Maliyet</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {COST_ROWS.map((row) => (
                <tr key={row.label}>
                  <td className="px-5 py-3.5 text-muted">{row.label}</td>
                  <td className="whitespace-nowrap px-5 py-3.5 text-right text-ink">{row.value}</td>
                </tr>
              ))}
              <tr className="bg-brand-50 font-bold">
                <td className="px-5 py-3.5 text-ink">{COST_TOTAL.label}</td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right text-brand-700">{COST_TOTAL.value}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Section>
  );
}
