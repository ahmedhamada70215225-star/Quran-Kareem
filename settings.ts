import AsyncStorage from "@react-native-async-storage/async-storage";
import { AppSettings } from "../types";

const KEY = "app_settings_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  fontSize: 26,
  nightMode: true,
  autoPlayNext: true,
  reciterIdentifier: "ar.minshawi",
  wifiOnlyDownload: true,
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(settings));
}
