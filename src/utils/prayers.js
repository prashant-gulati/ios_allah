import { Coordinates, PrayerTimes, CalculationMethod } from 'adhan';
import * as Notifications from 'expo-notifications';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export const PRAYERS = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export const OFFSETS = [0, 5, 10, 15]; // minutes before prayer

export const getPrayerTimes = (latitude, longitude, date = new Date()) => {
  const coordinates = new Coordinates(latitude, longitude);
  const params = CalculationMethod.MuslimWorldLeague();
  const times = new PrayerTimes(coordinates, date, params);

  return [
    { name: 'Fajr', time: times.fajr },
    { name: 'Dhuhr', time: times.dhuhr },
    { name: 'Asr', time: times.asr },
    { name: 'Maghrib', time: times.maghrib },
    { name: 'Isha', time: times.isha },
  ];
};

export const formatTime = (date) =>
  date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

export const getNextPrayer = (prayerTimes) => {
  const now = new Date();
  return prayerTimes.find((p) => p.time > now) || null;
};

export const getTimeUntil = (date) => {
  const diff = date - new Date();
  if (diff <= 0) return null;
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

export const requestNotificationPermission = async () => {
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('prayer-times', {
      name: 'Prayer Times',
      importance: Notifications.AndroidImportance.MAX,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#1B6B32',
      sound: 'default',
    });
  }

  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
};

// Storage key: notif_<PrayerName>_<offset>  → notification ID string or null
const storageKey = (name, offset) => `notif_${name}_${offset}`;

export const getStoredNotifId = async (name, offset) => {
  return AsyncStorage.getItem(storageKey(name, offset));
};

export const scheduleNotification = async (prayer, offset) => {
  const triggerDate = new Date(prayer.time.getTime() - offset * 60 * 1000);
  if (triggerDate <= new Date()) return null;

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: `🕌 ${prayer.name} Prayer`,
      body:
        offset === 0
          ? `It's time for ${prayer.name} prayer`
          : `${prayer.name} prayer in ${offset} minutes`,
      sound: true,
    },
    trigger: { date: triggerDate },
  });

  await AsyncStorage.setItem(storageKey(prayer.name, offset), id);
  return id;
};

export const cancelNotification = async (name, offset) => {
  const id = await AsyncStorage.getItem(storageKey(name, offset));
  if (id) {
    await Notifications.cancelScheduledNotificationAsync(id);
    await AsyncStorage.removeItem(storageKey(name, offset));
  }
};

export const isNotificationActive = async (name, offset) => {
  const id = await AsyncStorage.getItem(storageKey(name, offset));
  return !!id;
};

// Remove AsyncStorage entries whose notification IDs are no longer scheduled in the OS.
// Call this on app load before reading active states.
export const reconcileNotifications = async () => {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const scheduledIds = new Set(scheduled.map((n) => n.identifier));

  const keys = PRAYERS.flatMap((name) => OFFSETS.map((offset) => storageKey(name, offset)));
  const values = await AsyncStorage.multiGet(keys);

  const staleKeys = values
    .filter(([, id]) => id !== null && !scheduledIds.has(id))
    .map(([key]) => key);

  if (staleKeys.length > 0) {
    await AsyncStorage.multiRemove(staleKeys);
  }
};
