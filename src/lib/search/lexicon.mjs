// Words that name a kind of content ("ملف قنوات", "dump file"). They steer ranking or select the kind; they are never required in the text.
import { normalize } from './normalize.mjs';
const KIND_WORDS = {
  firmware: 'سوفت سوفتوير سوفتات سوفتوير firmware software soft sw تحديث تحديثات update updates',
  channelfile: 'قنوات channels channel-list ترتيب',
  boot: 'boot بوت bootloader لودر',
  dump: 'dump دمب دامب فلاشه backup',
  recovery: 'recovery ريكفري استعاده rescue',
  tool: 'tool tools اداه ادوات برنامج برامج programmer',
  receiver: 'receiver receivers رسيفر ريسيفر رسيفرات ريسيفرات جهاز اجهزه',
  tutorial: 'شرح شروحات دروس درس tutorial tutorials guide',
  troubleshooting: 'عطل اعطال مشكله مشاكل problem problems fault faults error',
};
export const STOP_WORDS = new Set(normalize('ملف ملفات file files version اصدار نسخه رقم نسخة the a of for ل في من على').split(' '));
export const KIND_BY_WORD = new Map();
for (const [kind, words] of Object.entries(KIND_WORDS)) for (const w of normalize(words).split(' ')) { if (!KIND_BY_WORD.has(w)) KIND_BY_WORD.set(w, []); KIND_BY_WORD.get(w).push(kind); }
KIND_BY_WORD.get('قنوات').push('tvchannel');
