// frontend/App.js
import React from "react";
import RootNavigator from "./navigation/RootNavigator";
import AuthProvider from "./context/AuthContext";
import ThemeProvider from "./context/ThemeContext";

export default function App() {
  return (
    // ThemeProvider sits inside AuthProvider because the active palette is
    // derived from the signed-in user's theme choice (or their quiz traits).
    <AuthProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </AuthProvider>
  );
}
