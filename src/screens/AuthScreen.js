import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import colors from '../theme/colors';

export default function AuthScreen() {
  const { googleRequest, promptGoogleAsync, signInWithApple } = useAuth();
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [loadingApple, setLoadingApple] = useState(false);
  const [appleAvailable, setAppleAvailable] = useState(false);

  useEffect(() => {
    AppleAuthentication.isAvailableAsync().then(setAppleAvailable);
  }, []);

  async function handleGoogle() {
    setLoadingGoogle(true);
    try {
      await promptGoogleAsync();
    } catch (e) {
      Alert.alert('Sign In Error', e.message);
    } finally {
      setLoadingGoogle(false);
    }
  }

  async function handleApple() {
    setLoadingApple(true);
    try {
      await signInWithApple();
    } catch (e) {
      if (e.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Sign In Error', e.message);
      }
    } finally {
      setLoadingApple(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.basmala}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
        <Text style={styles.appName}>Allah</Text>
        <Text style={styles.tagline}>Your Islamic Companion</Text>
      </View>

      <View style={styles.featuresCard}>
        <FeatureItem icon="compass-outline" label="Qibla Direction" />
        <FeatureItem icon="time-outline" label="Prayer Times" />
        <FeatureItem icon="book-outline" label="Holy Quran" />
      </View>

      <View style={styles.buttonsContainer}>
        <Text style={styles.signInLabel}>Sign in to continue</Text>

        {appleAvailable && (
          <AppleAuthentication.AppleAuthenticationButton
            buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
            buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
            cornerRadius={12}
            style={styles.appleButton}
            onPress={handleApple}
          />
        )}

        <TouchableOpacity
          style={[styles.googleButton, (!googleRequest || loadingGoogle) && styles.buttonDisabled]}
          onPress={handleGoogle}
          disabled={!googleRequest || loadingGoogle}
        >
          {loadingGoogle ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Ionicons name="logo-google" size={20} color={colors.primary} />
              <Text style={styles.googleButtonText}>Continue with Google</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.footer}>By signing in you agree to our Terms of Service</Text>
    </SafeAreaView>
  );
}

function FeatureItem({ icon, label }) {
  return (
    <View style={styles.featureItem}>
      <Ionicons name={icon} size={28} color={colors.gold} />
      <Text style={styles.featureLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 28,
    paddingVertical: 24,
  },
  header: {
    alignItems: 'center',
    marginTop: 24,
  },
  basmala: {
    fontSize: 18,
    color: colors.gold,
    marginBottom: 16,
    textAlign: 'center',
  },
  appName: {
    fontSize: 52,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: 3,
  },
  tagline: {
    fontSize: 15,
    color: colors.goldLight,
    marginTop: 6,
    letterSpacing: 1,
  },
  featuresCard: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    width: '100%',
    backgroundColor: colors.primaryDark,
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 12,
  },
  featureItem: {
    alignItems: 'center',
    gap: 8,
  },
  featureLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    textAlign: 'center',
  },
  buttonsContainer: {
    width: '100%',
    gap: 14,
  },
  signInLabel: {
    color: colors.goldLight,
    textAlign: 'center',
    fontSize: 14,
    marginBottom: 4,
  },
  appleButton: {
    width: '100%',
    height: 52,
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    height: 52,
    gap: 10,
  },
  googleButtonText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  footer: {
    color: colors.goldLight,
    fontSize: 11,
    opacity: 0.7,
    textAlign: 'center',
  },
});
