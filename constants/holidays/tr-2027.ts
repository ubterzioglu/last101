/**
 * Türkiye 2027 Resmî Tatilleri
 *
 * Kaynak: Diyanet İşleri Başkanlığı, "2027 Yılı Resmi Tatil Günleri",
 * https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=159 ve "2027 Yılı Dini Günler",
 * https://vakithesaplama.diyanet.gov.tr/icerik.php?icerik=154 (kontrol: 2026-12-30).
 * Arefe ve 28 Ekim 13.00'ten itibaren yarım gün: 2429 sayılı Kanun,
 * https://vakithesaplama.diyanet.gov.tr/2429_kanun.php
 *
 * 19 Mayıs 2027 hem Kurban Bayramı'nın 4. günü hem de Atatürk'ü Anma, Gençlik ve
 * Spor Bayramı'dır; listede iki kayıt vardır, hesaplamada gün bir kez sayılır.
 */

import type { Holiday } from './tr-2026';

export const TR_2027_HOLIDAYS: Holiday[] = [
  // Yılbaşı
  { date: '2027-01-01', name: 'Yılbaşı', weight: 1, type: 'national' },

  // Ramazan Bayramı
  { date: '2027-03-08', name: 'Ramazan Bayramı Arefesi', weight: 0.5, type: 'religious' },
  { date: '2027-03-09', name: 'Ramazan Bayramı (1. Gün)', weight: 1, type: 'religious' },
  { date: '2027-03-10', name: 'Ramazan Bayramı (2. Gün)', weight: 1, type: 'religious' },
  { date: '2027-03-11', name: 'Ramazan Bayramı (3. Gün)', weight: 1, type: 'religious' },

  // Ulusal Bayramlar
  { date: '2027-04-23', name: 'Ulusal Egemenlik ve Çocuk Bayramı', weight: 1, type: 'national' },
  { date: '2027-05-01', name: 'Emek ve Dayanışma Günü', weight: 1, type: 'national' },

  // Kurban Bayramı
  { date: '2027-05-15', name: 'Kurban Bayramı Arefesi', weight: 0.5, type: 'religious' },
  { date: '2027-05-16', name: 'Kurban Bayramı (1. Gün)', weight: 1, type: 'religious' },
  { date: '2027-05-17', name: 'Kurban Bayramı (2. Gün)', weight: 1, type: 'religious' },
  { date: '2027-05-18', name: 'Kurban Bayramı (3. Gün)', weight: 1, type: 'religious' },
  { date: '2027-05-19', name: 'Kurban Bayramı (4. Gün)', weight: 1, type: 'religious' },
  { date: '2027-05-19', name: 'Atatürk\'ü Anma, Gençlik ve Spor Bayramı', weight: 1, type: 'national' },

  // Diğer Ulusal Bayramlar
  { date: '2027-07-15', name: 'Demokrasi ve Millî Birlik Günü', weight: 1, type: 'commemoration' },
  { date: '2027-08-30', name: 'Zafer Bayramı', weight: 1, type: 'national' },

  // Cumhuriyet Bayramı
  { date: '2027-10-28', name: 'Cumhuriyet Bayramı Arefesi', weight: 0.5, type: 'national' },
  { date: '2027-10-29', name: 'Cumhuriyet Bayramı', weight: 1, type: 'national' },
];

// Manuel tüyolar (Türkiye 2027)
export const TR_2027_HOLIDAY_TIPS = [
  {
    title: 'Yılbaşı Hafta Sonu',
    description: '1 Ocak 2027 Cuma; Cumartesi–Pazar ile birleşince izinsiz 3 günlük tatil.',
    dates: ['2027-01-01', '2027-01-03'],
    efficiency: '3 gün tatil / 0 gün izin'
  },
  {
    title: 'Ramazan Bayramı Uzatması',
    description: 'Arefe 8 Mart Pazartesi (yarım gün), bayram 9–11 Mart (Salı–Perşembe). 8 Mart sabahı ve 12 Mart Cuma izin alırsan 6–14 Mart arasında 9 günlük tatil yaparsın.',
    dates: ['2027-03-06', '2027-03-14'],
    efficiency: '9 gün tatil / 1,5 gün izin'
  },
  {
    title: '23 Nisan Hafta Sonu',
    description: '23 Nisan 2027 Cuma; Cumartesi–Pazar ile birleşince izinsiz 3 günlük tatil.',
    dates: ['2027-04-23', '2027-04-25'],
    efficiency: '3 gün tatil / 0 gün izin'
  },
  {
    title: '1 Mayıs Cumartesi',
    description: '1 Mayıs 2027 Cumartesi; hafta sonuna denk geldiği için ek tatil günü yok.',
    dates: ['2027-05-01'],
    efficiency: 'Hafta sonu'
  },
  {
    title: 'Kurban Bayramı ve 19 Mayıs',
    description: 'Arefe 15 Mayıs Cumartesi, bayram 16–19 Mayıs (Pazar–Çarşamba); 19 Mayıs aynı zamanda Gençlik ve Spor Bayramı. 20–21 Mayıs (Perşembe–Cuma) izin alırsan 15–23 Mayıs arasında 9 günlük tatil yaparsın.',
    dates: ['2027-05-15', '2027-05-23'],
    efficiency: '9 gün tatil / 2 gün izin'
  },
  {
    title: '15 Temmuz Kaçamağı',
    description: '15 Temmuz 2027 Perşembe; 16 Temmuz Cuma izin alırsan Perşembe–Pazar 4 günlük tatil olur.',
    dates: ['2027-07-15', '2027-07-18'],
    efficiency: '4 gün tatil / 1 gün izin'
  },
  {
    title: '30 Ağustos Hafta Sonu',
    description: '30 Ağustos 2027 Pazartesi; 28–30 Ağustos arasında izinsiz 3 günlük tatil.',
    dates: ['2027-08-28', '2027-08-30'],
    efficiency: '3 gün tatil / 0 gün izin'
  },
  {
    title: 'Cumhuriyet Bayramı',
    description: '28 Ekim Perşembe 13.00\'ten itibaren arefe, 29 Ekim Cuma tatil. 28 Ekim sabahı yarım gün izinle 28–31 Ekim arasında 4 günlük tatil yaparsın.',
    dates: ['2027-10-28', '2027-10-31'],
    efficiency: '4 gün tatil / 0,5 gün izin'
  },
];
