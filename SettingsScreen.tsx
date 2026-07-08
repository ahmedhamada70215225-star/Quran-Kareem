import React, { useEffect, useState } from "react";
import { View, Text, Switch, TouchableOpacity, StyleSheet, Alert, ScrollView } from "react-native";
import Slider from "@react-native-community/slider";
import { useQuran } from "../context/QuranContext";
import { getTheme } from "../theme";
import { getCacheSizeBytes, clearAudioCache } from "../storage/audioCache";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} بايت`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} كيلوبايت`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} ميجابايت`;
}

export default function SettingsScreen() {
  const { settings, updateSettings, reciter, isOnline } = useQuran();
  const theme = getTheme(settings.nightMode);
  const [cacheSize, setCacheSize] = useState(0);

  useEffect(() => {
    getCacheSizeBytes().then(setCacheSize);
  }, []);

  const handleClearCache = () => {
    Alert.alert(
      "مسح التلاوات المحمّلة",
      "سيتم حذف جميع الملفات الصوتية المحمّلة على الجهاز. هل أنت متأكد؟",
      [
        { text: "إلغاء", style: "cancel" },
        {
          text: "حذف",
          style: "destructive",
          onPress: async () => {
            await clearAudioCache();
            setCacheSize(0);
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.background }}>
      <Section title="القراءة" theme={theme}>
        <Row theme={theme} label={`حجم الخط: ${Math.round(settings.fontSize)}`}>
          <Slider
            style={{ width: 160 }}
            minimumValue={18}
            maximumValue={40}
            step={1}
            value={settings.fontSize}
            minimumTrackTintColor={theme.primary}
            onSlidingComplete={(v) => updateSettings({ fontSize: v })}
          />
        </Row>
        <Row theme={theme} label="الوضع الليلي">
          <Switch
            value={settings.nightMode}
            onValueChange={(v) => updateSettings({ nightMode: v })}
            trackColor={{ true: theme.primary }}
          />
        </Row>
      </Section>

      <Section title="الصوت" theme={theme}>
        <Row theme={theme} label="القارئ الحالي">
          <Text style={{ color: theme.textMuted }}>{reciter.name}</Text>
        </Row>
        <Row theme={theme} label="تشغيل الآية التالية تلقائيًا">
          <Switch
            value={settings.autoPlayNext}
            onValueChange={(v) => updateSettings({ autoPlayNext: v })}
            trackColor={{ true: theme.primary }}
          />
        </Row>
      </Section>

      <Section title="التخزين بدون نت" theme={theme}>
        <Row theme={theme} label="المساحة المستخدمة">
          <Text style={{ color: theme.textMuted }}>{formatBytes(cacheSize)}</Text>
        </Row>
        <TouchableOpacity
          style={[styles.dangerBtn, { borderColor: theme.danger }]}
          onPress={handleClearCache}
        >
          <Text style={{ color: theme.danger }}>مسح كل التلاوات المحمّلة</Text>
        </TouchableOpacity>
      </Section>

      <View style={{ padding: 16 }}>
        <Text style={{ color: theme.textMuted, fontSize: 12, textAlign: "center" }}>
          حالة الاتصال: {isOnline ? "متصل" : "غير متصل بالإنترنت"}
        </Text>
      </View>
    </ScrollView>
  );
}

function Section({ title, theme, children }: any) {
  return (
    <View style={{ marginTop: 16 }}>
      <Text style={[styles.sectionTitle, { color: theme.primary }]}>{title}</Text>
      <View style={[styles.sectionBody, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {children}
      </View>
    </View>
  );
}

function Row({ label, theme, children }: any) {
  return (
    <View style={[styles.row, { borderBottomColor: theme.border }]}>
      <Text style={{ color: theme.text, fontSize: 15 }}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  sectionTitle: { textAlign: "right", fontSize: 14, marginBottom: 6, marginHorizontal: 16 },
  sectionBody: { marginHorizontal: 16, borderRadius: 10, borderWidth: 1, overflow: "hidden" },
  row: {
    flexDirection: "row-reverse",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dangerBtn: { margin: 14, borderWidth: 1, borderRadius: 8, paddingVertical: 10, alignItems: "center" },
});
