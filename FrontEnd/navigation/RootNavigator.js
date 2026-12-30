// FrontEnd/navigation/RootNavigator.js
// Root navigator — handles auth gate + all push screens (Chat, EditProfile, etc.)
import React, { useContext, useMemo } from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { ActivityIndicator, View }    from "react-native";
import { LinkingConfiguration }       from "./LinkingConfiguration";

import { AuthContext } from "../context/AuthContext";
import { COLORS }      from "../theme";
import { useThemedColors } from "../context/ThemeContext";

// ── Auth screens ────────────────────────────────────────────────────────────
import RoleSelection       from "../screens/auth/RoleSelection";
import LoginScreen         from "../screens/auth/LoginScreen";
import RegisterScreen      from "../screens/auth/RegisterScreen";
import ForgotPasswordScreen from "../screens/auth/ForgotPasswordScreen";
import ResetPasswordScreen from "../screens/auth/ResetPasswordScreen";
import VerifyEmailScreen   from "../screens/auth/VerifyEmailScreen";

// ── Tab navigators ──────────────────────────────────────────────────────────
import UserApp    from "../screens/UserApp";
import BusinessApp from "../screens/BusinessApp";

// ── Push screens (shared, accessible from any tab) ──────────────────────────
import ChatScreen          from "../screens/shared/ChatScreen";
import QuestionnaireScreen from "../screens/user/QuestionnaireScreen";
import EditProfileScreen   from "../screens/shared/EditProfileScreen";
import ChangePasswordScreen from "../screens/shared/ChangePasswordScreen";

const Stack = createNativeStackNavigator();

const HEADER_OPTS = {
  headerStyle:      { backgroundColor: COLORS.card },
  headerTitleStyle: { color: COLORS.textPrimary, fontWeight: "700" },
  headerTintColor:  COLORS.primary,
};

export default function RootNavigator() {
  const { token, role, loading } = useContext(AuthContext);
  // The navigator paints the space behind every screen (and during
  // transitions) — without this, dark mode flashes white between screens
  const C = useThemedColors();
  const navTheme = useMemo(() => {
    const base = C.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: C.primary, background: C.background, card: C.card, text: C.textPrimary, border: C.border, notification: C.accent },
    };
  }, [C]);

  // A session is only usable if we know WHICH app it belongs to. Previously
  // the business app was the else branch, so any token with a missing or
  // unrecognised role dropped a job seeker into the employer screens. Treating
  // an unknown role as "not signed in" sends them to the login screen instead,
  // which is recoverable; the wrong app is not.
  const signedIn = !!token && (role === "user" || role === "business");

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: C.background }}>
        <ActivityIndicator size="large" color={C.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer linking={LinkingConfiguration} theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!signedIn ? (
          // ── Auth group ────────────────────────────────────────────────────
          <>
            <Stack.Screen name="RoleSelection"    component={RoleSelection} />
            <Stack.Screen name="Login"            component={LoginScreen} />
            <Stack.Screen name="Register"         component={RegisterScreen} />
            <Stack.Screen name="ForgotPassword"   component={ForgotPasswordScreen} />
            <Stack.Screen name="ResetPassword"    component={ResetPasswordScreen} />
            <Stack.Screen name="VerifyEmail"      component={VerifyEmailScreen} />
          </>
        ) : role === "user" ? (
          // ── Job seeker app ────────────────────────────────────────────────
          <>
            <Stack.Screen name="UserApp"   component={UserApp} />
            <Stack.Screen
              name="QuestionnaireModal"
              component={QuestionnaireScreen}
              options={{ headerShown: false, presentation: "modal" }}
            />
            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ChangePassword"
              component={ChangePasswordScreen}
              options={{ headerShown: false }}
            />
          </>
        ) : (
          // ── Business app ──────────────────────────────────────────────────
          // Reached only when role === "business"; `signedIn` above guarantees
          // an unknown role can't land here.
          <>
            <Stack.Screen name="BusinessApp" component={BusinessApp} />
            <Stack.Screen
              name="Chat"
              component={ChatScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ChangePassword"
              component={ChangePasswordScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}