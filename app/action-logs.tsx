import { View, Text, StyleSheet, ScrollView, Pressable, Share } from "react-native";
import { useState, useEffect } from "react";
import { Stack } from "expo-router";
import {
  getActionLogs,
  clearActionLogs,
  exportActionLogsAsText,
  getActionStats,
  subscribeToActions,
  type ActionLog,
} from "../src/lib/action-logger";
import * as Clipboard from "expo-clipboard";

export default function ActionLogsScreen() {
  const [logs, setLogs] = useState<ActionLog[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    setLogs(getActionLogs());
    const unsubscribe = subscribeToActions((newLogs) => setLogs(newLogs));
    return unsubscribe;
  }, []);

  const handleCopy = async (log: ActionLog) => {
    const text = `[${new Date(log.timestamp).toLocaleString()}] ${log.success ? '✅' : '❌'} ${log.action}\n${log.details}${log.error ? `\nError: ${log.error}` : ''}${log.duration ? `\nDuration: ${log.duration}ms` : ''}`;
    await Clipboard.setStringAsync(text);
  };

  const handleShare = async () => {
    const text = exportActionLogsAsText();
    await Share.share({ message: text });
  };

  const handleClear = () => {
    clearActionLogs();
  };

  const stats = getActionStats();

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: "Action Logs", headerBackTitle: "Back" }} />

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        {/* Stats Card */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>📊 Statistics</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.total}</Text>
              <Text style={styles.statLabel}>Total</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#10B981' }]}>{stats.successful}</Text>
              <Text style={styles.statLabel}>Success</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: '#EF4444' }]}>{stats.failed}</Text>
              <Text style={styles.statLabel}>Failed</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{Math.round(stats.avgDuration)}ms</Text>
              <Text style={styles.statLabel}>Avg Time</Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <Pressable style={styles.actionBtn} onPress={handleShare}>
            <Text style={styles.actionBtnText}>📤 Share All</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, styles.dangerBtn]} onPress={handleClear}>
            <Text style={[styles.actionBtnText, styles.dangerText]}>🗑️ Clear All</Text>
          </Pressable>
        </View>

        {/* Logs List */}
        {logs.length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyText}>No actions logged yet.</Text>
            <Text style={styles.emptyHint}>
              Actions will appear here as you use the app. This includes:
              {'\n'}• Orb presses
              {'\n'}• Voice input
              {'\n'}• AI processing
              {'\n'}• All errors and successes
            </Text>
          </View>
        ) : (
          logs.map((log) => {
            const isExpanded = expandedId === log.id;
            const hasMetadata = log.metadata && Object.keys(log.metadata).length > 0;
            
            return (
              <Pressable
                key={log.id}
                style={[styles.logCard, !log.success && styles.logCardError]}
                onPress={() => setExpandedId(isExpanded ? null : log.id)}
              >
                {/* Header */}
                <View style={styles.logHeader}>
                  <Text style={styles.logEmoji}>{log.success ? '✅' : '❌'}</Text>
                  <View style={styles.logHeaderText}>
                    <Text style={styles.logAction}>{log.action}</Text>
                    <Text style={styles.logTime}>
                      {new Date(log.timestamp).toLocaleTimeString()}
                      {log.duration && ` • ${log.duration}ms`}
                    </Text>
                  </View>
                </View>

                {/* Details */}
                <Text style={styles.logDetails}>{log.details}</Text>

                {/* Error */}
                {log.error && (
                  <View style={styles.errorBox}>
                    <Text style={styles.errorLabel}>Error:</Text>
                    <Text style={styles.errorText}>{log.error}</Text>
                  </View>
                )}

                {/* Metadata */}
                {hasMetadata && isExpanded && (
                  <View style={styles.metadataBox}>
                    <Text style={styles.metadataLabel}>Metadata:</Text>
                    {Object.entries(log.metadata!).map(([key, value]) => (
                      <Text key={key} style={styles.metadataItem}>
                        • {key}: {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                      </Text>
                    ))}
                  </View>
                )}

                {/* Stack Trace */}
                {log.stackTrace && isExpanded && (
                  <View style={styles.stackBox}>
                    <Text style={styles.stackLabel}>Stack Trace:</Text>
                    <Text style={styles.stackText}>{log.stackTrace.substring(0, 500)}...</Text>
                  </View>
                )}

                {/* Copy Button */}
                <Pressable style={styles.copyBtn} onPress={() => handleCopy(log)}>
                  <Text style={styles.copyBtnText}>📋 Copy</Text>
                </Pressable>
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#050810" },
  scroll: { flex: 1 },
  content: { padding: 16, gap: 12 },
  
  statsCard: {
    backgroundColor: "#0A0F1E",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  statsTitle: { color: "#F1F5F9", fontSize: 16, fontWeight: "700", marginBottom: 12 },
  statsRow: { flexDirection: "row", justifyContent: "space-around" },
  statItem: { alignItems: "center" },
  statValue: { color: "#60A5FA", fontSize: 24, fontWeight: "700" },
  statLabel: { color: "#64748B", fontSize: 12, marginTop: 4 },
  
  actions: { flexDirection: "row", gap: 12 },
  actionBtn: {
    flex: 1,
    backgroundColor: "#1E293B",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
  },
  actionBtnText: { color: "#F1F5F9", fontSize: 15, fontWeight: "600" },
  dangerBtn: { backgroundColor: "#1F1410" },
  dangerText: { color: "#FCA5A5" },
  
  empty: { alignItems: "center", paddingVertical: 48 },
  emptyText: { color: "#64748B", fontSize: 16, fontWeight: "600", marginBottom: 8 },
  emptyHint: { color: "#475569", fontSize: 14, textAlign: "center", lineHeight: 20 },
  
  logCard: {
    backgroundColor: "#0A0F1E",
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: "#1E293B",
  },
  logCardError: {
    borderColor: "#7F1D1D",
    backgroundColor: "#0F0A0A",
  },
  
  logHeader: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  logEmoji: { fontSize: 20, marginRight: 10 },
  logHeaderText: { flex: 1 },
  logAction: { color: "#F1F5F9", fontSize: 16, fontWeight: "700" },
  logTime: { color: "#64748B", fontSize: 13, marginTop: 2 },
  
  logDetails: { color: "#94A3B8", fontSize: 14, lineHeight: 20, marginBottom: 8 },
  
  errorBox: {
    backgroundColor: "#1F1410",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  errorLabel: { color: "#FCA5A5", fontSize: 13, fontWeight: "700", marginBottom: 4 },
  errorText: { color: "#F87171", fontSize: 13, fontFamily: "monospace" },
  
  metadataBox: {
    backgroundColor: "#0F172A",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  metadataLabel: { color: "#60A5FA", fontSize: 13, fontWeight: "700", marginBottom: 4 },
  metadataItem: { color: "#94A3B8", fontSize: 12, fontFamily: "monospace", marginTop: 2 },
  
  stackBox: {
    backgroundColor: "#0F172A",
    borderRadius: 8,
    padding: 12,
    marginTop: 8,
  },
  stackLabel: { color: "#60A5FA", fontSize: 13, fontWeight: "700", marginBottom: 4 },
  stackText: { color: "#64748B", fontSize: 11, fontFamily: "monospace" },
  
  copyBtn: {
    backgroundColor: "#1E293B",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignSelf: "flex-start",
    marginTop: 12,
  },
  copyBtnText: { color: "#60A5FA", fontSize: 14, fontWeight: "600" },
});
