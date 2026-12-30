import Link from 'next/link';
import { LegalPage, LegalSection } from '@/components/layout/LegalPage';
import { createMetadata } from '@/lib/seo/metadata';

const PATH = '/yayin-ilkeleri';

export const metadata = createMetadata({
  title: 'Yayın İlkeleri: Kaynaklar, Editör İncelemesi ve Düzeltmeler',
  description:
    'almanya101 içeriklerini nasıl hazırlar: hangi kaynaklara dayanır, haberleri nasıl inceler, yapay zekâyı nerede kullanır ve hataları nasıl düzeltir.',
  path: PATH,
});

export const revalidate = 86400;

export default function YayinIlkeleriPage() {
  return (
    <LegalPage
      eyebrow="Editör ekibi"
      title="Yayın İlkeleri"
      description="Rehberleri, haberleri ve araçları nasıl hazırladığımızı, hangi kaynaklara dayandığımızı ve bir hata bulduğunda ne olduğunu burada açıkça anlatıyoruz."
      lastUpdated="30 Aralık 2026"
      showDisclaimer={false}
    >
      <LegalSection heading="Biz kimiz?">
        <p>
          almanya101, Almanya&apos;ya taşınmayı planlayan veya burada yaşayan Türkler için hazırlanan Türkçe
          bir bilgi platformudur. İçerikleri almanya101 editör ekibi hazırlar ve günceller; köşe yazıları ise
          yazarlarının kendi adıyla yayınlanır. Ekibi <Link href="/hakkimizda">Hakkımızda</Link> sayfasında,
          yasal sorumluluk bilgilerini <Link href="/impressum">Impressum</Link> sayfasında bulabilirsin.
        </p>
      </LegalSection>

      <LegalSection heading="Hangi kaynaklara dayanıyoruz?">
        <ul>
          <li>
            Vize, oturum, vergi, sosyal güvenlik ve çalışma konularında önce resmî kaynaklara bakarız: Federal
            Göç ve Mülteci Dairesi (BAMF), Federal İş Ajansı (Bundesagentur für Arbeit), Dışişleri Bakanlığı
            (Auswärtiges Amt), Make it in Germany ile eyalet ve belediye siteleri.
          </li>
          <li>
            Maaş sınırları, vergi dilimleri ve ücretler gibi yıla bağlı rakamları hangi yıla ait olduklarıyla
            birlikte veririz.
          </li>
          <li>Her sayfada yayın veya son güncelleme tarihini görünür biçimde gösteririz.</li>
          <li>
            Kendi deneyimimizi aktardığımız yerlerde bunun kişisel bir deneyim olduğunu, resmî bilgi olmadığını
            belirtiriz.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="Haberler nasıl hazırlanır?">
        <ul>
          <li>
            Haber adayları, kamuya açık haber akışlarından (RSS ve benzeri kaynaklar) otomatik olarak toplanır.
          </li>
          <li>
            Her aday, bir editör tarafından incelenmeden yayınlanmaz. Editör, haberin Almanya&apos;daki Türkler
            için önemini, doğruluğunu ve özetin kaynağa uygunluğunu kontrol eder; uygun bulmadığı haberi yayınlamaz.
          </li>
          <li>
            Haberin orijinal kaynağını ve bağlantısını haber sayfasında belirtiriz. Kaynak metnin tamamını
            kopyalamayız; kısa bir Türkçe özet yayınlarız.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="Yapay zekâyı nerede kullanıyoruz?">
        <p>
          Haber adaylarının Türkçe başlık ve özet taslaklarını hazırlamak, haberleri kategorilere ayırmak ve
          hizmet rehberi için kamuya açık sayfalardaki iletişim bilgilerini düzenlemek için yapay zekâ
          araçlarından (Google Gemini) yararlanırız.
        </p>
        <p>
          Bu taslaklar yalnızca editörün işini hızlandırır. Yayına girecek metne ve bilgiye editör karar verir;
          yapay zekânın kaynakta olmayan bir bilgiyi eklemesine izin vermeyiz. Yine de bir hata gözden kaçabilir:
          fark edersen aşağıdaki yoldan bize bildir.
        </p>
      </LegalSection>

      <LegalSection heading="Araçlar ve hesaplayıcılar">
        <p>
          Maaş, vize, banka ve sigorta araçları genel kurallara dayanan tahminler ve yönlendirmeler sunar. Resmî
          bir hesaplama, hukuki görüş veya kişisel danışmanlık yerine geçmez. Önemli bir karar vermeden önce
          sonucu ilgili kurumun veya bir uzmanın bilgisiyle doğrula.
        </p>
      </LegalSection>

      <LegalSection heading="Hizmet rehberi">
        <p>
          <Link href="/hizmet-rehberi">Hizmet rehberindeki</Link> kayıtlar kullanıcı önerilerinden ve kamuya
          açık web sayfalarından derlenir. Her kayıt rehbere eklenmeden önce ekibimiz tarafından incelenir.
          Rehberde yer almak bir tavsiye veya kalite garantisi değildir; randevu almadan önce iletişim
          bilgilerini ve Türkçe hizmet verilip verilmediğini kendin de kontrol et.
        </p>
      </LegalSection>

      <LegalSection heading="Bağımsızlık ve köşe yazıları">
        <ul>
          <li>
            Bir içerik sponsorlu veya ücretli bir iş birliğinin parçasıysa bunu içeriğin başında açıkça
            belirtiriz.
          </li>
          <li>
            <Link href="/blog">Blog</Link> bölümündeki köşe yazıları yazarlarının kişisel görüşlerini yansıtır;
            almanya101&apos;in kurumsal görüşü değildir.
          </li>
        </ul>
      </LegalSection>

      <LegalSection heading="Hata bulursan">
        <p>
          Yanlış, eksik veya eskimiş bir bilgi gördüysen <Link href="/iletisim">iletişim sayfasından</Link> ya
          da <a href="mailto:info@almanya101.de">info@almanya101.de</a> adresinden bize yaz. Hangi sayfada ve
          hangi bilgide sorun olduğunu belirtmen işimizi hızlandırır.
        </p>
        <p>
          Her bildirimi inceleriz. Bilgi gerçekten hatalıysa düzeltir ve sayfanın güncelleme tarihini
          yenileriz; anlamı değiştiren düzeltmeleri sayfada ayrıca belirtiriz.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
