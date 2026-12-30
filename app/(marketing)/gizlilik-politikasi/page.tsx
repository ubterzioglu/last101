import Link from 'next/link';
import { createMetadata } from '@/lib/seo/metadata';
import { LegalPage, LegalSection } from '@/components/layout/LegalPage';

export const metadata = createMetadata({
  title: 'Gizlilik Politikası',
  description:
    'almanya101 gizlilik politikası: hangi verileri topladığımız, nasıl kullandığımız, ne kadar sakladığımız ve kullanıcı haklarınız hakkında bilgi.',
  path: '/gizlilik-politikasi',
});

export default function GizlilikPolitikasiPage() {
  return (
    <LegalPage
      title="Gizlilik Politikası"
      description="Kişisel verilerinizin gizliliği bizim için önemlidir. Bu politika, almanya101’i kullanırken hangi verilerin işlendiğini ve haklarınızı açıklar."
      lastUpdated="30 Aralık 2026"
    >
      <LegalSection heading="1. Veri Sorumlusu">
        <p>
          Bu platform aşağıdaki veri sorumlusu tarafından işletilmektedir:
        </p>
        <address>
          Umut Barış Terzioğlu
          <br />
          Gutenbergstraße 28
          <br />
          44139 Dortmund, Almanya
          <br />
          <a href="mailto:info@almanya101.de">
            info@almanya101.de
          </a>
        </address>
        <p>
          Gizlilikle ilgili her türlü soru ve talebiniz için yukarıdaki e-posta
          adresinden bize ulaşabilirsiniz.
        </p>
      </LegalSection>

      <LegalSection heading="2. Hangi Verileri Topluyoruz?">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>İletişim bilgileri:</strong> Bize
            yazdığınızda paylaştığınız e-posta adresi ve mesaj içeriği.
          </li>
          <li>
            <strong>Hesap bilgileri:</strong> Üyelik
            (devuser) hesabı oluşturduğunuzda sağladığınız profil bilgileri.
          </li>
          <li>
            <strong>Kullanım verileri:</strong> Çerez kullanmayan
            GoatCounter ile kişisel veri içermeyen sayfa görüntüleme sayıları;
            yalnızca açık izninizle yüklenen Google Analytics ve Microsoft
            Clarity aracılığıyla toplanan sayfa kullanımı istatistikleri. İzin
            vermezseniz bu iki aracın verileri toplanmaz.
          </li>
          <li>
            <strong>Çerezler:</strong> Oturum yönetimi
            için zorunlu teknik çerezler; analitik çerezler ise yalnızca izin
            verdikten sonra saklanır.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="3. Verileri Neden İşliyoruz?">
        <p>
          Verilerinizi yalnızca hizmeti sunmak, taleplerinize yanıt vermek,
          platformu geliştirmek ve yasal yükümlülüklerimizi yerine getirmek için
          işleriz. Verilerinizi pazarlama amacıyla üçüncü taraflara satmayız.
        </p>
      </LegalSection>

      <LegalSection heading="4. Verilerin Saklanması ve Güvenliği">
        <p>
          Kişisel verileriniz, işlenme amacının gerektirdiği süre boyunca veya
          yasal saklama süreleri kadar saklanır. Verileriniz, makul teknik ve
          idari güvenlik önlemleriyle korunur.
        </p>
      </LegalSection>

      <LegalSection heading="5. Haklarınız">
        <p>
          Kişisel verilerinize erişme, düzeltme, silme, işlemeyi kısıtlama ve
          taşınabilirlik haklarına sahipsiniz. Haklarınızı kullanmak için bizimle
          iletişime geçebilirsiniz. Ayrıntılar için{' '}
          <Link href="/kvkk-gdpr-ccpa">
            KVKK / GDPR / CCPA
          </Link>{' '}
          sayfamıza bakabilirsiniz.
        </p>
      </LegalSection>

      <LegalSection heading="6. Çerezler ve Analitik İzniniz">
        <p>
          Analitik çerezler ve izleme betikleri yalnızca açık izninizle
          yüklenir; izninizi her sayfanın alt bilgisindeki “Çerez tercihleri”
          bağlantısından dilediğiniz zaman geri alabilirsiniz. Çerez kullanımımız
          hakkında ayrıntılı bilgi için{' '}
          <Link href="/cerez-politikasi">
            Çerez Politikası
          </Link>{' '}
          sayfamızı inceleyebilirsiniz.
        </p>
      </LegalSection>

      <LegalSection heading="7. Değişiklikler">
        <p>
          Bu gizlilik politikasını zaman zaman güncelleyebiliriz. Güncellemeler bu
          sayfada yayımlandığı andan itibaren geçerli olur.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
