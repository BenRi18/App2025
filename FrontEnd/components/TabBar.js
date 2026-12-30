// FrontEnd/components/TabBar.js
//
// The bottom bar for both apps, drawn by us rather than by React Navigation.
//
// Why custom: the library puts each icon in a fixed 31×28 box. The old
// highlight pill was wider than that box, so icons, pill and badge were
// positioned against different things and drifted apart (and on some
// devices the icon didn't show at all). Here every tab is an equal-width
// column, and the pill, icon, badge and label are all centred on that one
// column — they can't disagree.
//
// Pass as: <Tab.Navigator tabBar={(p) => <TabBar {...p} />} …>
import React, { useEffect, useRef } from "react";
import { View, Text, StyleSheet, Pressable, Animated } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import TabIcon from "./TabIcon";
import { TAB_ICON_FOR_ROUTE } from "./tabIconShapes";
import { useThemedColors } from "../context/ThemeContext";

const PILL_W = 56;
const PILL_H = 32;
const ICON   = 24;

function TabItem({ label, icon, focused, badge, onPress, onLongPress, a11yLabel, C }) {
  // Pill grows in from the centre when the tab becomes active
  const on = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    Animated.spring(on, { toValue: focused ? 1 : 0, friction: 7, tension: 120, useNativeDriver: true }).start();
  }, [focused, on]);

  const tint = focused ? C.primary : C.textMuted;

  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={a11yLabel ?? label}
      hitSlop={4}
    >
      <View style={styles.iconSlot}>
        <Animated.View
          style={[
            styles.pill,
            { backgroundColor: C.primaryLight, opacity: on, transform: [{ scaleX: on.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }) }] },
          ]}
        />
        <TabIcon name={icon} active={focused} color={tint} accent={C.accent} cutout={C.card} size={ICON} />
        {badge != null ? (
          <View style={[styles.badge, { backgroundColor: C.accent, borderColor: C.card }]}>
            <Text style={[styles.badgeText, { color: C.onAccent }]} numberOfLines={1}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.label, { color: tint }, focused && styles.labelOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

/**
 * @param iconOverrides  optional { RouteName: iconKey } for routes whose name
 *                       is shared but should look different (business Profile)
 */
export default function TabBar({ state, descriptors, navigation, iconOverrides }) {
  const C = useThemedColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { backgroundColor: C.card, paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const focused = state.index === index;
        const label = typeof options.tabBarLabel === "string" ? options.tabBarLabel : options.title ?? route.name;
        const icon = iconOverrides?.[route.name] ?? TAB_ICON_FOR_ROUTE[route.name] ?? "deck";

        const onPress = () => {
          const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            Haptics.selectionAsync?.().catch?.(() => {});
            navigation.navigate(route.name, route.params);
          }
        };
        const onLongPress = () => navigation.emit({ type: "tabLongPress", target: route.key });

        return (
          <TabItem
            key={route.key}
            label={label}
            icon={icon}
            focused={focused}
            badge={options.tabBarBadge}
            onPress={onPress}
            onLongPress={onLongPress}
            a11yLabel={options.tabBarAccessibilityLabel}
            C={C}
          />
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection:        "row",
    paddingTop:           8,
    borderTopLeftRadius:  24,
    borderTopRightRadius: 24,
    elevation:            12,
    shadowColor:          "#6B5B45",
    shadowOpacity:        0.12,
    shadowOffset:         { width: 0, height: -4 },
    shadowRadius:         14,
  },
  // Equal columns: every tab's centre line is exactly width / tabs
  item:     { flex: 1, alignItems: "center" },
  iconSlot: { width: PILL_W, height: PILL_H, alignItems: "center", justifyContent: "center" },
  pill:     { ...StyleSheet.absoluteFillObject, borderRadius: PILL_H / 2 },
  badge: {
    position:          "absolute",
    // Pinned to the icon's top-right corner, not the pill's
    top:               -2,
    left:              PILL_W / 2 + ICON / 2 - 8,
    minWidth:          18,
    height:            18,
    borderRadius:      9,
    borderWidth:       2,
    paddingHorizontal: 4,
    alignItems:        "center",
    justifyContent:    "center",
  },
  badgeText: { color: "#FFF", fontSize: 10, fontWeight: "800", lineHeight: 12 },
  label:     { fontSize: 10.5, fontWeight: "700", marginTop: 4, letterSpacing: 0.1 },
  labelOn:   { fontWeight: "900" },
});
