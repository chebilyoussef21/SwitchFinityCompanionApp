import React, { useCallback } from "react";
import { View, ScrollView, StyleSheet, Pressable, Text } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Device, ModuleSlot } from "../types";
import { colors } from "../theme/colors";

export function SlotDetailScreen({ route, navigation }: any) {
  const { device }: { device: Device } = route.params;

  const handleSlotPress = useCallback(
    (slot: ModuleSlot) => {
      navigation.navigate("Pair", { device: device.device, slot });
    },
    [navigation, device]
  );

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.deviceHeader}>
          <Text style={styles.deviceName}>{device.device}</Text>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: device.connected ? colors.online : colors.offline },
            ]}
          />
        </View>

        <Text style={styles.sectionTitle}>Slots</Text>
        {device.slots.map((slot, idx) => (
          <Pressable
            key={`${slot.slot}-${slot.entity_id}-${idx}`}
            style={styles.slotCard}
            onPress={() => handleSlotPress(slot)}
          >
            <View style={styles.slotHeader}>
              <Text style={styles.slotNumber}>Slot {slot.slot}</Text>
              <Text style={styles.slotType}>{slot.type}</Text>
            </View>
            <Text style={styles.slotState}>State: {slot.state || "unknown"}</Text>
            {slot.last_changed && (
              <Text style={styles.slotLastChanged}>
                Last changed: {new Date(slot.last_changed).toLocaleTimeString()}
              </Text>
            )}
          </Pressable>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  deviceHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  deviceName: { fontSize: 20, fontWeight: "600", color: colors.text, flex: 1 },
  statusDot: { width: 12, height: 12, borderRadius: 6 },
  sectionTitle: { fontSize: 16, fontWeight: "600", color: colors.text, marginBottom: 12 },
  slotCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  slotHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  slotNumber: { fontSize: 16, fontWeight: "600", color: colors.text },
  slotType: { fontSize: 14, color: colors.accent, fontWeight: "500" },
  slotState: { fontSize: 14, color: colors.textSecondary, marginBottom: 4 },
  slotLastChanged: { fontSize: 12, color: colors.textSecondary },
});
