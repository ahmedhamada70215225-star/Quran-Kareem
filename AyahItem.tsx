import React from "react";
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Ayah } from "../types";

interface Props {
  ayah: Ayah;
  isPlaying: boolean;
  isLoading: boolean;
  isCached: boolean;
  isBookmarked: boolean;
  fontSize: number;
  textColor: string;
  mutedColor: string;
  primaryColor: string;
  highlightColor: string;
  onPlay: () => void;
  onDownload: () => void;
  onToggleBookmark: () => void;
}

function AyahItemBase({
  ayah,
  isPlaying,
  isLoading,
  isCached,
  isBookmarked,
  fontSize,
  textColor,
  mutedColor,
  primaryColor,
  highlightColor,
  onPlay,
  onDownload,
  onToggleBookmark,
}: Props) {
  return (
    <View
      style={[
        styles.container,
        isPlaying && { backgroundColor: highlightColor, borderRadius: 10 },
      ]}
    >
      <Text style={[styles.ayahText, { fontSize, color: textColor }]}>
        {ayah.text}
        <Text style={{ fontSize: fontSize * 0.6, color: primaryColor }}>
          {"  ﴿" + toArabicNumber(ayah.numberInSurah) + "﴾  "}
        </Text>
      </Text>
      <View style={styles.actionsRow}>
        <TouchableOpacity onPress={onToggleBookmark} style={styles.iconBtn}>
          <Ionicons
            name={isBookmarked ? "bookmark" : "bookmark-outline"}
            size={20}
            color={isBookmarked ? primaryColor : mutedColor}
          />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDownload} style={styles.iconBtn}>
          {isCached ? (
            <Ionicons name="checkmark-circle" size={20} color={primaryColor} />
          ) : (
            <Ionicons name="download-outline" size={20} color={mutedColor} />
          )}
        </TouchableOpacity>
        <TouchableOpacity onPress={onPlay} style={styles.iconBtn}>
          {isLoading ? (
            <ActivityIndicator size="small" color={primaryColor} />
          ) : (
            <Ionicons
              name={isPlaying ? "pause-circle" : "play-circle"}
              size={26}
              color={primaryColor}
            />
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

function toArabicNumber(n: number): string {
  const digits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  return String(n)
    .split("")
    .map((d) => digits[Number(d)])
    .join("");
}

export default React.memo(AyahItemBase);

const styles = StyleSheet.create({
  container: {
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  ayahText: {
    textAlign: "right",
    lineHeight: 44,
    writingDirection: "rtl",
  },
  actionsRow: {
    flexDirection: "row-reverse",
    marginTop: 8,
    gap: 4,
  },
  iconBtn: {
    padding: 6,
  },
});
