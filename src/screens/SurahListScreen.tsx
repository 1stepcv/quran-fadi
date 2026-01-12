// Surah List Screen
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, SafeAreaView, StatusBar, TextInput } from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../styles/theme';
import { getAllSurahs } from '../services/quranService';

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

    const renderItem = ({ item }: { item: { number: number; arabic: string; english: string } }) => (
        <TouchableOpacity style={styles.itemContainer} onPress={() => handleSurahPress(item)}>
            <View style={styles.numberBadge}>
                <Text style={styles.numberText}>{item.number}</Text>
            </View>
            <View style={styles.textContainer}>
                <Text style={styles.arabicName}>{item.arabic}</Text>
                <Text style={styles.englishName}>{item.english}</Text>
            </View>
        </TouchableOpacity>
    );

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>الفهرس</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Search */}
            <View style={styles.searchContainer}>
                <TextInput
                    style={styles.searchInput}
                    placeholder="ابحث عن سورة..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    textAlign="right"
                />
            </View>

            <FlatList
                data={filteredSurahs}
                renderItem={renderItem}
                keyExtractor={item => item.number.toString()}
                contentContainerStyle={styles.listContent}
            />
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
        padding: 16,
        backgroundColor: theme.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    searchInput: {
        backgroundColor: theme.colors.background,
        padding: 12,
        borderRadius: 8,
        fontSize: 16,
        fontFamily: theme.fonts.arabic,
        textAlign: 'right'
    },
    listContent: {
        padding: 8,
    },
    itemContainer: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        padding: 16,
        backgroundColor: theme.colors.surface,
        marginBottom: 8,
        borderRadius: 8,
        ...theme.shadows.small,
    },
    numberBadge: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: theme.colors.primaryLight,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 16,
    },
    numberText: {
        color: theme.colors.primaryDark,
        fontWeight: 'bold',
    },
    textContainer: {
        flex: 1,
        alignItems: 'flex-end',
    },
    arabicName: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.text,
        fontFamily: theme.fonts.arabic,
    },
    englishName: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        marginTop: 4,
    },
});
