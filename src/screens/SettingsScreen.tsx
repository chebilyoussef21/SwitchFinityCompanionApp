import React, { useState, useEffect, useContext } from "react";
import {
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Text,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { SwitchBoxAPIClient } from "../api/client";
import { colors } from "../theme/colors";
import { APIContext } from "../contexts/APIContext";

export function SettingsScreen() {
  const { reinitialize } = useContext(APIContext);
  const [piIp, setPiIp] = useState("");
  const [piPort, setPiPort] = useState("8123");
  const [testing, setTesting] = useState(false);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const savedIp = await SecureStore.getItemAsync("piIp");
      const savedPort = await SecureStore.getItemAsync("piPort");
      if (savedIp) setPiIp(savedIp);
      if (savedPort) setPiPort(savedPort);
    } catch (error) {
      console.error("Failed to load settings:", error);
    }
  };

  const testConnection = async () => {
    if (!piIp.trim()) {
      Alert.alert("Error", "Please enter Pi IP address");
      return;
    }

    setTesting(true);
    try {
      const client = new SwitchBoxAPIClient(piIp, parseInt(piPort || "8123", 10));
      const success = await client.testConnection();

      if (success) {
        setConnected(true);
        await SecureStore.setItemAsync("piIp", piIp);
        await SecureStore.setItemAsync("piPort", piPort);
        await reinitialize();
        Alert.alert("Success", "Connected to SwitchBox!");
      } else {
        setConnected(false);
        Alert.alert("Error", "Failed to connect to Pi");
      }
    } catch {
      setConnected(false);
      Alert.alert("Error", "Connection failed");
    } finally {
      setTesting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <View style={styles.content}>
        <Text style={styles.label}>Pi IP Address</Text>
        <TextInput
          style={styles.input}
          placeholder="192.168.1.100"
          placeholderTextColor={colors.textSecondary}
          value={piIp}
          onChangeText={setPiIp}
          editable={!testing}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="numbers-and-punctuation"
        />

        <Text style={styles.label}>Pi Port</Text>
        <TextInput
          style={styles.input}
          placeholder="8123"
          placeholderTextColor={colors.textSecondary}
          value={piPort}
          onChangeText={setPiPort}
          keyboardType="number-pad"
          editable={!testing}
        />

        <Pressable style={styles.testBtn} onPress={testConnection} disabled={testing}>
          {testing ? (
            <ActivityIndicator color={colors.text} />
          ) : (
            <Text style={styles.testBtnText}>{connected ? "Connected" : "Test Connection"}</Text>
          )}
        </Pressable>

        {connected && (
          <View style={styles.successBox}>
            <Text style={styles.successText}>Connected to {piIp}:{piPort}</Text>
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  label: { fontSize: 14, fontWeight: "600", color: colors.text, marginBottom: 8, marginTop: 16 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
  },
  testBtn: {
    backgroundColor: colors.accent,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    marginTop: 24,
  },
  testBtnText: { color: colors.text, fontWeight: "600", fontSize: 16 },
  successBox: {
    backgroundColor: colors.surfaceLight,
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    borderLeftWidth: 4,
    borderLeftColor: colors.success,
  },
  successText: { color: colors.success, fontSize: 14, fontWeight: "500" },
});
