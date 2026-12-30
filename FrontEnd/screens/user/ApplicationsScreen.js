// FrontEnd/screens/user/ApplicationsScreen.js — the application tracker.
// Every job the user applied to, with live status: in review / rejected /
// accepted (matched — with a shortcut straight into the chat).
import React, { useState, useCallback, useMemo } from "react";
import {
  View, FlatList, Text, StyleSheet, TouchableOpacity,
  ActivityIndicator, RefreshControl, Alert,
} from "react-native";
import { useFocusEffect } from "@react-navigation/native";
import { Ionicons } from "@expo/vector-icons";
import { api } from "../../services/api";
import { timeAgo, getInitials } from "../../utils/format";
import ErrorState from "../../components/ErrorState";
import StatusStepper, { stepsForStatus } from "../../components/StatusStepper";
import { SkeletonRows } from "../../components/Skeleton";
import { describeError } from "../../utils/errors";
import { COLORS, SPACING, RADIUS, SHADOWS } from "../../theme";
import { useThemedColors } from "../../context/ThemeContext";

const FILTERS = [
  { key: "all",       label: "All" },
  { key: "in_review", label: "In review" },
  { key: "accepted",  label: "Matched" },
  { key: "rejected",  label: "Closed" },
];

export default function ApplicationsScreen({ navigation }) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const [apps, setApps]             = useState([]);
  const [saved, setSaved]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError]           = useState(null);
  const [filter, setFilter]         = useState("all");

  const fetchApps = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    setError(null);
    try {
      const [res, savedRes] = await Promise.all([
        api.get("/swipes/applications"),
        api.get("/jobs/saved"),
      ]);
      const data = await res.json();
      setApps(Array.isArray(data) ? data : []);
      try {
        const s = await savedRes.json();
        setSaved(Array.isArray(s) ? s : []);
      } catch { setSaved([]); }
    } catch (err) {
      setError(describeError(err, "Couldn't load this right now."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { fetchApps(); }, [fetchApps]));

  const renderItem = ({ item }) => {
    return (
      <View style={[styles.card, item.status === "rejected" && styles.cardClosed]}>
        <View style={styles.cardTop}>
          <View style={styles.monogram}>
            <Text style={styles.monogramText}>{getInitials(item.business?.business_name)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.jobTitle} numberOfLines={1}>
              {item.job?.title ?? "General application"}
            </Text>
            <Text style={styles.bizLine} numberOfLines={1}>
              {item.business?.business_name}
              {item.business?.city ? ` · ${item.business.city}` : ""}
            </Text>
            <Text style={styles.dateLine}>Applied {timeAgo(item.applied_at)}</Text>
          </View>
        </View>

        <View style={styles.stepper}>
          <StatusStepper steps={stepsForStatus(item.status, item.stage)} />
        </View>

        {item.status === "accepted" && item.match_id ? (
          <TouchableOpacity
            style={styles.chatBtn}
            activeOpacity={0.85}
            onPress={() => navigation.navigate("Chat", {
              matchId:     item.match_id,
              partnerName: item.business?.business_name ?? "Chat",
            })}
          >
            <Ionicons name="chatbubble-ellipses-outline" size={15} color={COLORS.onAccent} />
            <Text style={styles.chatBtnText}>Open chat</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  };

  if (loading) {
    return <View style={styles.loadingWrap}><SkeletonRows count={5} /></View>;
  }

  const counts = {
    all:       apps.length,
    in_review: apps.filter(a => a.status === "in_review").length,
    accepted:  apps.filter(a => a.status === "accepted").length,
    rejected:  apps.filter(a => a.status === "rejected").length,
  };
  const shown = filter === "all" ? apps : apps.filter(a => a.status === filter);

  return (
    <FlatList
      data={shown}
      keyExtractor={item => item.id}
      renderItem={renderItem}
      contentContainerStyle={styles.list}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={() => fetchApps(true)} tintColor={COLORS.primary} />
      }
      ListHeaderComponent={
        <>
        {saved.length > 0 ? (
          <View style={styles.savedBlock}>
            <Text style={styles.savedTitle}>
              <Ionicons name="bookmark" size={13} color={COLORS.primary} /> Saved for later
            </Text>
            {saved.slice(0, 4).map(s => (
              <View key={s.id} style={styles.savedRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.savedJob} numberOfLines={1}>{s.job?.job_title}</Text>
                  <Text style={styles.savedBiz} numberOfLines={1}>
                    {s.business?.business_name}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={async () => {
                    // Optimistically remove, restore if the server refuses —
                    // silently failing here leaves a ghost item on next load.
                    const before = saved;
                    setSaved(prev => prev.filter(x => x.id !== s.id));
                    try {
                      const res = await api.delete(`/jobs/${s.job?.id ?? s.job?._id}/save`);
                      if (!res.ok) throw new Error("remove failed");
                    } catch (err) {
                      setSaved(before);
                      Alert.alert("Couldn't remove", describeError(err, "Try again in a moment."));
                    }
                  }}
                >
                  <Ionicons name="close" size={17} color={COLORS.textMuted} />
                </TouchableOpacity>
              </View>
            ))}
            {saved.length > 4 ? (
              <Text style={styles.savedMore}>+{saved.length - 4} more saved</Text>
            ) : null}
          </View>
        ) : null}
        {apps.length > 0 ? (
          <View style={styles.segment} accessibilityRole="tablist">
            {FILTERS.map(f => {
              const on = filter === f.key;
              return (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.segBtn, on && styles.segBtnOn]}
                  onPress={() => setFilter(f.key)}
                  activeOpacity={0.8}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                >
                  <Text style={[styles.segText, on && styles.segTextOn]} numberOfLines={1}>{f.label}</Text>
                  {counts[f.key] > 0 ? (
                    <View style={[styles.segCount, on && styles.segCountOn]}>
                      <Text style={[styles.segCountText, on && styles.segCountTextOn]}>{counts[f.key]}</Text>
                    </View>
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </View>
        ) : null}
        </>
      }
      ListEmptyComponent={

        error ? (

          <ErrorState message={error} onRetry={() => fetchApps(true)} />

        ) : apps.length > 0 ? (
          <Text style={styles.filterEmpty}>Nothing here right now.</Text>
        ) :
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="paper-plane-outline" size={38} color={COLORS.primary} />
          </View>
          <Text style={styles.emptyTitle}>No applications yet</Text>
          <Text style={styles.emptySub}>
            Jobs you apply to will show up here, along with what the business decided.
          </Text>
          <TouchableOpacity style={styles.emptyBtn} onPress={() => navigation.navigate("Dashboard")}>
            <Text style={styles.emptyBtnText}>Find Jobs</Text>
          </TouchableOpacity>
        </View>
      }
    />
  );
}

const makeStyles = (COLORS) => StyleSheet.create({
  center: { flex: 1 },
  list:   { flexGrow: 1, padding: SPACING.md, backgroundColor: COLORS.background },

  loadingWrap: { flex: 1, backgroundColor: COLORS.background },

  segment: {
    flexDirection:   "row",
    backgroundColor: COLORS.card,
    borderRadius:    RADIUS.full,
    borderWidth:     1,
    borderColor:     COLORS.border,
    padding:         3,
    marginBottom:    SPACING.md,
  },
  segBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 5, paddingVertical: 7, borderRadius: RADIUS.full,
  },
  segBtnOn:       { backgroundColor: COLORS.primary },
  segText:        { fontSize: 12, fontWeight: "800", color: COLORS.textSecondary },
  segTextOn:      { color: COLORS.onPrimary },
  segCount:       { minWidth: 17, height: 17, borderRadius: 9, paddingHorizontal: 4, backgroundColor: COLORS.primaryLight, alignItems: "center", justifyContent: "center" },
  segCountOn:     { backgroundColor: "rgba(255,255,255,0.25)" },
  segCountText:   { fontSize: 10, fontWeight: "900", color: COLORS.primary },
  segCountTextOn: { color: COLORS.onPrimary },
  filterEmpty:    { textAlign: "center", color: COLORS.textMuted, fontSize: 13.5, fontWeight: "600", paddingTop: SPACING.xl },

  savedBlock: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  savedTitle: { fontSize: 12.5, fontWeight: "800", color: COLORS.primaryDark, marginBottom: SPACING.sm },
  savedRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingVertical: 7,
  },
  savedJob:  { fontSize: 13.5, fontWeight: "700", color: COLORS.textPrimary },
  savedBiz:  { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  savedMore: { fontSize: 11.5, color: COLORS.textSecondary, marginTop: 4, fontWeight: "600" },

  card: {
    backgroundColor: COLORS.card,
    borderRadius:    RADIUS.lg,
    padding:         SPACING.md,
    marginBottom:    SPACING.sm + 4,
    ...SHADOWS.sm,
  },
  cardTop: { flexDirection: "row", alignItems: "center", gap: 12 },

  monogram: {
    width: 46, height: 46, borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: "center", justifyContent: "center",
  },
  monogramText: { color: COLORS.onPrimary, fontSize: 16, fontWeight: "800" },

  jobTitle: { fontSize: 15.5, fontWeight: "800", color: COLORS.textPrimary },
  bizLine:  { fontSize: 13, color: COLORS.textSecondary, marginTop: 1 },
  dateLine: { fontSize: 11.5, color: COLORS.textMuted, marginTop: 2 },

  cardClosed: { opacity: 0.72 },
  stepper:    { marginTop: SPACING.md, paddingTop: SPACING.md, borderTopWidth: 1, borderTopColor: COLORS.border },

  chatBtn: {
    flexDirection:   "row",
    alignItems:      "center",
    justifyContent:  "center",
    gap:             7,
    backgroundColor: COLORS.accent,
    borderRadius:    RADIUS.sm,
    paddingVertical: 10,
    marginTop:       SPACING.md,
  },
  chatBtnText: { color: COLORS.onAccent, fontSize: 13.5, fontWeight: "700" },

  empty:     { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.xl, paddingTop: 60 },
  emptyIcon: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center", justifyContent: "center",
    marginBottom: SPACING.md,
  },
  emptyTitle: { fontSize: 19, fontWeight: "900", letterSpacing: -0.3, color: COLORS.textPrimary },
  emptySub:   { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm, textAlign: "center", lineHeight: 21 },
  emptyBtn: {
    backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
    paddingHorizontal: 26, paddingVertical: 11, marginTop: SPACING.lg,
  },
  emptyBtnText: { color: COLORS.onPrimary, fontSize: 14, fontWeight: "700" },
});
