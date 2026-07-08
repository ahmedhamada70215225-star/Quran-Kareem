import { Ayah, AudioEdition, SurahMeta } from "../types";

const BASE_URL = "https://api.alquran.cloud/v1";
// المصدر الرسمي البديل لملفات الصوت (يُستخدم كنسخة احتياطية إن لم يتوفر الاتصال بواجهة alquran.cloud)
const CDN_BASE = "https://cdn.islamic.network/quran/audio-surah";

// مرشحو معرّف "قارئ المنشاوي" على alquran.cloud (تُكتشف تلقائيًا عند أول تشغيل
// حتى لا يتعطل التطبيق إذا تغيّر الاسم الدقيق للمعرّف في الواجهة)
const MINSHAWI_CANDIDATES = ["ar.minshawi", "ar.minshawimujawwad"];

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`فشل الطلب (${res.status}): ${url}`);
  }
  const json = await res.json();
  if (json.code && json.code !== 200) {
    throw new Error(json.status || "استجابة غير متوقعة من الخادم");
  }
  return json.data as T;
}

/** يجلب قائمة السور الـ 114 مع بياناتها الوصفية */
export async function fetchSurahList(): Promise<SurahMeta[]> {
  const data = await fetchJson<any[]>(`${BASE_URL}/surah`);
  return data.map((s) => ({
    number: s.number,
    name: s.name,
    englishName: s.englishName,
    englishNameTranslation: s.englishNameTranslation,
    numberOfAyahs: s.numberOfAyahs,
    revelationType: s.revelationType,
  }));
}

/** يجلب نص آيات سورة معينة بالرسم العثماني */
export async function fetchSurahText(surahNumber: number): Promise<Ayah[]> {
  const data = await fetchJson<any>(`${BASE_URL}/surah/${surahNumber}/quran-uthmani`);
  return data.ayahs.map((a: any) => ({
    number: a.number,
    numberInSurah: a.numberInSurah,
    surahNumber,
    text: a.text,
    juz: a.juz,
    page: a.page,
    sajda: !!a.sajda,
  }));
}

/** يجلب نص القرآن كاملاً (كل السور) دفعة واحدة لتخزينه محليًا والعمل بدون نت لاحقًا */
export async function fetchFullQuranText(): Promise<Ayah[]> {
  const data = await fetchJson<any>(`${BASE_URL}/quran/quran-uthmani`);
  const ayahs: Ayah[] = [];
  for (const surah of data.surahs) {
    for (const a of surah.ayahs) {
      ayahs.push({
        number: a.number,
        numberInSurah: a.numberInSurah,
        surahNumber: surah.number,
        text: a.text,
        juz: a.juz,
        page: a.page,
        sajda: !!a.sajda,
      });
    }
  }
  return ayahs;
}

/** يكتشف معرّف قارئ المنشاوي الصحيح من قائمة الإصدارات الصوتية الحيّة */
export async function resolveMinshawiEdition(): Promise<AudioEdition> {
  try {
    const editions = await fetchJson<any[]>(`${BASE_URL}/edition/format/audio`);
    const found = editions.find((e) =>
      MINSHAWI_CANDIDATES.includes(e.identifier)
    );
    if (found) {
      return {
        identifier: found.identifier,
        name: found.name,
        englishName: found.englishName,
      };
    }
    // كحل بديل: ابحث عن أي إصدار يحتوي "minshawi" في المعرّف
    const fuzzy = editions.find((e) =>
      e.identifier.toLowerCase().includes("minshawi")
    );
    if (fuzzy) {
      return {
        identifier: fuzzy.identifier,
        name: fuzzy.name,
        englishName: fuzzy.englishName,
      };
    }
  } catch (e) {
    // لا اتصال بالإنترنت أو تعذّر الجلب — استخدم القيمة الافتراضية المعروفة
  }
  return {
    identifier: MINSHAWI_CANDIDATES[0],
    name: "محمد صديق المنشاوي (مرتل)",
    englishName: "Minshawi Murattal",
  };
}

/** رابط بث/تنزيل تلاوة آية واحدة بصوت القارئ المحدد */
export function ayahAudioUrl(
  ayahGlobalNumber: number,
  editionIdentifier: string,
  bitrate: 128 | 64 | 192 = 128
): string {
  return `https://cdn.islamic.network/quran/audio/${bitrate}/${editionIdentifier}/${ayahGlobalNumber}.mp3`;
}

/** رابط بث/تنزيل السورة كاملة كملف صوتي واحد بصوت القارئ المحدد */
export function surahAudioUrl(
  surahNumber: number,
  editionIdentifier: string,
  bitrate: 128 | 64 | 192 = 128
): string {
  return `${CDN_BASE}/${bitrate}/${editionIdentifier}/${surahNumber}.mp3`;
}
