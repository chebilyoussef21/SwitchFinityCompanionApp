import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  ScrollView,
  StyleSheet,
  Pressable,
  Text,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { CameraView, useCameraPermissions } from "expo-camera";
import { useSwitchBoxAPI } from "../hooks/useApi";
import { colors } from "../theme/colors";
import { ModuleSlot, HAEntity } from "../types";

export function PairScreen({ route, navigation }: any) {
  const { device, slot }: { device: string; slot: ModuleSlot } = route.params;
  const api = useSwitchBoxAPI();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [entities, setEntities] = useState<HAEntity[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"qr" | "browse">("browse");

  const fetchEntities = useCallback(async () => {
    if (!api) { setLoading(false); return; }
    try {
      const data = await api.getEntities();
      setEntities(data);
    } catch {
      Alert.alert("Error", "Failed to fetch entities");
    } finally {
      setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    fetchEntities();
  }, [fetchEntities]);

  const createPairing = async (entity_id: string) => {
    if (!api) return;
    try {
      await api.createPairing(device, slot.slot, entity_id);
      Alert.alert("Success", "Pairing created!", [
        { text: "OK", onPress: () => navigation.goBack() },
      ]);
    } catch {
      Alert.alert("Error", "Failed to create pairing");
      setScanned(false);
    }
  };

  const handleBarcodeScanned = async ({ data }: { data: string }) => {
    if (scanned || !api) return;
    setScanned(true);
    try {
      const qrData = await api.resolveQR(data);
      if (qrData?.entity_id) {
        await createPairing(qrData.entity_id);
      }
    } catch {
      Alert.alert("Error", "Invalid QR code");
      setScanned(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.tabs}>
        <Pressable style={[styles.tab, tab === "browse" && styles.tabActive]} onPress={() => setTab("browse")}>
          <Text style={[styles.tabText, tab === "browse" && styles.tabTextActive]}>Browse</Text>
        </Pressable>
        <Pressable style={[styles.tab, tab === "qr" && styles.tabActive]} onPress={() => setTab("qr")}>
          <Text style={[styles.tabText, tab === "qr" && styles.tabTextActive]}>Scan QR</Text>
        </Pressable>
      </View>

      {tab === "browse" ? (
        <ScrollView contentContainerStyle={styles.content}>
          {loading ? (
            <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
          ) : entities.length === 0 ? (
            <Text style={styles.emptyText}>No entities available.</Text>
          ) : (
            entities.map((entity, idx) => (
              <Pressable
                key={`${entity.entity_id}-${idx}`}
                style={styles.entityCard}
                onPress={() => createPairing(entity.entity_id)}
              >
                <Text style={styles.entityName}>{entity.name || entity.entity_id}</Text>
                <Text style={styles.entityId}>{entity.entity_id}</Text>
              </Pressable>
            ))
          )}
        </ScrollView>
      ) : !permission?.granted ? (
        <View style={styles.permissionBox}>
          <Text style={styles.permissionText}>Camera permission is needed to scan QR codes.</Text>
          <Pressable style={styles.permissionBtn} onPress={requestPermission}>
            <Text style={styles.permissionBtnText}>Grant Camera Access</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.cameraContainer}>
          <CameraView
            style={styles.camera}
            onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
            barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
          />
          {scanned && (
            <Pressable style={styles.retryBtn} onPress={() => setScanned(false)}>
              <Text style={styles.retryBtnText}>Tap to Scan Again</Text>
            </Pressable>
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  tabs: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: 12, alignItems: "center", borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: colors.accent },
  tabText: { color: colors.textSecondary, fontWeight: "600" },
  tabTextActive: { color: colors.accent },
  content: { padding: 16 },
  emptyText: { color: colors.textSecondary, textAlign: "center", marginTop: 40 },
  entityCard: {
    backgroundColor: colors.surface, borderRadius: 12, padding: 16, marginBottom: 12,
    borderWidth: 1, borderColor: colors.border,
  },
  entityName: { fontSize: 16, fontWeight: "600", color: colors.text, marginBottom: 4 },
  entityId: { fontSize: 12, color: colors.textSecondary },
  permissionBox: { flex: 1, justifyContent: "center", alignItems: "center", padding: 32 },
  permissionText: { color: colors.textSecondary, textAlign: "center", marginBottom: 16, fontSize: 16 },
  permissionBtn: { backgroundColor: colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  permissionBtnText: { color: colors.text, fontWeight: "600" },
  cameraContainer: { flex: 1 },
  camera: { flex: 1 },
  retryBtn: {
    position: "absolute", bottom: 30, alignSelf: "center",
    backgroundColor: colors.accent, paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8,
  },
  retryBtnText: { color: colors.text, fontWeight: "600" },
});
