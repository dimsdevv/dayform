import { translations } from './translations';

export function getTranslator(locale = 'id') {
  const dict = translations[locale] ?? translations.id;

  return function t(key) {
    const parts = key.split('.');
    let current = dict;
    for (const part of parts) {
      if (current && Object.prototype.hasOwnProperty.call(current, part)) {
        current = current[part];
      } else {
        return key;
      }
    }
    return typeof current === 'string' ? current : key;
  };
}
