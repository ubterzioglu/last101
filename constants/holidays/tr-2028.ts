/**
 * Türkiye 2028 Resmî Tatilleri
 *
 * Kaynak: Diyanet İşleri Başkanlığı, "2028 Yılı Resmi Tatil Günleri",
 * https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=193 ve "2028 Dini Günler Listesi",
 * https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=185 (kontrol: 2027-01-02; iki sayfa aynı tarihleri verir).
 * Arefe ve 28 Ekim 13.00'ten itibaren yarım gün: 2429 sayılı Kanun,
 * https://vakithesaplama.diyanet.gov.tr/2429_kanun.php
 */

import type { Holiday } from './tr-2026';

export const TR_2028_HOLIDAYS: Holiday[] = [
  // Yılbaşı
  { date: '2028-01-01', name: 'Yılbaşı', weight: 1, type: 'national' },

  // Ramazan Bayramı
  { date: '2028-02-25', name: 'Ramazan Bayramı Arefesi', weight: 0.5, type: 'religious' },
  { date: '2028-02-26', name: 'Ramazan Bayramı (1. Gün)', weight: 1, type: 'religious' },
  { date: '2028-02-27', name: 'Ramazan Bayramı (2. Gün)', weight: 1, type: 'religious' },
  { date: '2028-02-28', name: 'Ramazan Bayramı (3. Gün)', weight: 1, type: 'religious' },

  // Ulusal Bayramlar
  { date: '2028-04-23', name: 'Ulusal Egemenlik ve Çocuk Bayramı', weight: 1, type: 'national' },
  { date: '2028-05-01', name: 'Emek ve Dayanışma Günü', weight: 1, type: 'national' },

  // Kurban Bayramı
  { date: '2028-05-04', name: 'Kurban Bayramı Arefesi', weight: 0.5, type: 'religious' },
  { date: '2028-05-05', name: 'Kurban Bayramı (1. Gün)', weight: 1, type: 'religious' },
  { date: '2028-05-06', name: 'Kurban Bayramı (2. Gün)', weight: 1, type: 'religious' },
  { date: '2028-05-07', name: 'Kurban Bayramı (3. Gün)', weight: 1, type: 'religious' },
  { date: '2028-05-08', name: 'Kurban Bayramı (4. Gün)', weight: 1, type: 'religious' },

  // Diğer Ulusal Bayramlar
  { date: '2028-05-19', name: 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı', weight: 1, type: 'national' },
  { date: '2028-07-15', name: 'Demokrasi ve Millî Birlik Günü', weight: 1, type: 'commemoration' },
  { date: '2028-08-30', name: 'Zafer Bayramı', weight: 1, type: 'national' },

  // Cumhuriyet Bayramı
  { date: '2028-10-28', name: 'Cumhuriyet Bayramı Arefesi', weight: 0.5, type: 'national' },
  { date: '2028-10-29', name: 'Cumhuriyet Bayramı', weight: 1, type: 'national' },
];

// Manuel tüyolar (Türkiye 2028)
export const TR_2028_HOLIDAY_TIPS = [
  {
    title: 'Ramazan Bayramı Uzatması',
    description: 'Arefe 25 Şubat Cuma (yarım gün), bayram 26–28 Şubat (Cumartesi–Pazartesi). 25 Şubat sabahı izinle 25–28 Şubat 4 gün; 29 Şubat–3 Mart (Salı–Cuma) da izin alırsan 25 Şubat–5 Mart arasında 10 günlük tatil yaparsın.',
    dates: ['2028-02-25', '2028-03-05'],
    efficiency: '10 gün tatil / 4,5 gün izin'
  },
  {
    title: '1 Mayıs ve Kurban Bayramı',
    description: '1 Mayıs Pazartesi tatil, Kurban Bayramı arefesi 4 Mayıs Perşembe, bayram 5–8 Mayıs (Cuma–Pazartesi). 2–3 Mayıs ve 4 Mayıs sabahı izin alırsan 29 Nisan–8 Mayıs arasında 10 günlük tatil yaparsın.',
    dates: ['2028-04-29', '2028-05-08'],
    efficiency: '10 gün tatil / 2,5 gün izin'
  },
  {
    title: 'Sadece Kurban Bayramı',
    description: '4 Mayıs Perşembe sabahı yarım gün izinle 4–8 Mayıs arasında 5 günlük tatil yaparsın.',
    dates: ['2028-05-04', '2028-05-08'],
    efficiency: '5 gün tatil / 0,5 gün izin'
  },
  {
    title: '19 Mayıs Hafta Sonu',
    description: '19 Mayıs 2028 Cuma; Cumartesi–Pazar ile birleşince izinsiz 3 günlük tatil.',
    dates: ['2028-05-19', '2028-05-21'],
    efficiency: '3 gün tatil / 0 gün izin'
  },
  {
    title: '30 Ağustos Köprüsü',
    description: '30 Ağustos 2028 Çarşamba. 31 Ağustos–1 Eylül (Perşembe–Cuma) izin alırsan 30 Ağustos–3 Eylül arasında 5 günlük tatil yaparsın.',
    dates: ['2028-08-30', '2028-09-03'],
    efficiency: '5 gün tatil / 2 gün izin'
  },
  {
    title: 'Hafta Sonuna Denk Gelenler',
    description: 'Yılbaşı (1 Ocak) ve 15 Temmuz Cumartesi, 23 Nisan Pazar; Cumhuriyet Bayramı arefesi 28 Ekim Cumartesi, 29 Ekim Pazar. Bu günler ek tatil getirmez.',
    dates: ['2028-01-01', '2028-10-29'],
    efficiency: 'Hafta sonu'
  },
];
