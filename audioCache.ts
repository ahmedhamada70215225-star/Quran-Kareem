import * as FileSystem from "expo-file-system";
import { ayahAudioUrl } from "../api/quran";

const AUDIO_DIR = `${FileSystem.documentDirectory}audio/`;

async function ensureDir() {
  const info = await FileSystem.getInfoAsync(AUDIO_DIR);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(AUDIO_DIR, { intermediates: true });
  }
}

function localPathFor(editionIdentifier: string, ayahGlobalNumber: number) {
  return `${AUDIO_DIR}${editionIdentifier}_${ayahGlobalNumber}.mp3`;
}

/** يتحقق هل الآية محمّلة محليًا مسبقًا (متاحة بدون نت) */
export async function isAyahCached(
  editionIdentifier: string,
  ayahGlobalNumber: number
): Promise<boolean> {
  const info = await FileSystem.getInfoAsync(
    localPathFor(editionIdentifier, ayahGlobalNumber)
  );
  return info.exists;
}

/**
 * يرجع مسار الملف الصالح للتشغيل: المسار المحلي إن كان محمّلاً،
 * وإلا رابط البث المباشر من الشبكة (يتطلب اتصالاً بالإنترنت)
 */
export async function resolvePlayableUri(
  editionIdentifier: string,
  ayahGlobalNumber: number
): Promise<{ uri: string; isLocal: boolean }> {
  const local = localPathFor(editionIdentifier, ayahGlobalNumber);
  const info = await FileSystem.getInfoAsync(local);
  if (info.exists) {
    return { uri: local, isLocal: true };
  }
  return {
    uri: ayahAudioUrl(ayahGlobalNumber, editionIdentifier),
    isLocal: false,
  };
}

/** يُنزّل تلاوة آية واحدة ويخزّنها محليًا مع تقرير تقدّم التنزيل */
export async function downloadAyah(
  editionIdentifier: string,
  ayahGlobalNumber: number,
  onProgress?: (ratio: number) => void
): Promise<string> {
  await ensureDir();
  const dest = localPathFor(editionIdentifier, ayahGlobalNumber);
  const already = await FileSystem.getInfoAsync(dest);
  if (already.exists) return dest;

  const url = ayahAudioUrl(ayahGlobalNumber, editionIdentifier);
  const downloadResumable = FileSystem.createDownloadResumable(
    url,
    dest,
    {},
    (progress) => {
      if (onProgress && progress.totalBytesExpectedToWrite > 0) {
        onProgress(
          progress.totalBytesWritten / progress.totalBytesExpectedToWrite
        );
      }
    }
  );
  const result = await downloadResumable.downloadAsync();
  if (!result) throw new Error("تعذّر إكمال التنزيل");
  return result.uri;
}

/** يُنزّل جميع آيات سورة معينة تباعًا (للاستماع الكامل بدون نت لاحقًا) */
export async function downloadSurah(
  editionIdentifier: string,
  ayahGlobalNumbers: number[],
  onAyahDone?: (doneCount: number, total: number) => void
): Promise<void> {
  for (let i = 0; i < ayahGlobalNumbers.length; i++) {
    await downloadAyah(editionIdentifier, ayahGlobalNumbers[i]);
    onAyahDone?.(i + 1, ayahGlobalNumbers.length);
  }
}

/** يحسب المساحة التي تشغلها الملفات الصوتية المحمّلة */
export async function getCacheSizeBytes(): Promise<number> {
  await ensureDir();
  const files = await FileSystem.readDirectoryAsync(AUDIO_DIR);
  let total = 0;
  for (const f of files) {
    const info = await FileSystem.getInfoAsync(`${AUDIO_DIR}${f}`);
    if (info.exists && !info.isDirectory) total += info.size ?? 0;
  }
  return total;
}

/** يمسح كل الصوتيات المحمّلة لتفريغ المساحة */
export async function clearAudioCache(): Promise<void> {
  await FileSystem.deleteAsync(AUDIO_DIR, { idempotent: true });
  await ensureDir();
}
