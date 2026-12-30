import { Container } from '@/components/ui/Container';
import { Button } from '@/components/ui/Button';
import { getToolUser } from '@/lib/tools/access';
import { buildLoginHref, buildRegisterHref } from '@/lib/utils/safe-next';

function LoginCtaCard({ toolPath }: { toolPath: string }) {
  return (
    <div className="rounded-card border border-line bg-white p-6 shadow-float md:p-7">
      <h2 className="text-[19px] font-extrabold leading-snug tracking-[-0.02em] text-ink">
        Hesaplayıcıyı açmak için ücretsiz giriş yap
      </h2>
      <p className="mt-2 max-w-3xl leading-relaxed text-muted">
        Bu sayfadaki tanıtım, kaynaklar ve sıkça sorulan sorular herkese açıktır. Hesaplayıcıyı kullanmak
        için ücretsiz hesabınla giriş yapman ya da üye olman yeterli. Girdiğin bilgiler tarayıcında
        hesaplanır; kullanıcı verileri saklanmaz.
      </p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        <Button href={buildRegisterHref(toolPath)}>Ücretsiz üye ol</Button>
        <Button href={buildLoginHref(toolPath)} variant="outline">
          Giriş yap
        </Button>
      </div>
    </div>
  );
}

export interface SimpleToolIntroProps {
  title: string;
  description: string;
  highlights: string[];
  toolPath: string;
}

/**
 * Server-rendered intro for anonymous visitors of a calculator: what the
 * tool does, its scope and limits, and the free login it needs. The page's
 * H1 comes from the ToolHero above.
 */
export function SimpleToolIntro({ title, description, highlights, toolPath }: SimpleToolIntroProps) {
  return (
    <Container className="py-10 md:py-12">
      <div className="space-y-6">
        <LoginCtaCard toolPath={toolPath} />

        <section aria-label={`${title} kapsamı`} className="rounded-card bg-band p-6 md:p-7">
          <h2 className="text-[19px] font-extrabold leading-snug tracking-[-0.02em] text-ink">
            Bu araç sana ne sunar?
          </h2>
          <p className="mt-2 max-w-3xl leading-relaxed text-muted">{description}</p>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {highlights.map((item) => (
              <li key={item} className="flex gap-3 py-3 leading-relaxed text-ink">
                <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-line pt-6">
          <h2 className="text-sm font-bold text-ink">Sınırlar ve yasal not</h2>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted">
            Bu sayfadaki tanıtım içeriği genel bilgilendirme amaçlıdır ve hukuki, mali veya resmî
            danışmanlık yerine geçmez. Güncel ve bağlayıcı bilgi için ilgili resmî kurumların
            kaynaklarını kullan.
          </p>
        </section>
      </div>
    </Container>
  );
}

/**
 * Login gate for calculators: signed-in visitors get the tool (children),
 * everyone else the server-rendered intro. Not an authorisation check; APIs
 * that handle personal data do their own.
 */
export async function ToolAccessGate({
  intro,
  children,
}: {
  intro: SimpleToolIntroProps;
  children: React.ReactNode;
}) {
  const user = await getToolUser();

  if (user) {
    return <>{children}</>;
  }

  return <SimpleToolIntro {...intro} />;
}
