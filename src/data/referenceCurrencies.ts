/** Справочник валют для экрана «Валюты» (не хранится в БД). */
export type ReferenceCurrency = { code: string; nameRu: string; symbol?: string };

export const REFERENCE_CURRENCIES: ReferenceCurrency[] = [
  { code: 'KZT', nameRu: 'Тенге', symbol: '₸' },
  { code: 'USD', nameRu: 'Доллар США', symbol: '$' },
  { code: 'EUR', nameRu: 'Евро', symbol: '€' },
  { code: 'RUB', nameRu: 'Российский рубль', symbol: '₽' },
  { code: 'GBP', nameRu: 'Фунт стерлингов', symbol: '£' },
  { code: 'CNY', nameRu: 'Юань', symbol: '¥' },
  { code: 'JPY', nameRu: 'Иена', symbol: '¥' },
  { code: 'BYN', nameRu: 'Белорусский рубль' },
  { code: 'UAH', nameRu: 'Гривна', symbol: '₴' },
  { code: 'PLN', nameRu: 'Злотый', symbol: 'zł' },
  { code: 'INR', nameRu: 'Рупия', symbol: '₹' },
];
