import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AppNavigator from './src/navigation/AppNavigator';
import { ToastProvider } from './src/context/ToastContext';
import { ProjectProvider } from './src/context/ProjectContext';
import { AuthProvider } from './src/context/AuthContext';

if (typeof window !== 'undefined') {
  require('./web-styles.css');
  // Load Albert Sans via link tag (more reliable than CSS @import for web fonts)
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Albert+Sans:ital,wght@0,100..900;1,100..900&display=swap';
  document.head.appendChild(link);
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <ToastProvider>
          <ProjectProvider>
            <View style={styles.root}>
              <StatusBar style="dark" />
              <AppNavigator />
            </View>
          </ProjectProvider>
        </ToastProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, minHeight: 0 },
});
