// Surah List Screen - Compact Grid Layout
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../styles/theme';
import { getAllSurahs } from '../services/quranService';
import { surahsMap } from '../data/surahsData';

type RootStackParamList = {
    Home: undefined;
    QuranReader: { surahNumber: number; surahName: string };
};

type SurahListScreenProps = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'Home'>;
};

export const SurahListScreen: React.FC<SurahListScreenProps> = ({ navigation }) => {
    const [surahs, setSurahs] = useState<Array<{ number: number; arabic: string; english: string }>>([]);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const allSurahs = getAllSurahs();
        setSurahs(allSurahs);
    }, []);

    const filteredSurahs = surahs.filter(s =>
        s.arabic.includes(searchQuery) ||
        s.english.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.number.toString().includes(searchQuery)
    );

    const handleSurahPress = (surah: { number: number; arabic: string; english: string }) => {
        // @ts-ignore - params handling
        navigation.navigate('QuranReader', {
            surahNumber: surah.number,
            surahName: surah.arabic
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>الفهرس - 114 سورة</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="ابحث عن سورة..."
                    placeholderTextColor={theme.colors.textSecondary}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    textAlign="right"
                />
            </View>

            {/* Legend */}
            <View style={styles.legend}>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, styles.makkiDot]} />
                    <Text style={styles.legendText}>مكية</Text>
                </View>
                <View style={styles.legendItem}>
                    <View style={[styles.legendDot, styles.madaniDot]} />
                    <Text style={styles.legendText}>مدنية</Text>
                </View>
            </View>

            {/* Grid - RTL flow with flexWrap */}
            <ScrollView contentContainerStyle={styles.gridContainer}>
                <View style={styles.grid}>
                    {filteredSurahs.map(item => {
                        const surahInfo = surahsMap[item.number];
                        const isMakki = surahInfo?.type === 'مكية';

                        return (
                            <TouchableOpacity
                                key={item.number}
                                style={[styles.card, isMakki ? styles.makkiCard : styles.madaniCard]}
                                onPress={() => handleSurahPress(item)}
                            >
                                <Text style={styles.surahNumber}>{item.number}</Text>
                                <Text style={styles.surahName}>{item.arabic}</Text>
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: 16,
        backgroundColor: theme.colors.primary,
    },
    backButton: {
        padding: 8,
    },
    backButtonText: {
        color: '#fff',
        fontSize: 24,
    },
    headerTitle: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
        fontFamily: theme.fonts.arabic,
    },
    searchContainer: {
        padding: 10,
        backgroundColor: theme.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    searchInput: {
        backgroundColor: theme.colors.background,
        padding: 8,
        borderRadius: 8,
        fontSize: 14,
        fontFamily: theme.fonts.arabic,
        textAlign: 'right'
    },
    legend: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
        paddingVertical: 8,
        backgroundColor: theme.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    legendDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
    },
    makkiDot: {
        backgroundColor: '#C8E6C9',
        borderWidth: 1,
        borderColor: '#4CAF50',
    },
    madaniDot: {
        backgroundColor: '#BBDEFB',
        borderWidth: 1,
        borderColor: '#2196F3',
    },
    legendText: {
        fontSize: 12,
        color: theme.colors.text,
    },
    gridContainer: {
        padding: 8,
    },
    grid: {
        flexDirection: 'row-reverse', // RTL - start from right
        flexWrap: 'wrap',
        justifyContent: 'flex-start',
    },
    card: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        margin: 4,
        borderRadius: 8,
        alignItems: 'center',
        ...theme.shadows.small,
    },
    makkiCard: {
        backgroundColor: '#E8F5E9',
        borderWidth: 1,
        borderColor: '#4CAF50',
    },
    madaniCard: {
        backgroundColor: '#E3F2FD',
        borderWidth: 1,
        borderColor: '#2196F3',
    },
    surahNumber: {
        fontSize: 10,
        color: theme.colors.textSecondary,
    },
    surahName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.text,
        fontFamily: theme.fonts.arabic,
    },
});
