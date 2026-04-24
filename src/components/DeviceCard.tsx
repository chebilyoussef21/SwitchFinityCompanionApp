import React from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Device } from "../types";
import { colors } from "../theme/colors";

interface DeviceCardProps {
  device: Device;
  onPress: () => void;
}

export function DeviceCard({ device, onPress }: DeviceCardProps) {
  const statusColor = device.connected ? colors.online : colors.offline;

  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.header}>
        <Text style={styles.name}>{device.device}</Text>
        <View style={[styles.dot, { backgroundColor: statusColor }]} />
      </View>
      <Text style={styles.status}>
        {device.connected ? "Connected" : "Offline"}
      </Text>
      <Text style={styles.slots}>
        {device.slots.length} module{device.slots.length !== 1 ? "s" : ""}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  name: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.text,
    flex: 1,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginLeft: 8,
  },
  status: {
    fontSize: 14,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  slots: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});
