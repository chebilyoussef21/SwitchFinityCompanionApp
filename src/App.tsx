import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { APIProvider } from "./contexts/APIContext";
import { GridScreen } from "./screens/GridScreen";
import { SlotDetailScreen } from "./screens/SlotDetailScreen";
import { PairScreen } from "./screens/PairScreen";
import { SettingsScreen } from "./screens/SettingsScreen";
import { colors } from "./theme/colors";

const Stack = createNativeStackNavigator();

function AppNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text, fontWeight: "600" },
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="Grid" component={GridScreen} options={{ title: "SwitchFinity" }} />
      <Stack.Screen name="SlotDetail" component={SlotDetailScreen} options={{ title: "Slot Details" }} />
      <Stack.Screen name="Pair" component={PairScreen} options={{ title: "Pair Slot" }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: "Settings" }} />
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <APIProvider>
        <NavigationContainer>
          <AppNavigator />
        </NavigationContainer>
      </APIProvider>
    </SafeAreaProvider>
  );
}
