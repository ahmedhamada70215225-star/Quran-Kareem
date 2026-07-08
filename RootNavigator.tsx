import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import HomeScreen from "../screens/HomeScreen";
import SurahScreen from "../screens/SurahScreen";
import BookmarksScreen from "../screens/BookmarksScreen";
import SettingsScreen from "../screens/SettingsScreen";
import { useQuran } from "../context/QuranContext";
import { getTheme } from "../theme";

const HomeStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function HomeStackNavigator() {
  const { settings } = useQuran();
  const theme = getTheme(settings.nightMode);
  return (
    <HomeStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: theme.surface },
        headerTintColor: theme.text,
        headerTitleAlign: "center",
      }}
    >
      <HomeStack.Screen name="Home" component={HomeScreen} options={{ title: "القرآن الكريم" }} />
      <HomeStack.Screen name="Surah" component={SurahScreen} />
    </HomeStack.Navigator>
  );
}

export default function RootNavigator() {
  const { settings } = useQuran();
  const theme = getTheme(settings.nightMode);
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textMuted,
        tabBarIcon: ({ color, size }) => {
          const icon =
            route.name === "الرئيسية"
              ? "home"
              : route.name === "العلامات"
              ? "bookmark"
              : "settings";
          return <Ionicons name={icon as any} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen name="الرئيسية" component={HomeStackNavigator} />
      <Tab.Screen name="العلامات" component={BookmarksScreen} />
      <Tab.Screen name="الإعدادات" component={SettingsScreen} />
    </Tab.Navigator>
  );
}
