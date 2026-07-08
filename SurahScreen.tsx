import React, { useEffect, useMemo, useRef, useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useQuran } from "../context/QuranContext";
import { usePlayer } from "../context/usePlayer";
import { getTheme } from "../theme";
import {
  getAyahsForSurah,
  getBookmarks,
  addBookmark,
  removeBookmark,
  setLastRead,
} from "../storage/database";
import {
  isAyahCached,
  downloadAyah,
  downloadSurah,
} from "../storage/audioCache";
import AyahItem from "../components/AyahItem";
import { Ayah, Bookmark } from "../types";

export default function SurahScreen({ route, navigation }: any) {
  const { surahNumber, scrollToAyah } = route.params;
  const { surahs, settings, reciter, isOnline } = useQuran();
  const theme = getTheme(settings.nightMode);
  const surahMeta = surahs.find((s) => s.number === surahNumber);

  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [cachedMap, setCachedMap] = useState<Record<number, boolean>>({});
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState(0);
  const listRef = useRef<FlatList>(null);

  const player = usePlayer(settings.reciterIdentifier || reciter.identifier);

  useEffect(() => {
    navigation.setOptions({ title: surahMeta?.name ?? "" });
    const data = getAyahsForSurah(surahNumber);
    setAyahs(data);
    setBookmarks(getBookmarks());
    (async () => {
      const map: Record<number, boolean> = {};
      for (const a of data) {
        map[a.number] = await isAyahCached(
          settings.reciterIdentifier || reciter.identifier,
          a.number
        );
      }
      setCachedMap(map);
    })();
  }, [surahNumber]);

  useEffect(() => {
    if (scrollToAyah && ayahs.length > 0) {
      const idx = ayahs.findIndex((a) => a.numberInSurah === scrollToAyah);
      if (idx >= 0) {
        setTimeout(
          () => listRef.current?.scrollToIndex({ index: idx, animated: true }),
          300
        );
      }
    }
  }, [scrollToAyah, ayahs]);

  const bookmarkedSet = useMemo(
    () => new Set(bookmarks.map((b) => b.ayahGlobalNumber)),
    [bookmarks]
  );

  const playAyahAtIndex = useCallback(
    (index: number) => {
      const ayah = ayahs[index];
      if (!ayah) return;
      player.play(ayah.number, () => {
        setLastRead({
          surahNumber,
          ayahNumberInSurah: ayah.numberInSurah,
          updatedAt: Date.now(),
        });
        if (settings.autoPlayNext && index + 1 < ayahs.length) {
          playAyahAtIndex(index + 1);
        }
      });
      setLastRead({
        surahNumber,
        ayahNumberInSurah: ayah.numberInSurah,
        updatedAt: Date.now(),
      });
    },
    [ayahs, player, settings.autoPlayNext, surahNumber]
  );

  const handlePlay = useCallback(
    (ayah: Ayah, index: number) => {
      if (player.currentAyah === ayah.number && player.status === "playing") {
        player.pause();
        return;
      }
      if (player.currentAyah === ayah.number && player.status === "paused") {
        player.resume();
        return;
      }
      if (!isOnline && !cachedMap[ayah.number]) {
        Alert.alert(
          "غير متاح بدون نت",
          "هذه التلاوة غير محمّلة على جهازك. اتصل بالإنترنت لتشغيلها أو لتنزيلها مسبقًا."
        );
        return;
      }
      playAyahAtIndex(index);
    },
    [player, isOnline, cachedMap, playAyahAtIndex]
  );

  const handleDownload = useCallback(
    async (ayah: Ayah) => {
      if (cachedMap[ayah.number]) return;
      if (!isOnline) {
        Alert.alert("لا يوجد اتصال", "يلزم الاتصال بالإنترنت لتنزيل التلاوة.");
        return;
      }
      try {
        await downloadAyah(settings.reciterIdentifier || reciter.identifier, ayah.number);
        setCachedMap((prev) => ({ ...prev, [ayah.number]: true }));
      } catch {
        Alert.alert("فشل التنزيل", "تعذّر تنزيل هذه الآية، حاول لاحقًا.");
      }
    },
    [cachedMap, isOnline, settings.reciterIdentifier, reciter.identifier]
  );

  const handleToggleBookmark = useCallback(
    (ayah: Ayah) => {
      if (bookmarkedSet.has(ayah.number)) {
        const existing = bookmarks.find((b) => b.ayahGlobalNumber === ayah.number);
        if (existing) removeBookmark(existing.id);
      } else {
        addBookmark({
          id: `${ayah.number}-${Date.now()}`,
          surahNumber,
          ayahNumberInSurah: ayah.numberInSurah,
          ayahGlobalNumber: ayah.number,
          createdAt: Date.now(),
        });
      }
      setBookmarks(getBookmarks());
    },
    [bookmarks, bookmarkedSet, surahNumber]
  );

  const handleDownloadAll = useCallback(async () => {
    if (!isOnline) {
      Alert.alert("لا يوجد اتصال", "يلزم الاتصال بالإنترنت لتنزيل السورة كاملة مرة واحدة.");
      return;
    }
    setDownloadingAll(true);
    setDownloadProgress(0);
    try {
      await downloadSurah(
        settings.reciterIdentifier || reciter.identifier,
        ayahs.map((a) => a.number),
        (done, total) => setDownloadProgress(done / total)
      );
      const map: Record<number, boolean> = {};
      for (const a of ayahs) map[a.number] = true;
      setCachedMap(map);
      Alert.alert("تم", "تم تنزيل السورة كاملة، ويمكنك الآن الاستماع إليها بدون إنترنت.");
    } catch {
      Alert.alert("خطأ", "حدث خطأ أثناء تنزيل السورة كاملة.");
    } finally {
      setDownloadingAll(false);
    }
  }, [ayahs, isOnline, settings.reciterIdentifier, reciter.identifier]);

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.header, { borderBottomColor: theme.border }]}>
        <Text style={{ color: theme.textMuted, fontSize: 13 }}>
          القارئ: {reciter.name}
        </Text>
        <TouchableOpacity
          onPress={handleDownloadAll}
          disabled={downloadingAll}
          style={[styles.downloadAllBtn, { borderColor: theme.primary }]}
        >
          <Ionicons name="cloud-download-outline" size={16} color={theme.primary} />
          <Text style={{ color: theme.primary, marginRight: 6, fontSize: 12 }}>
            {downloadingAll
              ? `جاري التنزيل ${Math.round(downloadProgress * 100)}%`
              : "تنزيل السورة كاملة للاستماع بدون نت"}
          </Text>
        </TouchableOpacity>
      </View>

      <FlatList
        ref={listRef}
        data={ayahs}
        keyExtractor={(a) => String(a.number)}
        onScrollToIndexFailed={() => {}}
        renderItem={({ item, index }) => (
          <AyahItem
            ayah={item}
            isPlaying={player.currentAyah === item.number && player.status === "playing"}
            isLoading={player.currentAyah === item.number && player.status === "loading"}
            isCached={!!cachedMap[item.number]}
            isBookmarked={bookmarkedSet.has(item.number)}
            fontSize={settings.fontSize}
            textColor={theme.text}
            mutedColor={theme.textMuted}
            primaryColor={theme.primary}
            highlightColor={theme.surfaceAlt}
            onPlay={() => handlePlay(item, index)}
            onDownload={() => handleDownload(item)}
            onToggleBookmark={() => handleToggleBookmark(item)}
          />
        )}
        ItemSeparatorComponent={() => (
          <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: theme.border }} />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  downloadAllBtn: {
    flexDirection: "row-reverse",
    alignItems: "center",
    alignSelf: "flex-end",
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
  },
});
