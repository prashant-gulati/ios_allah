import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  TextInput,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import colors from '../theme/colors';

const BASE_URL = 'https://api.alquran.cloud/v1';

const LANGUAGES = [
  { key: 'ar', label: 'العربية', edition: 'quran-uthmani', rtl: true, font: 22 },
  { key: 'en', label: 'English', edition: 'en.sahih', rtl: false, font: 15 },
  { key: 'ur', label: 'اردو', edition: 'ur.ahmedali', rtl: true, font: 16 },
  { key: 'id', label: 'Bahasa', edition: 'id.indonesian', rtl: false, font: 15 },
];

export default function QuranScreen() {
  const [langIndex, setLangIndex] = useState(0);
  const [surahs, setSurahs] = useState([]);
  const [filteredSurahs, setFilteredSurahs] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedSurah, setSelectedSurah] = useState(null);
  const [verses, setVerses] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingVerses, setLoadingVerses] = useState(false);
  const [error, setError] = useState('');
  const [verseError, setVerseError] = useState('');

  const lang = LANGUAGES[langIndex];

  useEffect(() => {
    fetchSurahList();
  }, []);

  useEffect(() => {
    const q = search.toLowerCase();
    setFilteredSurahs(
      q
        ? surahs.filter(
            (s) =>
              s.englishName.toLowerCase().includes(q) ||
              s.name.includes(search) ||
              String(s.number).includes(q)
          )
        : surahs
    );
  }, [search, surahs]);

  // Reload verses when language changes while viewing a surah
  useEffect(() => {
    if (selectedSurah) fetchVerses(selectedSurah.number);
  }, [langIndex]);

  const fetchSurahList = async () => {
    setLoadingList(true);
    setError('');
    try {
      const res = await fetch(`${BASE_URL}/surah`);
      const json = await res.json();
      if (json.code === 200) {
        setSurahs(json.data);
        setFilteredSurahs(json.data);
      } else {
        setError('Failed to load surah list.');
      }
    } catch {
      setError('No internet connection. Please check your network.');
    } finally {
      setLoadingList(false);
    }
  };

  const fetchVerses = async (surahNumber) => {
    setLoadingVerses(true);
    setVerseError('');
    setVerses([]);
    try {
      const res = await fetch(`${BASE_URL}/surah/${surahNumber}/${lang.edition}`);
      const json = await res.json();
      if (json.code === 200) {
        setVerses(json.data.ayahs);
      } else {
        setVerseError('Failed to load this surah.');
      }
    } catch {
      setVerseError('No internet connection.');
    } finally {
      setLoadingVerses(false);
    }
  };

  const openSurah = useCallback(
    (surah) => {
      setSelectedSurah(surah);
      fetchVerses(surah.number);
    },
    [langIndex]
  );

  const goBack = () => {
    setSelectedSurah(null);
    setVerses([]);
  };

  // ── Language selector bar ──
  const LanguageBar = () => (
    <View style={styles.langBar}>
      {LANGUAGES.map((l, i) => (
        <TouchableOpacity
          key={l.key}
          style={[styles.langChip, i === langIndex && styles.langChipActive]}
          onPress={() => setLangIndex(i)}
        >
          <Text style={[styles.langChipText, i === langIndex && styles.langChipTextActive]}>
            {l.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  // ── Surah list ──
  if (!selectedSurah) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <LanguageBar />
        <View style={styles.searchWrapper}>
          <Ionicons name="search-outline" size={16} color={colors.textMuted} style={{ marginRight: 8 }} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search surah…"
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {loadingList ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>Loading surahs…</Text>
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <Text style={{ fontSize: 40 }}>📡</Text>
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryBtn} onPress={fetchSurahList}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.number)}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 20 }}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            renderItem={({ item }) => (
              <TouchableOpacity style={styles.surahRow} onPress={() => openSurah(item)}>
                <View style={styles.surahNumber}>
                  <Text style={styles.surahNumberText}>{item.number}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.surahEnglishName}>{item.englishName}</Text>
                  <Text style={styles.surahMeaning}>{item.englishNameTranslation}</Text>
                </View>
                <View style={{ alignItems: 'flex-end', gap: 4 }}>
                  <Text style={styles.surahArabicName}>{item.name}</Text>
                  <Text style={styles.surahVerseCount}>{item.numberOfAyahs} verses</Text>
                </View>
              </TouchableOpacity>
            )}
          />
        )}
      </View>
    );
  }

  // ── Verse reader ──
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={styles.readerHeader}>
        <TouchableOpacity style={styles.backBtn} onPress={goBack}>
          <Ionicons name="arrow-back" size={20} color={colors.primary} />
          <Text style={styles.backText}>Surahs</Text>
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text style={styles.readerTitle}>{selectedSurah.englishName}</Text>
          <Text style={styles.readerSubtitle}>
            {selectedSurah.name} · {selectedSurah.numberOfAyahs} verses ·{' '}
            {selectedSurah.revelationType}
          </Text>
        </View>
        <View style={{ width: 70 }} />
      </View>

      <LanguageBar />

      {loadingVerses ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      ) : verseError ? (
        <View style={styles.centered}>
          <Text style={{ fontSize: 40 }}>📡</Text>
          <Text style={styles.errorText}>{verseError}</Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => fetchVerses(selectedSurah.number)}
          >
            <Text style={styles.retryText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={verses}
          keyExtractor={(item) => String(item.numberInSurah)}
          contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
          // Bismillah banner for all surahs except At-Tawbah (9)
          ListHeaderComponent={
            selectedSurah.number !== 9 ? (
              <Text style={styles.bismillah}>بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ</Text>
            ) : null
          }
          renderItem={({ item }) => (
            <View style={styles.verseCard}>
              <View style={styles.verseNumber}>
                <Text style={styles.verseNumberText}>{item.numberInSurah}</Text>
              </View>
              <Text
                style={[
                  styles.verseText,
                  { fontSize: lang.font },
                  lang.rtl && styles.rtlText,
                ]}
              >
                {item.text}
              </Text>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 30,
  },
  loadingText: { marginTop: 16, fontSize: 15, color: colors.textSecondary },
  errorText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 28,
    paddingVertical: 10,
    borderRadius: 20,
  },
  retryText: { color: '#fff', fontWeight: '600' },

  langBar: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  langChip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 20,
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  langChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  langChipText: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  langChipTextActive: { color: '#fff' },

  searchWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    margin: 12,
    marginBottom: 4,
    backgroundColor: colors.card,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: colors.textPrimary },

  separator: { height: 1, backgroundColor: colors.border, marginLeft: 68 },
  surahRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
  },
  surahNumber: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.prayerHighlight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.primary + '30',
  },
  surahNumberText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  surahEnglishName: { fontSize: 15, fontWeight: '600', color: colors.textPrimary },
  surahMeaning: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  surahArabicName: { fontSize: 16, color: colors.primary, fontWeight: '500' },
  surahVerseCount: { fontSize: 11, color: colors.textMuted },

  readerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, width: 70 },
  backText: { fontSize: 14, color: colors.primary, fontWeight: '500' },
  readerTitle: { fontSize: 16, fontWeight: '700', color: colors.textPrimary },
  readerSubtitle: { fontSize: 11, color: colors.textMuted, marginTop: 2 },

  bismillah: {
    fontSize: 22,
    color: colors.primary,
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    writingDirection: 'rtl',
  },
  verseCard: {
    flexDirection: 'row',
    marginBottom: 16,
    gap: 10,
    alignItems: 'flex-start',
  },
  verseNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
    flexShrink: 0,
  },
  verseNumberText: { fontSize: 11, fontWeight: '700', color: colors.primary },
  verseText: {
    flex: 1,
    color: colors.textPrimary,
    lineHeight: 28,
  },
  rtlText: {
    textAlign: 'right',
    writingDirection: 'rtl',
  },
});
