/**
 * Almanya 2027 Resmî Tatilleri (Bundesländer'e göre)
 *
 * Kaynak: ADAC, "Feiertage und Brückentage 2027" (Bundesland'a göre liste),
 * https://www.adac.de/news/reise-feiertage-brueckentage-2027/ (kontrol: 2026-12-30).
 * Paskalya 28 Mart 2027; Kutsal Cuma (-2), Göğe Yükseliş (+39), Pentekost (+49/+50)
 * ve Fronleichnam (+60) bu tarihten hesaplanır ve ADAC listesiyle aynıdır.
 * Eyaletin yalnızca bir kısmında geçerli günler (Bayern'de Mariä Himmelfahrt,
 * Augsburg'da Friedensfest, Sachsen/Thüringen'in bazı belediyelerinde Fronleichnam)
 * listeye alınmadı.
 */

import type { GermanHoliday } from './de-2026';

// Tüm eyaletlerde geçerli tatiller
export const DE_2027_NATIONAL: GermanHoliday[] = [
  { date: '2027-01-01', name: 'Yılbaşı', states: 'ALL', type: 'national' },
  { date: '2027-03-26', name: 'Kutsal Cuma', states: 'ALL', type: 'religious' },
  { date: '2027-03-29', name: 'Paskalya Pazartesi', states: 'ALL', type: 'religious' },
  { date: '2027-05-01', name: 'İşçi Bayramı', states: 'ALL', type: 'national' },
  { date: '2027-05-06', name: 'Hz. İsa\'nın Göğe Yükselişi', states: 'ALL', type: 'religious' },
  { date: '2027-05-17', name: 'Pentekost Pazartesi', states: 'ALL', type: 'religious' },
  { date: '2027-10-03', name: 'Almanya Birlik Günü', states: 'ALL', type: 'national' },
  { date: '2027-12-25', name: 'Noel (1. Gün)', states: 'ALL', type: 'religious' },
  { date: '2027-12-26', name: 'Noel (2. Gün)', states: 'ALL', type: 'religious' },
];

// Eyalete özel tatiller
export const DE_2027_STATE: GermanHoliday[] = [
  { date: '2027-01-06', name: 'Kutsal Üç Kral', states: ['BW', 'BY', 'ST'], type: 'religious' },
  { date: '2027-03-08', name: 'Kadınlar Günü', states: ['BE', 'MV'], type: 'national' },
  { date: '2027-03-28', name: 'Paskalya Pazar', states: ['BB'], type: 'religious' },
  { date: '2027-05-16', name: 'Pentekost Pazar', states: ['BB'], type: 'religious' },
  { date: '2027-05-27', name: 'Fronleichnam (Kutsal Beden Bayramı)', states: ['BW', 'BY', 'HE', 'NW', 'RP', 'SL'], type: 'religious' },
  { date: '2027-08-15', name: 'Meryem\'in Göğe Yükselişi', states: ['SL'], type: 'religious' },
  { date: '2027-09-20', name: 'Dünya Çocuk Günü', states: ['TH'], type: 'national' },
  { date: '2027-10-31', name: 'Reform Günü', states: ['BB', 'HB', 'HH', 'MV', 'NI', 'SH', 'SN', 'ST', 'TH'], type: 'religious' },
  { date: '2027-11-01', name: 'Tüm Azizler Günü', states: ['BW', 'BY', 'NW', 'RP', 'SL'], type: 'religious' },
  { date: '2027-11-17', name: 'Günah Çıkarma ve Dua Günü', states: ['SN'], type: 'religious' },
];

// Tüm tatiller (birleştirilmiş)
export const DE_2027_ALL = [...DE_2027_NATIONAL, ...DE_2027_STATE];

// Manuel tüyolar (Almanya 2027)
export const DE_2027_HOLIDAY_TIPS = [
  {
    title: 'Yılbaşı Hafta Sonu',
    description: '1 Ocak 2027 Cuma; Cumartesi ve Pazar ile birlikte izinsiz 3 günlük hafta sonu.',
    dates: ['2027-01-01', '2027-01-03'],
    efficiency: '3 gün tatil / 0 gün izin'
  },
  {
    title: 'Kadınlar Günü (Berlin, Mecklenburg-Vorpommern)',
    description: '8 Mart 2027 Pazartesi; Berlin ve Mecklenburg-Vorpommern\'de 6–8 Mart arası izinsiz 3 günlük hafta sonu.',
    dates: ['2027-03-06', '2027-03-08'],
    efficiency: '3 gün tatil / 0 gün izin'
  },
  {
    title: 'Paskalya Uzatması',
    description: 'Kutsal Cuma (26 Mart) ve Paskalya Pazartesi (29 Mart) tatil. 30 Mart–2 Nisan izin alırsanız 26 Mart–4 Nisan arası 10 günlük tatil yaparsınız.',
    dates: ['2027-03-26', '2027-04-04'],
    efficiency: '10 gün / 4 gün izin'
  },
  {
    title: '1 Mayıs Cumartesi',
    description: '1 Mayıs 2027 Cumartesi; hafta sonuna denk geldiği için ek tatil günü yok.',
    dates: ['2027-05-01'],
    efficiency: 'Hafta sonu'
  },
  {
    title: 'Hz. İsa\'nın Göğe Yükselişi Köprüsü',
    description: '6 Mayıs Perşembe. 7 Mayıs Cuma izin alırsanız 6–9 Mayıs arası 4 günlük tatil yaparsınız.',
    dates: ['2027-05-06', '2027-05-09'],
    efficiency: '4 gün / 1 gün izin'
  },
  {
    title: 'Pentekost Uzatması',
    description: '17 Mayıs Pazartesi tatil. 18–21 Mayıs izin alırsanız 15–23 Mayıs arası 9 günlük tatil yaparsınız.',
    dates: ['2027-05-15', '2027-05-23'],
    efficiency: '9 gün / 4 gün izin'
  },
  {
    title: 'Fronleichnam Köprüsü (BW, BY, HE, NW, RP, SL)',
    description: '27 Mayıs Perşembe. 28 Mayıs Cuma izin alırsanız 27–30 Mayıs arası 4 gün; Pentekost ile birleştirirseniz 15–30 Mayıs arası 16 gün tatil yaparsınız.',
    dates: ['2027-05-27', '2027-05-30'],
    efficiency: '4 gün / 1 gün izin (16 gün / 8 gün izin)'
  },
  {
    title: 'Ekim ve Kasım',
    description: '3 Ekim ve 31 Ekim 2027 Pazar. Tüm Azizler Günü (1 Kasım) Pazartesi olduğu için BW, BY, NW, RP ve SL\'de 30 Ekim–1 Kasım arası izinsiz 3 gün.',
    dates: ['2027-10-30', '2027-11-01'],
    efficiency: '3 gün / 0 gün izin'
  },
  {
    title: 'Noel & Yılbaşı',
    description: '25/26 Aralık Cumartesi/Pazar. 27–31 Aralık izin alırsanız 25 Aralık–2 Ocak 2028 arası 9 günlük tatil yaparsınız (1 Ocak 2028 Cumartesi).',
    dates: ['2027-12-25', '2027-12-31'],
    efficiency: '9 gün / 5 gün izin'
  },
];
