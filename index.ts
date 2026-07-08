export const palette = {
  dark: {
    background: "#0B1F17",
    surface: "#12291F",
    surfaceAlt: "#1A3527",
    primary: "#C9A24B", // ذهبي هادئ
    primarySoft: "#E4CE8C",
    text: "#F3EFE3",
    textMuted: "#9FB4A8",
    border: "#22402F",
    danger: "#D9695F",
  },
  light: {
    background: "#FBF8F1",
    surface: "#FFFFFF",
    surfaceAlt: "#F1E9D6",
    primary: "#8A6A1E",
    primarySoft: "#B08D3B",
    text: "#1C1C1C",
    textMuted: "#666666",
    border: "#E6DCC2",
    danger: "#B3392F",
  },
};

export function getTheme(nightMode: boolean) {
  return nightMode ? palette.dark : palette.light;
}

export const arabicFontFamily = "System"; // استبدلها بخط عثماني مخصص عند إضافة أصول الخطوط (مثال: Amiri, Uthmanic)
