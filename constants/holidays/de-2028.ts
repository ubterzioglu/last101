/**
 * Almanya 2028 Resmî Tatilleri (Bundesländer'e göre)
 *
 * Kaynak: https://www.feiertage-deutschland.de/2028/ ve
 * https://www.kalenderpedia.de/feiertage/feiertage-2028.html (iki liste karşılaştırıldı, kontrol: 2027-01-02).
 * Paskalya 16 Nisan 2028; Kutsal Cuma (-2), Göğe Yükseliş (+39), Pentekost (+49/+50)
 * ve Fronleichnam (+60) bu tarihten hesaplanır ve iki listeyle aynıdır.
 * Berlin'de 17 Haziran 2028 (1953 DDR halk ayaklanmasının 75. yılı) bir defaya mahsus
 * resmî tatildir: Berlin Sonn- und Feiertagsgesetz değişikliği, Drucksache 19/1769,
 * https://parlament-berlin.de/adosservice/19/IIIPlen/vorgang/d19-1769.pdf (Cumartesi'ye denk gelir).
 * Eyaletin yalnızca bir kısmında geçerli günler (Bayern'de Mariä Himmelfahrt,
 * Augsburg'da Friedensfest, Sachsen/Thüringen'in bazı belediyelerinde Fronleichnam)
 * listeye alınmadı.
 */

import type { GermanHoliday } from './de-2026';

// Tüm eyaletlerde geçerli tatiller
export const DE_2028_NATIONAL: GermanHoliday[] = [
  { date: '2028-01-01', name: 'Yılbaşı', states: 'ALL', type: 'national' },
  { date: '2028-04-14', name: 'Kutsal Cuma', states: 'ALL', type: 'religious' },
  { date: '2028-04-17', name: 'Paskalya Pazartesi', states: 'ALL', type: 'religious' },
  { date: '2028-05-01', name: 'İşçi Bayramı', states: 'ALL', type: 'national' },
  { date: '2028-05-25', name: 'Hz. İsa\'nın Göğe Yükselişi', states: 'ALL', type: 'religious' },
  { date: '2028-06-05', name: 'Pentekost Pazartesi', states: 'ALL', type: 'religious' },
  { date: '2028-10-03', name: 'Almanya Birlik Günü', states: 'ALL', type: 'national' },
  { date: '2028-12-25', name: 'Noel (1. Gün)', states: 'ALL', type: 'religious' },
  { date: '2028-12-26', name: 'Noel (2. Gün)', states: 'ALL', type: 'religious' },
];

// Eyalete özel tatiller
export const DE_2028_STATE: GermanHoliday[] = [
  { date: '2028-01-06', name: 'Kutsal Üç Kral', states: ['BW', 'BY', 'ST'], type: 'religious' },
  { date: '2028-03-08', name: 'Kadınlar Günü', states: ['BE', 'MV'], type: 'national' },
  { date: '2028-04-16', name: 'Paskalya Pazar', states: ['BB'], type: 'religious' },
  { date: '2028-06-04', name: 'Pentekost Pazar', states: ['BB'], type: 'religious' },
  { date: '2028-06-15', name: 'Fronleichnam (Kutsal Beden Bayramı)', states: ['BW', 'BY', 'HE', 'NW', 'RP', 'SL'], type: 'religious' },
  { date: '2028-06-17', name: '1953 Halk Ayaklanmasının 75. Yılı (bir defaya mahsus)', states: ['BE'], type: 'national' },
  { date: '2028-08-15', name: 'Meryem\'in Göğe Yükselişi', states: ['SL'], type: 'religious' },
  { date: '2028-09-20', name: 'Dünya Çocuk Günü', states: ['TH'], type: 'national' },
  { date: '2028-10-31', name: 'Reform Günü', states: ['BB', 'HB', 'HH', 'MV', 'NI', 'SH', 'SN', 'ST', 'TH'], type: 'religious' },
  { date: '2028-11-01', name: 'Tüm Azizler Günü', states: ['BW', 'BY', 'NW', 'RP', 'SL'], type: 'religious' },
  { date: '2028-11-22', name: 'Günah Çıkarma ve Dua Günü', states: ['SN'], type: 'religious' },
];

// Tüm tatiller (birleştirilmiş)
export const DE_2028_ALL = [...DE_2028_NATIONAL, ...DE_2028_STATE];

// Manuel tüyolar (Almanya 2028)
export const DE_2028_HOLIDAY_TIPS = [
  {
    title: 'Kutsal Üç Kral Köprüsü (BW, BY, ST)',
    description: '6 Ocak 2028 Perşembe. 7 Ocak Cuma izin alırsanız 6–9 Ocak arası 4 günlük tatil yaparsınız. 1 Ocak Cumartesi olduğu için yılbaşı ek gün getirmez.',
    dates: ['2028-01-06', '2028-01-09'],
    efficiency: '4 gün / 1 gün izin'
  },
  {
    title: 'Kadınlar Günü (Berlin, Mecklenburg-Vorpommern)',
    description: '8 Mart 2028 Çarşamba. 9–10 Mart (Perşembe–Cuma) izin alırsanız 8–12 Mart arası 5 günlük tatil yaparsınız.',
    dates: ['2028-03-08', '2028-03-12'],
    efficiency: '5 gün / 2 gün izin'
  },
  {
    title: 'Paskalya Uzatması',
    description: 'Kutsal Cuma (14 Nisan) ve Paskalya Pazartesi (17 Nisan) tatil. 18–21 Nisan izin alırsanız 14–23 Nisan arası 10 günlük tatil yaparsınız.',
    dates: ['2028-04-14', '2028-04-23'],
    efficiency: '10 gün / 4 gün izin'
  },
  {
    title: '1 Mayıs Pazartesi',
    description: '1 Mayıs 2028 Pazartesi; 29 Nisan–1 Mayıs arası izinsiz 3 günlük hafta sonu.',
    dates: ['2028-04-29', '2028-05-01'],
    efficiency: '3 gün / 0 gün izin'
  },
  {
    title: 'Hz. İsa\'nın Göğe Yükselişi Köprüsü',
    description: '25 Mayıs Perşembe. 26 Mayıs Cuma izin alırsanız 25–28 Mayıs arası 4 günlük tatil yaparsınız.',
    dates: ['2028-05-25', '2028-05-28'],
    efficiency: '4 gün / 1 gün izin'
  },
  {
    title: 'Pentekost Uzatması',
    description: '5 Haziran Pazartesi tatil. 6–9 Haziran izin alırsanız 3–11 Haziran arası 9 günlük tatil yaparsınız.',
    dates: ['2028-06-03', '2028-06-11'],
    efficiency: '9 gün / 4 gün izin'
  },
  {
    title: 'Fronleichnam Köprüsü (BW, BY, HE, NW, RP, SL)',
    description: '15 Haziran Perşembe. 16 Haziran Cuma izin alırsanız 15–18 Haziran arası 4 günlük tatil yaparsınız.',
    dates: ['2028-06-15', '2028-06-18'],
    efficiency: '4 gün / 1 gün izin'
  },
  {
    title: 'Birlik Günü Köprüsü',
    description: '3 Ekim 2028 Salı. 2 Ekim Pazartesi izin alırsanız 30 Eylül–3 Ekim arası 4 günlük tatil yaparsınız.',
    dates: ['2028-09-30', '2028-10-03'],
    efficiency: '4 gün / 1 gün izin'
  },
  {
    title: 'Reform Günü Köprüsü (BB, HB, HH, MV, NI, SH, SN, ST, TH)',
    description: '31 Ekim 2028 Salı. 30 Ekim Pazartesi izin alırsanız 28–31 Ekim arası 4 günlük tatil yaparsınız.',
    dates: ['2028-10-28', '2028-10-31'],
    efficiency: '4 gün / 1 gün izin'
  },
  {
    title: 'Noel & Yılbaşı',
    description: '25/26 Aralık Pazartesi/Salı. 27–29 Aralık izin alırsanız 23 Aralık–1 Ocak 2029 arası 10 günlük tatil yaparsınız (1 Ocak 2029 Pazartesi).',
    dates: ['2028-12-23', '2028-12-29'],
    efficiency: '10 gün / 3 gün izin'
  },
];
