// FrontEnd/screens/BusinessApp.js — business shell.
// Tabs: Jobs · Applicants · Matches · Messages · Profile.
// Gated behind the profile-requirements checklist; unread badge on Messages.
import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import TabBar from "../components/TabBar";

import JobListingsScreen      from "./business/JobListingsScreen";
import ApplicantsScreen       from "./business/ApplicantsScreen";
import BusinessMatchesScreen  from "./business/BusinessMatchesScreen";
import BusinessMessagesScreen from "./business/BusinessMessagesScreen";
import BusinessProfileScreen  from "./business/BusinessProfileScreen";
import RequirementsScreen     from "../components/RequirementsScreen";
import { missingRequirements } from "../utils/profileRequirements";
import { useUnreadCount } from "../hooks/useUnreadCount";
import { api } from "../services/api";
import { useThemedColors } from "../context/ThemeContext";

const Tab = createBottomTabNavigator();

// The business Profile tab shows a shopfront rather than a person
const BUSINESS_ICONS = { Profile: "store" };

export default function BusinessApp() {
  const COLORS = useThemedColors();
  const unread = useUnreadCount();

  // ── Requirements gate ──────────────────────────────────────────────────────
  const [ready, setReady] = React.useState(null);

  React.useEffect(() => {
    let alive = true;
    api.get("/auth/me")
      .then(res => (res.ok ? res.json() : null))
      .then(me => {
        if (!alive) return;
        setReady(me ? missingRequirements(me, "business").length === 0 : true);
      })
      .catch(() => alive && setReady(true));   // network issues never lock the app
    return () => { alive = false; };
  }, []);

  if (ready === null) return null;
  if (ready === false) {
    return <RequirementsScreen role="business" onComplete={() => setReady(true)} />;
  }

  return (
    <Tab.Navigator
      // Our own bar (components/TabBar.js) — same layout as the seeker app
      tabBar={(props) => <TabBar {...props} iconOverrides={BUSINESS_ICONS} />}
      screenOptions={() => ({
        headerShown: true,
        headerStyle:        { backgroundColor: COLORS.background },
        headerShadowVisible: false,
        headerTitleStyle:   { color: COLORS.textPrimary, fontWeight: "900", fontSize: 21, letterSpacing: -0.4 },
      })}
    >
      <Tab.Screen name="Jobs"       component={JobListingsScreen} />
      <Tab.Screen name="Applicants" component={ApplicantsScreen} />
      <Tab.Screen name="Matches"    component={BusinessMatchesScreen} />
      <Tab.Screen
        name="Messages"
        component={BusinessMessagesScreen}
        options={unread > 0 ? { tabBarBadge: unread > 9 ? "9+" : unread } : {}}
      />
      <Tab.Screen name="Profile" component={BusinessProfileScreen} />
    </Tab.Navigator>
  );
}
