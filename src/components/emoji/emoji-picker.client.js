import { Picker } from 'emoji-mart';
import data from '@emoji-mart/data/sets/15/native.json';
import es from '@emoji-mart/data/i18n/es.json';
import zh from '@emoji-mart/data/i18n/zh.json';
import { labelLanguageOf } from '../app-engine/defaults/label-locale';

// emoji-mart, with its data set bundled here rather than fetched. The runtime never reaches the
// network for emoji: `data` is the native set (no sprite sheets, no images - the system emoji font
// draws every glyph), and the Spanish and Simplified Chinese copy ship alongside it. Apps get this
// through the SDK like every other shared dependency instead of importing emoji-mart themselves.
const TRANSLATIONS = { es, zh };

// The vanilla `Picker` is a custom element, so it is framework-agnostic and carries no React peer.
// Callers append the returned node and remove it on teardown. `locale` is any tag of a shipped
// language ("es", "zh-CN"); emoji-mart is given its language subtag.
export const createEmojiPicker = ({ locale, ...options } = {}) => {
  const language = labelLanguageOf(locale);

  return new Picker({
    data,
    ...(TRANSLATIONS[language] ? { i18n: TRANSLATIONS[language], locale: language } : {}),
    ...options,
  });
};

export const EMOJI_DATA = data;
