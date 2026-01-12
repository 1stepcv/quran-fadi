// Quran Reader Screen
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, Dimensions } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { theme } from '../styles/theme';
import { getVersesBySurah, VerseWithInfo } from '../services/quranService';

type RootStackParamList = {
    SurahList: undefined;
    QuranReader: { surahNumber: number; surahName: string };
};

type QuranReaderScreenProps = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'QuranReader'>;
    route: RouteProp<RootStackParamList, 'QuranReader'>;
};

export const QuranReaderScreen: React.FC<QuranReaderScreenProps> = ({ navigation, route }) => {
    const { surahNumber, surahName } = route.params;
    const [verses, setVerses] = useState<VerseWithInfo[]>([]);

    useEffect(() => {
        const surahVerses = getVersesBySurah(surahNumber);
        setVerses(surahVerses);
    }, [surahNumber]);

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{surahName}</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Content */}
            <ScrollView contentContainerStyle={styles.content}>
                <View style={styles.basmalaContainer}>
                    <Text style={styles.basmalaText}>بِسْمِ ٱللَّهِ ٱLRَّحْمَٰنِ ٱLRَّحِيمِ</Text>
                </View>

                <View style={styles.textContainer}>
                    {verses.map((verse, index) => (
                        <Text key={verse.id} style={styles.verseText}>
                            {verse.text}
                            <Text style={styles.verseNumber}> ﴿{verse.verseKey.split(':')[1]}﴾ </Text>
                        </Text>
                    ))}
                </View>

                {/* Navigation Buttons for Next/Prev Surah? Optional */}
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
        ...theme.shadows.medium,
        zIndex: 10,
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
        fontSize: 24,
        fontWeight: 'bold',
        fontFamily: theme.fonts.arabic,
    },
    content: {
        padding: 16,
        paddingBottom: 40,
    },
    basmalaContainer: {
        alignItems: 'center',
        marginBottom: 24,
        marginTop: 8,
    },
    basmalaText: {
        fontSize: 24,
        color: theme.colors.primaryDark,
        fontFamily: theme.fonts.arabic,
    },
    textContainer: {
        flexDirection: 'row-reverse',
        flexWrap: 'wrap',
        justifyContent: 'center',
    },
    verseText: {
        fontSize: 24,
        lineHeight: 48,
        color: theme.colors.text,
        textAlign: 'justify', // Justify works better for book feel
        fontFamily: theme.fonts.arabic,
        writingDirection: 'rtl'
    },
    verseNumber: {
        fontSize: 18,
        color: theme.colors.primary,
        fontFamily: theme.fonts.arabic,
    }
});
