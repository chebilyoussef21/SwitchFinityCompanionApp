import React, { useCallback } from "react";
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  Text,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useModules } from "../hooks/useModules";
import { DeviceCard } from "../components/DeviceCard";
import { colors } from "../theme/colors";
import { Device } from "../types";

export function GridScreen({ navigation }: any) {
  const { modules, loading, error, refetch } = useModules(3000);

  const handleDevicePress = useCallback(
    (device: Device) => {
      navigation.navigate("SlotDetail", { device });
    },
    [navigation]
  );

  const handleSettingsPress = useCallback(() => {
    navigation.navigate("Settings");
  }, [navigation]);

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Devices</Text>
        <Pressable style={styles.settingsBtn} onPress={handleSettingsPress}>
          <Text style={styles.settingsBtnText}>Settings</Text>
        </Pressable>
      </View>

      {loading && modules.length === 0 ? (
        <View style={styles.centerContent}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text style={styles.loadingText}>Loading devices...</Text>
        </View>
      ) : error && modules.length === 0 ? (
        <View style={styles.centerContent}>
          <Text style={styles.errorText}>Error: {error}</Text>
          <Pressable style={styles.retryBtn} onPress={refetch}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </Pressable>
        </View>
      ) : modules.length === 0 ? (
        <View style={styles.centerContent}>
          <Text style={styles.loadingText}>No devices found.</Text>
          <Text style={styles.hint}>Check your connection in Settings.</Text>
        </View>
      ) : (
        <FlatList
          data={modules}
          keyExtractor={(item, index) => `${item.device}-${index}`}
          renderItem={({ item }) => (
            <DeviceCard device={item} onPress={() => handleDevicePress(item)} />
          )}
          contentContainerStyle={styles.list}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 24, fontWeight: "700", color: colors.text },
  settingsBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
  },
  settingsBtnText: { fontSize: 14, color: colors.accent, fontWeight: "600" },
  list: { padding: 16 },
  centerContent: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24 },
  loadingText: { color: colors.textSecondary, marginTop: 12 },
  hint: { color: colors.textSecondary, fontSize: 12, marginTop: 4 },
  errorText: { color: colors.error, marginBottom: 12, textAlign: "center" },
  retryBtn: { backgroundColor: colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  retryBtnText: { color: colors.text, fontWeight: "600" },
});
