import React from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';

import QiblaScreen from './src/screens/QiblaScreen';
import PrayerTimesScreen from './src/screens/PrayerTimesScreen';
import QuranScreen from './src/screens/QuranScreen';
import AuthScreen from './src/screens/AuthScreen';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import colors from './src/theme/colors';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const Tab = createBottomTabNavigator();

function AppNavigator() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.primary }}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold', fontSize: 18 },
          tabBarStyle: {
            backgroundColor: colors.tabBar,
            borderTopColor: colors.border,
            paddingBottom: 5,
            height: 60,
          },
          tabBarActiveTintColor: colors.tabBarActive,
          tabBarInactiveTintColor: colors.tabBarInactive,
          tabBarLabelStyle: { fontSize: 11, marginBottom: 3 },
          tabBarIcon: ({ focused, color, size }) => {
            const icons = {
              Qibla: focused ? 'compass' : 'compass-outline',
              Prayers: focused ? 'time' : 'time-outline',
              Quran: focused ? 'book' : 'book-outline',
            };
            return <Ionicons name={icons[route.name]} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen
          name="Qibla"
          component={QiblaScreen}
          options={{ title: 'Qibla', headerTitle: '🕌 Qibla Direction' }}
        />
        <Tab.Screen
          name="Prayers"
          component={PrayerTimesScreen}
          options={{ title: 'Prayers', headerTitle: '🕐 Prayer Times' }}
        />
        <Tab.Screen
          name="Quran"
          component={QuranScreen}
          options={{ title: 'Quran', headerTitle: '📖 Holy Quran' }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <AuthProvider>
        <AppNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
