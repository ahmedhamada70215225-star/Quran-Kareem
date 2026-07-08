import React, { useState, useCallback } from "react";
import { View, Text, FlatList, TouchableOpacity, StyleSheet } from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { useQuran } from "../context/QuranContext";
import { getTheme } from "../theme";
import { getBookmarks, removeBookmark } from "../storage/database";
import { Bookmark } from "../types";

export default function BookmarksScreen({ navigation }: any) {
  const { surahs, settings } = useQuran();
  const theme = getTheme(settings.nightMode);
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  useFocusEffect(
    useCallback(() => {
      setBookmarks(getBookmarks());
    }, [])
  );

  const handleRemove = (id: string) => {
    removeBookmark(id);
    setBookmarks(getBookmarks());
  };

  if (bookmarks.length === 0) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Ionicons name="bookmark-outline" size={40} color={theme.textMuted} />
        <Text style={{ color: theme.textMuted, marginTop: 10 }}>
          لا توجد علامات مرجعية بعد
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <FlatList
        data={bookmarks}
        keyExtractor={(b) => b.id}
        renderItem={({ item }) => {
          const surahName = surahs.find((s) => s.number === item.surahNumber)?.name;
          return (
            <TouchableOpacity
              style={[styles.row, { borderBottomColor: theme.border }]}
              onPress={() =>
                navigation.navigate("Surah", {
                  surahNumber: item.surahNumber,
                  scrollToAyah: item.ayahNumberInSurah,
                })
              }
            >
              <TouchableOpacity onPress={() => handleRemove(item.id)} style={{ padding: 6 }}>
                <Ionicons name="trash-outline" size={20} color={theme.danger} />
              </TouchableOpacity>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: theme.text }]}>
                  سورة {surahName} - آية {item.ayahNumberInSurah}
                </Text>
              </View>
              <Ionicons name="bookmark" size={20} color={theme.primary} />
            </TouchableOpacity>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  row: {
    flexDirection: "row-reverse",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  title: { fontSize: 15, textAlign: "right" },
});
