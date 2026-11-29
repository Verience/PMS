import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreenNative from 'expo-splash-screen';
import { AuthProvider, useAuth } from './src/auth/AuthContext';
import { SplashScreen } from './src/screens/SplashScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { MainTabs } from './src/navigation/MainTabs';
import { ParkingListScreen } from './src/screens/ParkingListScreen';
import { ParkingOnboardingScreen } from './src/screens/ParkingOnboardingScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { NameSetupScreen } from './src/screens/NameSetupScreen';
import { ManageParkingScreen } from './src/screens/ManageParkingScreen';
import { colors } from './src/theme/colors';

SplashScreenNative.preventAutoHideAsync().catch(() => {});

const Stack = createNativeStackNavigator();

function needsDisplayName(user) {
  return !String(user?.displayName || '').trim();
}

function RootNavigator() {
  const { bootstrapping, isAuthenticated, user } = useAuth();
  const [animationDone, setAnimationDone] = useState(false);

  const handleSplashFinished = useCallback(() => {
    setAnimationDone(true);
  }, []);

  // Stay on animated splash until BOTH auth bootstrap and entrance animation finish.
  const showSplash = bootstrapping || !animationDone;

  if (showSplash) {
    return <SplashScreen onFinished={handleSplashFinished} />;
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.secondary },
        headerTintColor: colors.surface,
        headerTitleStyle: { fontWeight: '600', fontSize: 17 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: colors.surface },
      }}
    >
      {isAuthenticated && needsDisplayName(user) ? (
        <Stack.Screen
          name="NameSetup"
          component={NameSetupScreen}
          options={{ headerShown: false }}
        />
      ) : isAuthenticated ? (
        <>
          <Stack.Screen
            name="MainTabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ParkingList"
            component={ParkingListScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ParkingOnboarding"
            component={ParkingOnboardingScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="ManageParking"
            component={ManageParkingScreen}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="Profile"
            component={ProfileScreen}
            options={{ headerShown: false }}
          />
        </>
      ) : (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <View style={{ flex: 1, backgroundColor: colors.surface }}>
        <NavigationContainer>
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      </View>
    </AuthProvider>
  );
}
