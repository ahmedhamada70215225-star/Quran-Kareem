import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  FlatList,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { useQuran } from "../context/QuranContext";
import { getTheme } from "../theme";
import { getLastRead } from "../storage/database";
import { Ionicons } from "@expo/vector-icons";

export default function HomeScreen({ navigation }: any) {
  const { surahs, settings, ready, seedingProgress, isOnline, retrySeed } =
    useQuran();
  const theme = getTheme(settings.nightMode);
  const [query, setQuery] = useState("");
  const lastRead = getLastRead();

  const filtered = useMemo(() => {
    if (!query.trim()) return surahs;
    const q = query.trim();
    return surahs.filter(
      (s) => s.name.includes(q) || s.englishName.toLowerCase().includes(q.toLowerCase())
    );
  }, [surahs, query]);

  if (!ready || (surahs.length === 0 && seedingProgress)) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <ActivityIndicator size="large" color={theme.primary} />
        <Text style={[styles.info, { color: theme.textMuted }]}>
          {seedingProgress ?? "جاري التحميل..."}
        </Text>
        {!isOnline && (
          <TouchableOpacity
            style={[styles.retryBtn, { borderColor: theme.primary }]}
            onPress={retrySeed}
          >
            <Text style={{ color: theme.primary }}>إعادة المحاولة</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: theme.background }]}>
      <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={18} color={theme.textMuted} />
        <TextInput
          placeholder="ابحث باسم السورة..."
          placeholderTextColor={theme.textMuted}
          value={query}
          onChangeText={setQuery}
          style={[styles.searchInput, { color: theme.text }]}
        />
      </View>

      {lastRead && (
        <TouchableOpacity
          style={[styles.lastReadCard, { backgroundColor: theme.surfaceAlt }]}
          onPress={() =>
            navigation.navigate("Surah", {
              surahNumber: lastRead.surahNumber,
              scrollToAyah: lastRead.ayahNumberInSurah,
            })
          }
        >
          <Ionicons name="bookmark" size={20} color={theme.primary} />
          <Text style={[styles.lastReadText, { color: theme.text }]}>
            متابعة القراءة: سورة{" "}
            {surahs.find((s) => s.number === lastRead.surahNumber)?.name} - آية{" "}
            {lastRead.ayahNumberInSurah}
          </Text>
        </TouchableOpacity>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(s) => String(s.number)}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.row, { borderBottomColor: theme.border }]}
            onPress={() => navigation.navigate("Surah", { surahNumber: item.number })}
          >
            <View style={[styles.numberBadge, { borderColor: theme.primary }]}>
              <Text style={{ color: theme.primary, fontWeight: "600" }}>{item.number}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.surahName, { color: theme.text }]}>{item.name}</Text>
              <Text style={[styles.surahSub, { color: theme.textMuted }]}>
                {item.revelationType === "Meccan" ? "مكية" : "مدنية"} · {item.numberOfAyahs} آية
              </Text>
            </View>
            <Ionicons name="chevron-back" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 12 },
  center: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  info: { marginTop: 12, textAlign: "center", fontSize: 15 },
  retryBtn: { marginTop: 16, borderWidth: 1, borderRadius: 8, paddingVertical: 8, paddingHorizontal: 20 },
  searchBar: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
  },
  searchInput: { flex: 1, textAlign: "right", marginRight: 8, fontSize: 15 },
  lastReadCard: {
    flexDirection: "row-reverse",
    alignItems: "center",
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 12,
    borderRadius: 10,
    gap: 8,
  },
  lastReadText: { marginRight: 8, fontSize: 14, flex: 1, textAlign: "right" },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  numberBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  surahName: { fontSize: 18, textAlign: "right", fontWeight: "600" },
  surahSub: { fontSize: 12, textAlign: "right", marginTop: 2 },
});
