import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import NetInfo from "@react-native-community/netinfo";
import {
  initDatabase,
  isTextSeeded,
  markTextSeeded,
  saveSurahList,
  saveAyahs,
  getSurahList,
} from "../storage/database";
import { loadSettings, saveSettings, DEFAULT_SETTINGS } from "../storage/settings";
import { fetchSurahList, fetchFullQuranText, resolveMinshawiEdition } from "../api/quran";
import { AppSettings, SurahMeta, AudioEdition } from "../types";

interface QuranContextValue {
  ready: boolean;
  isOnline: boolean;
  surahs: SurahMeta[];
  settings: AppSettings;
  reciter: AudioEdition;
  seedingProgress: string | null;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  retrySeed: () => Promise<void>;
}

const QuranContext = createContext<QuranContextValue | undefined>(undefined);

export function QuranProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [reciter, setReciter] = useState<AudioEdition>({
    identifier: DEFAULT_SETTINGS.reciterIdentifier,
    name: "محمد صديق المنشاوي (مرتل)",
    englishName: "Minshawi Murattal",
  });
  const [seedingProgress, setSeedingProgress] = useState<string | null>(null);

  const seedTextIfNeeded = useCallback(async () => {
    if (isTextSeeded()) {
      setSurahs(getSurahList());
      return;
    }
    const net = await NetInfo.fetch();
    if (!net.isConnected) {
      setSeedingProgress(
        "بحاجة إلى اتصال بالإنترنت مرة واحدة فقط لتنزيل نص القرآن كاملاً، ثم يعمل التطبيق بدون نت."
      );
      return;
    }
    try {
      setSeedingProgress("جاري تنزيل نص القرآن الكريم كاملاً (مرة واحدة فقط)...");
      const list = await fetchSurahList();
      saveSurahList(list);
      setSurahs(list);
      const fullText = await fetchFullQuranText();
      saveAyahs(fullText);
      markTextSeeded();
      setSeedingProgress(null);
    } catch (e: any) {
      setSeedingProgress(
        `تعذّر تنزيل النص: ${e?.message ?? "خطأ غير معروف"}. حاول مرة أخرى.`
      );
    }
  }, []);

  useEffect(() => {
    (async () => {
      initDatabase();
      const s = await loadSettings();
      setSettings(s);
      const unsub = NetInfo.addEventListener((state) => {
        setIsOnline(!!state.isConnected);
      });
      const net = await NetInfo.fetch();
      setIsOnline(!!net.isConnected);

      await seedTextIfNeeded();

      // اكتشاف معرّف قارئ المنشاوي الصحيح تلقائيًا (يعمل حتى بلا نت لأنه يرجع قيمة افتراضية آمنة)
      const edition = await resolveMinshawiEdition();
      setReciter(edition);

      setReady(true);
      return () => unsub();
    })();
  }, [seedTextIfNeeded]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const retrySeed = useCallback(async () => {
    await seedTextIfNeeded();
  }, [seedTextIfNeeded]);

  return (
    <QuranContext.Provider
      value={{
        ready,
        isOnline,
        surahs,
        settings,
        reciter,
        seedingProgress,
        updateSettings,
        retrySeed,
      }}
    >
      {children}
    </QuranContext.Provider>
  );
}

export function useQuran() {
  const ctx = useContext(QuranContext);
  if (!ctx) throw new Error("useQuran يجب أن يُستخدم داخل QuranProvider");
  return ctx;
}
