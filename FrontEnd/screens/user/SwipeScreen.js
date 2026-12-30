// FrontEnd/screens/user/SwipeScreen.js — the job seeker's home.
// Atlantic Light: personal greeting, horizon rule, toolbar (job count + CV),
// the deck, and tap actions. Applications report honestly — a failed apply
// says so and puts the job back in future feeds.
import React, { useEffect, useState, useContext, useRef, useCallback, useMemo } from "react";
import {
  View, StyleSheet, Text, ActivityIndicator,
  Alert, TouchableOpacity, Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Swiper from "react-native-deck-swiper";
import * as Location from "expo-location";
import * as DocumentPicker from "expo-document-picker";
import { Ionicons } from "@expo/vector-icons";
import JobCard from "../../components/JobCard";
import WhyModal from "../../components/WhyModal";
import ForYouStrip from "../../components/ForYouStrip";
import JobDetailsSheet from "../../components/JobDetailsSheet";
import Celebration, { celebrateHaptic } from "../../components/Celebration";
import { SkeletonJobCard } from "../../components/Skeleton";
import { AuthContext } from "../../context/AuthContext";
import { COLORS, SPACING, RADIUS, SHADOWS, TYPE } from "../../theme";
import { API_URL } from "../../config";
import { api, cvFormData } from "../../services/api";
import { useThemedColors } from "../../context/ThemeContext";

// Mirrors FEED_RADIUS_KM in BackEnd/routes/jobs.js — what each setting really searches
const RADIUS_KM = { "5km": 15, "10km": 25, "25km": 50, "any": 100 };
const NEXT_DISTANCE = { "5km": "10km", "10km": "25km", "25km": "any" };

export default function SwipeScreen({ navigation }) {
  const COLORS = useThemedColors();
  const styles = useMemo(() => makeStyles(COLORS), [COLORS]);
  const [feed, setFeed]               = useState([]);
  const [loading, setLoading]         = useState(true);
  const [location, setLocation]       = useState({ latitude: null, longitude: null });
  const [hasCV, setHasCV]             = useState(false);
  const [firstName, setFirstName]     = useState(null);
  const [me, setMe]                   = useState(null);
  const [stats, setStats]             = useState({ applied: null, matches: null });
  // The card open in the details sheet, or null
  const [detailItem, setDetailItem]   = useState(null);
  // Bumping .n fires a celebration burst with .message
  const [burst, setBurst]             = useState({ n: 0, message: "" });
  // The last skipped card, so it can be undone: { item, request }.
  // Applications can't be undone — the CV has already gone to the business.
  const [lastSkip, setLastSkip]       = useState(null);
  const [widening, setWidening]       = useState(false);
  const [deckH, setDeckH]             = useState(0);
  const [topIndex, setTopIndex]       = useState(0);
  const [deckKey, setDeckKey]         = useState(0);
  const [savedIds, setSavedIds]       = useState(new Set());
  // The card whose score breakdown is open, or null. Held here rather than in
  // JobCard so only one modal exists for the whole stack.
  const [whyItem, setWhyItem]         = useState(null);
  const { token, user }               = useContext(AuthContext);
  const swiperRef                     = useRef(null);
  const swipedIds                     = useRef(new Set());
  const aliveRef                      = useRef(true);
  const deckKeyRef                    = useRef(0);

  // Guard every async setState — the deck fetches on an interval and on focus,
  // so a reply can land after the screen is gone.
  useEffect(() => {
    aliveRef.current = true;
    return () => { aliveRef.current = false; };
  }, []);

  // ── 0. Quiz banner + greeting name ────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = navigation?.addListener?.("focus", checkMe) ?? (() => {});
    checkMe();
    return unsubscribe;

    function checkMe() {
      fetch(`${API_URL}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then(res => res.json())
        .then(me => {
          if (!aliveRef.current || !me || me.error) return;
          setMe(me);
          setHasCV(!!me?.cv_path);
          if (me?.name) setFirstName(me.name.split(" ")[0]);
        })
        .catch(() => {});
      api.get("/swipes/stats")
        .then(res => (res.ok ? res.json() : null))
        .then(st => {
          if (!aliveRef.current || !st) return;
          setStats({ applied: st.applications ?? 0, matches: st.matches ?? 0 });
        })
        .catch(() => {});
    }
  }, [token, navigation]);

  // ── 1. Location permission + initial position ─────────────────────────────
  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Location access is needed to find nearby businesses.");
        setLoading(false);
        return;
      }
      const loc = await Location.getCurrentPositionAsync({});
      setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
    })();
  }, []);

  // Swiper keeps its own card index and ignores changes to `cards`, so a new
  // list must come with a new key. Otherwise it reads past the end of a shorter
  // feed and renders an undefined card.
  const replaceDeck = useCallback((next) => {
    deckKeyRef.current += 1;
    setFeed(next);
    setTopIndex(0);
    setDeckKey(deckKeyRef.current);
  }, []);

  // ── 2. Fetch the job feed ─────────────────────────────────────────────────
  const fetchFeed = useCallback(() => {
    if (!location.latitude || !location.longitude) return;
    if (!aliveRef.current) return;
    fetch(
      `${API_URL}/jobs/feed?lat=${location.latitude}&lng=${location.longitude}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
      .then(res => res.json())
      .then(data => {
        if (!aliveRef.current) return;
        const fresh = Array.isArray(data)
          ? data.filter(item => item?.job && !swipedIds.current.has(item.job.id))
          : [];
        replaceDeck(fresh);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [location, token, replaceDeck]);

  useEffect(() => { fetchFeed(); }, [fetchFeed]);

  // ── 3. Refresh location every 60 seconds (10s was battery-hungry) ─────────
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const loc = await Location.getCurrentPositionAsync({});
        if (!aliveRef.current) return;
        setLocation({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      } catch {}
    }, 60000);
    return () => clearInterval(interval);
  }, []);

  // ── 4. Pick a CV PDF and store it on the profile (once, forever) ─────────
  const pickCV = async () => {
    const result = await DocumentPicker.getDocumentAsync({ type: "application/pdf" });
    if (result.canceled || !result.assets?.length) return;

    try {
      const res = await api.upload("/auth/me/cv", cvFormData(result.assets[0]));
      if (res.ok) {
        setHasCV(true);
        setMe(m => (m ? { ...m, cv_path: m.cv_path || "uploaded" } : m));
        Alert.alert("CV saved", "Your CV is stored on your profile and will be used for every application. You can replace or remove it anytime from your Profile.");
      } else {
        const data = await res.json().catch(() => ({}));
        Alert.alert("Upload failed", data.error ?? "Couldn't save your CV. Please try again.");
      }
    } catch (err) {
      Alert.alert("Network problem", err?.sessionExpired
        ? "Your session has expired. Please log in again."
        : err?.message ?? "Couldn't reach the server to save your CV.");
    }
  };

  // ── Save the top card to the shortlist ────────────────────────────────────
  const saveTop = async () => {
    const item = feed[topIndex];
    if (!item?.job) return;
    try {
      const res = await fetch(`${API_URL}/jobs/${item.job.id}/save`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setSavedIds(prev => new Set(prev).add(item.job.id));
      } else {
        Alert.alert("Couldn't save", "Try again in a moment.");
      }
    } catch {
      Alert.alert("Network problem", "Couldn't reach the server.");
    }
  };

  // ── Undo the last skip: back on top of the deck ───────────────────────────
  // Rebuilds the deck with the card first rather than using the swiper's own
  // rewind, which only works while the deck is still on screen — this also
  // works from the "all caught up" screen.
  const undoSkip = async () => {
    const skip = lastSkip;
    if (!skip) return;
    setLastSkip(null);
    celebrateHaptic("light");
    const id = skip.item.job.id;
    swipedIds.current.delete(id);
    replaceDeck([skip.item, ...feed.slice(topIndex).filter(x => x.job?.id !== id)]);
    // Wait for the skip to be saved before removing it, or the two race and
    // the job vanishes again on the next refresh
    await skip.request;
    api.delete(`/swipes/left/${id}`).catch(() => {});
  };

  // ── Deck ran out: look further away ───────────────────────────────────────
  const currentDistance = me?.travel_distance || "25km";   // server default searches 50 km
  const nextDistance = NEXT_DISTANCE[currentDistance];
  const widenSearch = async () => {
    if (!nextDistance) return;
    setWidening(true);
    try {
      const res = await api.put("/auth/me", { travel_distance: nextDistance });
      if (!res.ok) throw new Error("save failed");
      const updated = await res.json().catch(() => null);
      if (updated) setMe(updated);
      setLoading(true);
      fetchFeed();
    } catch (err) {
      Alert.alert("Couldn't change your distance", err?.message === "save failed" ? "Try again in a moment." : (err?.message ?? "Try again in a moment."));
    } finally {
      setWidening(false);
    }
  };

  // ── Steer the feed: fewer of this kind, or hide the business ──────────────
  const steerFeed = () => {
    const item = feed[topIndex];
    if (!item?.job || !item?.business) return;

    Alert.alert("Show me less like this", "What would you like to change?", [
      {
        text: `Fewer ${item.job.job_type ?? "jobs"} like this`,
        onPress: async () => {
          if (!item.job.archetype) return;
          await fetch(`${API_URL}/jobs/feed/mute-archetype`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ archetype: item.job.archetype }),
          }).catch(() => {});
          swiperRef.current?.swipeLeft();
        },
      },
      {
        text: `Hide ${item.business.business_name}`,
        onPress: async () => {
          await fetch(`${API_URL}/jobs/feed/hide-business`, {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
            body: JSON.stringify({ businessId: item.business.id }),
          }).catch(() => {});
          replaceDeck(f => f.filter(x =>
            x.business?.id !== item.business.id && !swipedIds.current.has(x.job?.id)
          ));
        },
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // ── 5. Handle card swipe — honest about failures ──────────────────────────
  const handleSwipe = async (cardIndex, direction) => {
    const item = feed[cardIndex];
    if (!item?.job || !item?.business) return;
    if (swipedIds.current.has(item.job.id)) return; // double-tap on the same card
    swipedIds.current.add(item.job.id);

    if (direction === "right") {
      setLastSkip(null);
      if (!hasCV) {
        swipedIds.current.delete(item.job.id);
        Alert.alert("No CV on file", "Tap \"Add your CV\" at the top — you only need to do it once.");
        return;
      }
      // The CV is stored on the profile — no file upload per application
      const formData = new FormData();
      formData.append("businessId", item.business.id);
      formData.append("jobId", item.job.id);
      try {
        const res = await api.upload("/swipes/right", formData);
        if (res.ok) {
          setBurst(b => ({ n: b.n + 1, message: `CV sent to ${item.business.business_name}` }));
          setStats(st => ({ ...st, applied: (st.applied ?? 0) + 1 }));
        } else {
          const data = await res.json().catch(() => ({}));
          swipedIds.current.delete(item.job.id);
          Alert.alert(
            "Application not sent",
            data.error ?? "Something went wrong — this job will reappear next time your deck refreshes."
          );
        }
      } catch {
        swipedIds.current.delete(item.job.id);
        Alert.alert("Network problem", "Couldn't reach the server — this job will reappear next time your deck refreshes.");
      }
    } else {
      const request = api.post("/swipes", {
        business_id: item.business.id,
        job_id:      item.job.id,
        direction:   "left",
      }).catch(() => {});
      setLastSkip({ item, request });
    }
  };

  const name = firstName ?? user?.name?.split(" ")[0];

  if (loading) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <ForYouStrip me={me} name={name} stats={stats} />
        <SkeletonJobCard />
      </SafeAreaView>
    );
  }

  const remaining = Math.max(feed.length - topIndex, 0);

  // The "next step" pill on the strip — each step opens where it's completed
  const onStep = (key) => {
    if (key === "cv")     return pickCV();
    if (key === "quiz")   return navigation.navigate("Questionnaire");
    if (key === "shifts") return navigation.navigate("Availability");
    return navigation.navigate("EditProfile");   // photo, experience, languages
  };
  const onStat = (key) => {
    if (key === "applied") navigation.navigate("Applications");
    if (key === "matches") navigation.navigate("Messages");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>

      <ForYouStrip me={me} name={name} stats={{ ...stats, nearby: remaining }} onStep={onStep} onStat={onStat} />

      {/* Deck or empty state */}
      {remaining === 0 ? (
        <View style={styles.empty}>
          <View style={styles.emptyIcon}>
            <Ionicons name="sunny-outline" size={42} color={COLORS.primary} />
          </View>
          <Text style={styles.emptyTitle}>You're all caught up</Text>

          {/* With a known position the feed is distance-limited: offer the next ring out */}
          {location.latitude && nextDistance ? (
            <>
              <Text style={styles.emptySub}>
                No more jobs within {RADIUS_KM[currentDistance]} km right now.
              </Text>
              <TouchableOpacity style={styles.refreshBtn} onPress={widenSearch} disabled={widening} activeOpacity={0.85}>
                {widening
                  ? <ActivityIndicator size="small" color={COLORS.onPrimary} />
                  : <Ionicons name="expand-outline" size={16} color={COLORS.onPrimary} />}
                <Text style={styles.refreshBtnText}>Look within {RADIUS_KM[nextDistance]} km</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.textBtn} onPress={() => { setLoading(true); fetchFeed(); }}>
                <Text style={styles.textBtnText}>Refresh</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <Text style={styles.emptySub}>
                No new jobs right now — new listings appear here as businesses post them.
              </Text>
              <TouchableOpacity style={styles.refreshBtn} onPress={() => { setLoading(true); fetchFeed(); }}>
                <Ionicons name="refresh" size={16} color={COLORS.onPrimary} />
                <Text style={styles.refreshBtnText}>Refresh</Text>
              </TouchableOpacity>
            </>
          )}

          {lastSkip ? (
            <TouchableOpacity style={styles.undoLink} onPress={undoSkip} activeOpacity={0.8}>
              <Ionicons name="arrow-undo" size={14} color={COLORS.primary} />
              <Text style={styles.undoLinkText} numberOfLines={1}>
                Undo skip · {lastSkip.item.job?.job_title}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : (
        <>
          <View
            style={styles.deckWrap}
            onLayout={e => setDeckH(e.nativeEvent.layout.height)}
          >
            {deckH > 0 && (
            <Swiper
              key={deckKey}
              ref={swiperRef}
              cards={feed}
              renderCard={card => <JobCard item={card} onWhy={setWhyItem} />}
              onTapCard={i => { celebrateHaptic("light"); setDetailItem(feed[i] ?? null); }}
              onSwipedLeft={i => handleSwipe(i, "left")}
              onSwipedRight={i => handleSwipe(i, "right")}
              onSwiped={i => { if (deckKey === deckKeyRef.current) setTopIndex(i + 1); }}
              cardIndex={0}
              backgroundColor="transparent"
              stackSize={3}
              verticalSwipe={false}
              cardVerticalMargin={8}
              cardHorizontalMargin={SPACING.md}
              containerStyle={{
                position: "relative",
                width: "100%",
                height: deckH,
                backgroundColor: "transparent",
              }}
              cardStyle={{ top: 8, height: deckH - 30 }}
              overlayLabels={{
                left: {
                  title: "SKIP",
                  style: {
                    label: {
                      color: COLORS.textMuted, fontSize: 24, fontWeight: "900",
                      letterSpacing: 2, borderWidth: 2.5, borderColor: COLORS.textMuted,
                      borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4,
                    },
                    wrapper: {
                      flexDirection: "column", alignItems: "flex-end",
                      justifyContent: "flex-start", marginTop: 28, marginLeft: -24,
                    },
                  },
                },
                right: {
                  title: "APPLY",
                  style: {
                    label: {
                      color: COLORS.accentText, fontSize: 24, fontWeight: "900",
                      letterSpacing: 2, borderWidth: 2.5, borderColor: COLORS.accent,
                      borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4,
                    },
                    wrapper: {
                      flexDirection: "column", alignItems: "flex-start",
                      justifyContent: "flex-start", marginTop: 28, marginLeft: 24,
                    },
                  },
                },
              }}
            />
            )}
          </View>

          {/* Tap actions for the drag-averse */}
          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.smallBtn, !lastSkip && styles.btnDisabled]}
              onPress={undoSkip}
              disabled={!lastSkip}
              activeOpacity={0.8}
              accessibilityLabel={lastSkip ? `Undo skip: ${lastSkip.item.job?.job_title}` : "Nothing to undo"}
            >
              <Ionicons name="arrow-undo" size={19} color={lastSkip ? COLORS.primary : COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.smallBtn} onPress={steerFeed} activeOpacity={0.8}>
              <Ionicons name="options-outline" size={19} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.skipBtn}
              onPress={() => swiperRef.current?.swipeLeft()}
              activeOpacity={0.8}
            >
              <Ionicons name="close" size={28} color={COLORS.textMuted} />
            </TouchableOpacity>

            <TouchableOpacity style={styles.smallBtn} onPress={saveTop} activeOpacity={0.8}>
              <Ionicons
                name={savedIds.has(feed[topIndex]?.job?.id) ? "bookmark" : "bookmark-outline"}
                size={19}
                color={savedIds.has(feed[topIndex]?.job?.id) ? COLORS.primary : COLORS.textMuted}
              />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.applyBtn}
              onPress={() => swiperRef.current?.swipeRight()}
              activeOpacity={0.85}
            >
              <Ionicons name="checkmark" size={30} color={COLORS.onAccent} />
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Mounted once for the whole deck, not per card */}
      <JobDetailsSheet
        item={detailItem}
        saved={savedIds.has(detailItem?.job?.id)}
        onClose={() => setDetailItem(null)}
        onSkip={() => swiperRef.current?.swipeLeft()}
        onSave={saveTop}
        onApply={() => swiperRef.current?.swipeRight()}
      />
      <Celebration trigger={burst.n} message={burst.message} icon="paper-plane" />
      <WhyModal
        visible={!!whyItem}
        item={whyItem}
        onClose={() => setWhyItem(null)}
      />
    </SafeAreaView>
  );
}

const makeStyles = (COLORS) => StyleSheet.create({
  center:      { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: COLORS.background, gap: SPACING.md },
  loadingText: { fontSize: 14, color: COLORS.textSecondary, fontWeight: "600" },

  container: { flex: 1, backgroundColor: COLORS.background },

  deckWrap: { flex: 1 },

  actions: {
    flexDirection:  "row",
    justifyContent: "center",
    alignItems:     "center",
    gap:            SPACING.md,
    paddingBottom:  SPACING.md,
  },
  smallBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.card,
    borderWidth: 1.5, borderColor: COLORS.border,
    alignItems: "center", justifyContent: "center",
  },
  skipBtn: {
    width:           56,
    height:          56,
    borderRadius:    28,
    backgroundColor: COLORS.card,
    borderWidth:     1.5,
    borderColor:     COLORS.border,
    alignItems:      "center",
    justifyContent:  "center",
    ...SHADOWS.sm,
  },
  applyBtn: {
    width:           64,
    height:          64,
    borderRadius:    32,
    backgroundColor: COLORS.accent,
    alignItems:      "center",
    justifyContent:  "center",
    ...SHADOWS.md,
  },

  empty:     { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: SPACING.xl },
  emptyIcon: {
    width: 84, height: 84, borderRadius: 42,
    backgroundColor: COLORS.primaryLight,
    alignItems: "center", justifyContent: "center",
    marginBottom: SPACING.md,
  },
  emptyTitle: { fontSize: 21, fontWeight: "900", letterSpacing: -0.4, color: COLORS.textPrimary },
  emptySub:   { fontSize: 14, color: COLORS.textSecondary, marginTop: SPACING.sm, textAlign: "center", lineHeight: 21 },
  refreshBtn: {
    flexDirection: "row", alignItems: "center", gap: 7,
    backgroundColor: COLORS.primary, borderRadius: RADIUS.full,
    paddingHorizontal: 22, paddingVertical: 11, marginTop: SPACING.lg,
    ...SHADOWS.sm,
  },
  refreshBtnText: { color: COLORS.onPrimary, fontSize: 14, fontWeight: "700" },
  textBtn:      { marginTop: SPACING.sm, paddingVertical: 8, paddingHorizontal: 16 },
  textBtnText:  { color: COLORS.textSecondary, fontSize: 13.5, fontWeight: "700" },
  undoLink: {
    flexDirection: "row", alignItems: "center", gap: 6, maxWidth: "90%",
    marginTop: SPACING.lg, paddingVertical: 8, paddingHorizontal: 14,
    borderRadius: RADIUS.full, backgroundColor: COLORS.primaryLight,
  },
  undoLinkText: { color: COLORS.primary, fontSize: 13, fontWeight: "800", flexShrink: 1 },
  btnDisabled:  { opacity: 0.4 },
});
