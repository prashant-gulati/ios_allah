import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  ActivityIndicator,
  TouchableOpacity,
  Platform,
} from 'react-native';
import * as Location from 'expo-location';
import { calculateQibla, calculateDistance, bearingToCardinal } from '../utils/qibla';
import colors from '../theme/colors';

const COMPASS_SIZE = 280;
const NEEDLE_HEIGHT = 110;

export default function QiblaScreen() {
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [errorMsg, setErrorMsg] = useState('');
  const [qiblaDir, setQiblaDir] = useState(null);
  const [distance, setDistance] = useState(null);
  const [heading, setHeading] = useState(0);

  const headingSub = useRef(null);
  const rotationAnim = useRef(new Animated.Value(0)).current;
  const prevAngle = useRef(0);

  const updateNeedle = useCallback(
    (newHeading) => {
      if (qiblaDir === null) return;
      let target = qiblaDir - newHeading;
      // Shortest rotation path
      let diff = ((target - prevAngle.current + 540) % 360) - 180;
      const newAngle = prevAngle.current + diff;
      prevAngle.current = newAngle;

      Animated.spring(rotationAnim, {
        toValue: newAngle,
        friction: 10,
        tension: 50,
        useNativeDriver: true,
      }).start();
    },
    [qiblaDir, rotationAnim]
  );

  useEffect(() => {
    setup();
    return () => {
      headingSub.current?.remove();
    };
  }, []);

  useEffect(() => {
    if (qiblaDir !== null) {
      updateNeedle(heading);
    }
  }, [qiblaDir]);

  const setup = async () => {
    setStatus('loading');
    const { status: locStatus } = await Location.requestForegroundPermissionsAsync();
    if (locStatus !== 'granted') {
      setErrorMsg('Location permission is required to show the Qibla direction.');
      setStatus('error');
      return;
    }

    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const { latitude, longitude } = loc.coords;
      setQiblaDir(calculateQibla(latitude, longitude));
      setDistance(calculateDistance(latitude, longitude));

      headingSub.current = await Location.watchHeadingAsync((h) => {
        const mag = h.magHeading ?? h.trueHeading ?? 0;
        setHeading(mag);
        updateNeedle(mag);
      });

      setStatus('ready');
    } catch (e) {
      setErrorMsg('Could not get your location. Please try again.');
      setStatus('error');
    }
  };

  const rotate = rotationAnim.interpolate({
    inputRange: [-720, 720],
    outputRange: ['-720deg', '720deg'],
    extrapolate: 'extend',
  });

  if (status === 'loading') {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Finding your location…</Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <View style={styles.centered}>
        <Text style={styles.errorIcon}>📍</Text>
        <Text style={styles.errorText}>{errorMsg}</Text>
        <TouchableOpacity style={styles.retryBtn} onPress={setup}>
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.subtitle}>Point your phone to find the direction of prayer</Text>

      {/* Compass */}
      <View style={styles.compassWrapper}>
        <View style={styles.compass}>
          {/* Cardinal labels */}
          {[
            { label: 'N', style: styles.cardinalN },
            { label: 'S', style: styles.cardinalS },
            { label: 'E', style: styles.cardinalE },
            { label: 'W', style: styles.cardinalW },
          ].map(({ label, style }) => (
            <Text key={label} style={[styles.cardinal, style]}>
              {label}
            </Text>
          ))}

          {/* Tick marks */}
          {Array.from({ length: 36 }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.tick,
                {
                  transform: [
                    { rotate: `${i * 10}deg` },
                    { translateY: -(COMPASS_SIZE / 2 - 12) },
                  ],
                  height: i % 9 === 0 ? 14 : 6,
                  backgroundColor: i % 9 === 0 ? colors.gold : 'rgba(255,255,255,0.3)',
                },
              ]}
            />
          ))}

          {/* Rotating needle */}
          <Animated.View
            style={[styles.needleContainer, { transform: [{ rotate }] }]}
          >
            {/* North (Mecca) end — gold */}
            <View style={styles.needleTop} />
            {/* South end — dark */}
            <View style={styles.needleBottom} />
          </Animated.View>

          {/* Center dot */}
          <View style={styles.centerDot} />

          {/* Kaaba label at top */}
          <Animated.View
            style={[styles.kaabahLabel, { transform: [{ rotate }] }]}
          >
            <Text style={styles.kaabahText}>🕋</Text>
          </Animated.View>
        </View>
      </View>

      {/* Info cards */}
      <View style={styles.infoRow}>
        <View style={styles.infoCard}>
          <Text style={styles.infoValue}>
            {qiblaDir !== null ? `${Math.round(qiblaDir)}°` : '--'}
          </Text>
          <Text style={styles.infoLabel}>Qibla Direction</Text>
        </View>
        <View style={styles.infoCard}>
          <Text style={styles.infoValue}>{bearingToCardinal(qiblaDir ?? 0)}</Text>
          <Text style={styles.infoLabel}>From You</Text>
        </View>
        <View style={styles.infoCard}>
          <Text style={styles.infoValue}>
            {distance ? `${distance.toLocaleString()}` : '--'}
          </Text>
          <Text style={styles.infoLabel}>km to Mecca</Text>
        </View>
      </View>

      <Text style={styles.footer}>
        Al-Masjid al-Haram · Makkah al-Mukarramah
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    paddingTop: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    padding: 30,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 15,
    color: colors.textSecondary,
  },
  errorIcon: { fontSize: 48, marginBottom: 12 },
  errorText: {
    fontSize: 15,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 12,
    borderRadius: 24,
  },
  retryText: { color: '#fff', fontSize: 15, fontWeight: '600' },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 28,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  compassWrapper: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
    marginBottom: 32,
  },
  compass: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    borderRadius: COMPASS_SIZE / 2,
    backgroundColor: colors.compassBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.gold,
    position: 'relative',
    overflow: 'hidden',
  },
  cardinal: {
    position: 'absolute',
    fontSize: 14,
    fontWeight: 'bold',
    color: colors.gold,
  },
  cardinalN: { top: 10, alignSelf: 'center' },
  cardinalS: { bottom: 10, alignSelf: 'center' },
  cardinalE: { right: 10, top: COMPASS_SIZE / 2 - 10 },
  cardinalW: { left: 10, top: COMPASS_SIZE / 2 - 10 },
  tick: {
    position: 'absolute',
    width: 2,
    borderRadius: 1,
    top: COMPASS_SIZE / 2,
  },
  needleContainer: {
    position: 'absolute',
    alignItems: 'center',
    width: 20,
    height: NEEDLE_HEIGHT * 2,
  },
  needleTop: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderBottomWidth: NEEDLE_HEIGHT,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: colors.gold,
  },
  needleBottom: {
    width: 0,
    height: 0,
    borderLeftWidth: 8,
    borderRightWidth: 8,
    borderTopWidth: NEEDLE_HEIGHT,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderTopColor: '#555555',
  },
  centerDot: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
    zIndex: 10,
  },
  kaabahLabel: {
    position: 'absolute',
    top: COMPASS_SIZE / 2 - NEEDLE_HEIGHT - 22,
    zIndex: 5,
  },
  kaabahText: { fontSize: 18 },
  infoRow: {
    flexDirection: 'row',
    gap: 12,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  infoCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  infoValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: 4,
  },
  infoLabel: {
    fontSize: 11,
    color: colors.textMuted,
    textAlign: 'center',
  },
  footer: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 4,
    fontStyle: 'italic',
  },
});
