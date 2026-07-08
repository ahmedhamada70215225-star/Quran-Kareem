import React from "react";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { QuranProvider, useQuran } from "./src/context/QuranContext";
import RootNavigator from "./src/navigation/RootNavigator";
import { getTheme } from "./src/theme";

function Root() {
  const { settings } = useQuran();
  const theme = getTheme(settings.nightMode);
  const navTheme = {
    ...(settings.nightMode ? DarkTheme : DefaultTheme),
    colors: {
      ...(settings.nightMode ? DarkTheme.colors : DefaultTheme.colors),
      background: theme.background,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      primary: theme.primary,
    },
  };
  return (
    <NavigationContainer theme={navTheme}>
      <StatusBar style={settings.nightMode ? "light" : "dark"} />
      <RootNavigator />
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <QuranProvider>
        <Root />
      </QuranProvider>
    </SafeAreaProvider>
  );
}
