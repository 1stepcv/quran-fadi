// Quran Mind Map App
// Main entry point with navigation setup
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, Text, ActivityIndicator } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts, Amiri_400Regular, Amiri_700Bold } from '@expo-google-fonts/amiri';
import * as SplashScreen from 'expo-splash-screen';

import { HomeScreen } from './src/screens/HomeScreen';
import { RootSearchScreen } from './src/screens/RootSearchScreen';
import { SurahListScreen } from './src/screens/SurahListScreen';
import { QuranReaderScreen } from './src/screens/QuranReaderScreen';
import { AdvancedFilterScreen } from './src/screens/AdvancedFilterScreen';
import { theme } from './src/styles/theme';

// Prevent auto-hiding splash screen
SplashScreen.preventAutoHideAsync();

// Define navigation types
export type RootStackParamList = {
  Home: undefined;
  RootSearch: {
    root: string;
    searchWord: string;
    derivatives: string[];
    groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>;
  };
  SurahList: undefined;
  QuranReader: { surahNumber: number; surahName: string };
  AdvancedFilter: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

// Loading screen component
const LoadingScreen: React.FC = () => (
  <View style={styles.loadingContainer}>
    <Text style={styles.loadingTitle}>خريطة القرآن</Text>
    <Text style={styles.loadingSubtitle}>Quran Mind Map</Text>
    <ActivityIndicator
      size="large"
      color={theme.colors.primary}
      style={styles.loadingSpinner}
    />
    <Text style={styles.loadingText}>جاري التحميل...</Text>
  </View>
);

export default function App() {
  const [appIsReady, setAppIsReady] = useState(false);

  // Load fonts
  const [fontsLoaded] = useFonts({
    Amiri_400Regular,
    Amiri_700Bold,
  });

  useEffect(() => {
    async function prepare() {
      try {
        // Pre-load any resources here if needed
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const onLayoutRootView = useCallback(async () => {
    if (appIsReady && fontsLoaded) {
      await SplashScreen.hideAsync();
    }
  }, [appIsReady, fontsLoaded]);

  if (!appIsReady || !fontsLoaded) {
    return <LoadingScreen />;
  }

  return (
    <View style={styles.container} onLayout={onLayoutRootView}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Home"
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.colors.background },
              animation: 'slide_from_right',
            }}
          >
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{
                title: 'خريطة القرآن',
              }}
            />
            <Stack.Screen
              name="RootSearch"
              component={RootSearchScreen}
              options={{
                title: 'بحث الجذور',
                animation: 'slide_from_bottom',
              }}
            />
            <Stack.Screen
              name="SurahList"
              component={SurahListScreen}
              options={{
                title: 'فهرس السور',
              }}
            />
            <Stack.Screen
              name="QuranReader"
              component={QuranReaderScreen}
              options={{
                title: 'القرآن الكريم',
              }}
            />
            <Stack.Screen
              name="AdvancedFilter"
              component={AdvancedFilterScreen}
              options={{
                title: 'البحث المتقدم',
                animation: 'slide_from_bottom',
              }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </GestureHandlerRootView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
  },
  loadingTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: theme.colors.primary,
    marginBottom: 8,
  },
  loadingSubtitle: {
    fontSize: 16,
    color: theme.colors.textSecondary,
    marginBottom: 32,
  },
  loadingSpinner: {
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 14,
    color: theme.colors.textLight,
  },
});
