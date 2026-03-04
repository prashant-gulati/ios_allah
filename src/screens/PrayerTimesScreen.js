import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import {
  getPrayerTimes,
  formatTime,
  getNextPrayer,
  getTimeUntil,
  requestNotificationPermission,
  scheduleNotification,
  cancelNotification,
  isNotificationActive,
  reconcileNotifications,
  OFFSETS,
} from '../utils/prayers';
import colors from '../theme/colors';

const PRAYER_ICONS = {
  Fajr: '🌙',
  Dhuhr: '☀️',
  Asr: '🌤️',
  Maghrib: '🌇',
  Isha: '🌃',
};

export default function PrayerTimesScreen() {
  const [status, setStatus] = useState('loading');
  const [prayers, setPrayers] = useState([]);
  const [nextPrayer, setNextPrayer] = useState(null);
  const [locationName, setLocationName] = useState('Your Location');
  const [activeStates, setActiveStates] = useState({});
  const [modalPrayer, setModalPrayer] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [permGranted, setPermGranted] = useState(false);

  useEffect(() => {
    loadPrayerTimes();
  }, []);

  // Refresh countdown every minute
  useEffect(() => {
    const interval = setInterval(() => {
      if (prayers.length) setNextPrayer(getNextPrayer(prayers));
    }, 60000);
    return () => clearInterval(interval);
  }, [prayers]);

  const loadPrayerTimes = async () => {
    setStatus('loading');
    const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
    if (locStatus !== 'granted') {
      setStatus('error');
      return;
    }

    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude, longitude } = loc.coords;

      // Reverse geocode for city name
      const [place] = await Location.reverseGeocodeAsync({ latitude, longitude });
      if (place) {
        setLocationName(place.city || place.region || place.country || 'Your Location');
      }

      const times = getPrayerTimes(latitude, longitude);
      setPrayers(times);
      setNextPrayer(getNextPrayer(times));

      await reconcileNotifications();

      // Load active notification states
      const states = {};
      for (const p of times) {
        states[p.name] = {};
        for (const offset of OFFSETS) {
          states[p.name][offset] = await isNotificationActive(p.name, offset);
        }
      }
      setActiveStates(states);
      setStatus('ready');
    } catch {
      setStatus('error');
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPrayerTimes();
    setRefreshing(false);
  }, []);

  const openNotifModal = async (prayer) => {
    const granted = await requestNotificationPermission();
    setPermGranted(granted);
    if (!granted) {
      Alert.alert(
        'Notifications Disabled',
        'Please enable notifications in your device settings to receive prayer time reminders.',
        [{ text: 'OK' }]
      );
      return;
    }
    setModalPrayer(prayer);
  };

  const toggleNotification = async (prayer, offset) => {
    const currentlyActive = activeStates[prayer.name]?.[offset] ?? false;

    if (currentlyActive) {
      await cancelNotification(prayer.name, offset);
    } else {
      const id = await scheduleNotification(prayer, offset);
      if (!id) {
        Alert.alert('Cannot Schedule', 'This prayer time has already passed for today.');
        return;
      }
    }

    setActiveStates((prev) => ({
      ...prev,
      [prayer.name]: {
        ...prev[prayer.name],
        [offset]: !currentlyActive,
      },
    }));
  };

  const hasAnyNotif = (prayer) =>
    OFFSETS.some((o) => activeStates[prayer.name]?.[o]);

  const offsetLabel = (offset) =>
    offset === 0 ? 'At time' : `${offset} min before`;

  if (status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Calculating prayer times…</Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={{ fontSize: 48 }}>📍</Text>
        <Text style={styles.errorText}>Location access is needed to calculate prayer times.</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={loadPrayerTimes}>
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        {/* Location + Date header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Ionicons name="location-outline" size={14} color={colors.textMuted} />
            <Text style={styles.locationText}>{locationName}</Text>
          </View>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' })}
          </Text>
        </View>

        {/* Next prayer countdown */}
        {nextPrayer && (
          <View style={styles.nextCard}>
            <Text style={styles.nextLabel}>Next Prayer</Text>
            <Text style={styles.nextName}>
              {PRAYER_ICONS[nextPrayer.name]} {nextPrayer.name}
            </Text>
            <Text style={styles.nextTime}>{formatTime(nextPrayer.time)}</Text>
            <Text style={styles.nextCountdown}>
              in {getTimeUntil(nextPrayer.time)}
            </Text>
          </View>
        )}

        {/* Prayer list */}
        <Text style={styles.sectionTitle}>Today's Prayer Times</Text>
        {prayers.map((prayer) => {
          const isPast = prayer.time < new Date();
          const isNext = nextPrayer?.name === prayer.name;
          const hasNotif = hasAnyNotif(prayer);

          return (
            <View
              key={prayer.name}
              style={[
                styles.prayerCard,
                isNext && styles.prayerCardNext,
                isPast && styles.prayerCardPast,
              ]}
            >
              <Text style={styles.prayerIcon}>{PRAYER_ICONS[prayer.name]}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.prayerName, isPast && styles.textMuted]}>
                  {prayer.name}
                </Text>
                <Text style={[styles.prayerTime, isPast && styles.textMuted]}>
                  {formatTime(prayer.time)}
                </Text>
              </View>
              {isPast && <Text style={styles.pastBadge}>Done</Text>}
              <TouchableOpacity
                style={[styles.bellBtn, hasNotif && styles.bellBtnActive]}
                onPress={() => openNotifModal(prayer)}
              >
                <Ionicons
                  name={hasNotif ? 'notifications' : 'notifications-outline'}
                  size={20}
                  color={hasNotif ? '#fff' : colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          );
        })}

        <Text style={styles.footerNote}>
          Pull to refresh · Calculation: Muslim World League
        </Text>
      </ScrollView>

      {/* Notification options modal */}
      <Modal
        visible={!!modalPrayer}
        transparent
        animationType="slide"
        onRequestClose={() => setModalPrayer(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setModalPrayer(null)}
        >
          <View style={styles.modalSheet} onStartShouldSetResponder={() => true}>
            <View style={styles.modalHandle} />
            {modalPrayer && (
              <>
                <Text style={styles.modalTitle}>
                  {PRAYER_ICONS[modalPrayer.name]} {modalPrayer.name} Reminders
                </Text>
                <Text style={styles.modalSubtitle}>
                  Prayer time: {formatTime(modalPrayer.time)}
                </Text>
                {OFFSETS.map((offset) => {
                  const active = activeStates[modalPrayer.name]?.[offset] ?? false;
                  return (
                    <TouchableOpacity
                      key={offset}
                      style={[styles.offsetRow, active && styles.offsetRowActive]}
                      onPress={() => toggleNotification(modalPrayer, offset)}
                    >
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={22}
                        color={active ? colors.primary : colors.border}
                      />
                      <Text style={[styles.offsetLabel, active && styles.offsetLabelActive]}>
                        {offsetLabel(offset)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
                <TouchableOpacity style={styles.doneBtn} onPress={() => setModalPrayer(null)}>
                  <Text style={styles.doneBtnText}>Done</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 32 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 30,
  },
  loadingText: { marginTop: 16, fontSize: 15, color: colors.textSecondary },
  errorText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 24,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryText: { color: '#fff', fontSize: 15, fontWeight: '600' },

  header: { marginBottom: 16 },
  locationText: { fontSize: 13, color: colors.textMuted },
  dateText: { fontSize: 16, fontWeight: '600', color: colors.textPrimary, marginTop: 2 },

  nextCard: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    marginBottom: 24,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  nextLabel: { fontSize: 12, color: 'rgba(255,255,255,0.7)', letterSpacing: 1, marginBottom: 6 },
  nextName: { fontSize: 26, fontWeight: 'bold', color: '#fff', marginBottom: 4 },
  nextTime: { fontSize: 18, color: 'rgba(255,255,255,0.9)', marginBottom: 4 },
  nextCountdown: { fontSize: 13, color: colors.goldLight, fontWeight: '600' },

  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  prayerCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  prayerCardNext: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: colors.prayerHighlight,
  },
  prayerCardPast: { opacity: 0.6 },
  prayerIcon: { fontSize: 24, marginRight: 12 },
  prayerName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  prayerTime: { fontSize: 13, color: colors.textSecondary, marginTop: 2 },
  textMuted: { color: colors.textMuted },
  pastBadge: {
    fontSize: 10,
    color: colors.textMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginRight: 8,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBtnActive: { backgroundColor: colors.primary },
  footerNote: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: 16,
    fontStyle: 'italic',
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 24,
    paddingBottom: 40,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: colors.textPrimary, marginBottom: 4 },
  modalSubtitle: { fontSize: 13, color: colors.textMuted, marginBottom: 20 },
  offsetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: colors.background,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  offsetRowActive: {
    backgroundColor: colors.prayerHighlight,
    borderColor: colors.primary,
  },
  offsetLabel: { fontSize: 15, color: colors.textSecondary, fontWeight: '500' },
  offsetLabelActive: { color: colors.primary, fontWeight: '700' },
  doneBtn: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  doneBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
