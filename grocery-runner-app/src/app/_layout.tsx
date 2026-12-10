import { router, Stack } from 'expo-router';
import { useEffect } from 'react';
import { Settings } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider } from '../lib/auth';
import { DEMO, DEMO_DWELL_MS, DEMO_TOUR } from '../lib/demo';
import { FamilyProvider } from '../lib/family';
import { AppUpdatePrompt } from '../lib/appUpdate';
import { LovingPrompt } from '../lib/loving';
import { PlanProvider } from '../lib/plan';
import { RecipeSync } from '../lib/recipeSync';
import { DataProvider, useData } from '../lib/store';
import { useTheme } from '../lib/theme';

/** Screenshot builds only (EXPO_PUBLIC_DEMO=1): walks through the screens so the build machine can photograph each. */
function DemoTour() {
  const { ready } = useData();
  useEffect(() => {
    if (!ready) return;
    const timers = DEMO_TOUR.slice(1).map((route, i) =>
      setTimeout(
        () => {
          if (router.canGoBack()) router.dismissAll();
          setTimeout(() => router.navigate(route as never), 600);
        },
        (i + 1) * DEMO_DWELL_MS,
      ),
    );
    return () => timers.forEach(clearTimeout);
  }, [ready]);
  return null;
}

/** Build screenshots only: `simctl launch <app> -startRoute /cook` opens that screen (launch arguments land in Settings). */
function StartRoute() {
  const { ready } = useData();
  useEffect(() => {
    if (!ready) return;
    let route: unknown;
    try {
      route = Settings.get('startRoute');
    } catch {
      return;
    }
    if (typeof route === 'string' && route.startsWith('/')) setTimeout(() => router.push(route as never), 800);
  }, [ready]);
  return null;
}

export default function RootLayout() {
  const t = useTheme();
  return (
    <AuthProvider>
    <DataProvider>
    <FamilyProvider>
    <PlanProvider>
      <StatusBar style="auto" />
      <RecipeSync />
      <LovingPrompt />
      <AppUpdatePrompt />
      {DEMO ? <DemoTour /> : <StartRoute />}
      <Stack
        screenOptions={{
          headerTintColor: t.primary,
          headerTitleStyle: { color: t.text },
          headerStyle: { backgroundColor: t.bg },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: t.bg },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Shop Stride' }} />
        <Stack.Screen name="route" options={{ title: 'Your route' }} />
        <Stack.Screen name="store" options={{ presentation: 'modal', title: 'Choose store' }} />
        <Stack.Screen name="item/[id]" options={{ presentation: 'modal', title: 'Where is it?' }} />
        <Stack.Screen name="aisle-scan" options={{ presentation: 'modal', title: 'Aisles from screenshots' }} />
        <Stack.Screen name="recipe/[id]" options={{ title: 'Recipe' }} />
        <Stack.Screen name="scan" options={{ presentation: 'modal', title: 'Add a recipe' }} />
        <Stack.Screen name="recipe-new" options={{ presentation: 'modal', title: 'Create your own' }} />
        <Stack.Screen name="account" options={{ presentation: 'modal', title: 'Account' }} />
        <Stack.Screen name="share" options={{ presentation: 'modal', title: 'Share a recipe' }} />
        <Stack.Screen name="family" options={{ presentation: 'modal', title: 'Family list' }} />
        <Stack.Screen name="cook" options={{ title: 'What can I make?' }} />
        <Stack.Screen name="plan-pick" options={{ presentation: 'modal', title: 'Add a meal' }} />
        <Stack.Screen name="deals" options={{ presentation: 'modal', title: 'Store deals' }} />
        <Stack.Screen name="manager" options={{ title: 'For store managers' }} />
        <Stack.Screen name="manage-store" options={{ title: 'Your store' }} />
        <Stack.Screen name="store-admin" options={{ title: 'Approve managers' }} />
      </Stack>
    </PlanProvider>
    </FamilyProvider>
    </DataProvider>
    </AuthProvider>
  );
}
