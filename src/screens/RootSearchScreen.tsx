// Root Search Screen - Displays verses with root derivations
// Replaces the Mind Map with a cleaner verse-focused view
import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,

    StatusBar,
    TouchableOpacity,
    FlatList,
    ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { theme } from '../styles/theme';
import { primaryNamesOfAllah } from '../data/namesOfAllah';

type RootStackParamList = {
    Home: undefined;
    RootSearch: {
        root: string;
        searchWord: string;
        derivatives: string[];
        groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>;
    };
};

type RootSearchScreenProps = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'RootSearch'>;
    route: RouteProp<RootStackParamList, 'RootSearch'>;
};

interface VerseItem {
    verseKey: string;
    text: string;
    surahName: string;
    derivative: string;
}

export const RootSearchScreen: React.FC<RootSearchScreenProps> = ({ navigation, route }) => {
    const { root, searchWord, derivatives, groupedVerses } = route.params;

    // Track selected derivatives (Set for multi-select)
    const [selectedDerivatives, setSelectedDerivatives] = useState<Set<string>>(new Set());

    // Get all derivatives that have verses
    const activeDerivatives = useMemo(() => {
        return derivatives.filter(d => groupedVerses[d] && groupedVerses[d].length > 0);
    }, [derivatives, groupedVerses]);

    // Flatten verses for display, optionally filtered by selected derivatives
    const versesToShow = useMemo(() => {
        const verses: VerseItem[] = [];
        const seenVerses = new Set<string>(); // Avoid duplicates

        if (selectedDerivatives.size > 0) {
            // Show verses for selected derivatives
            for (const deriv of selectedDerivatives) {
                const derivVerses = groupedVerses[deriv] || [];
                derivVerses.forEach(v => {
                    const key = `${v.verseKey}-${deriv}`;
                    if (!seenVerses.has(key)) {
                        seenVerses.add(key);
                        verses.push({
                            ...v,
                            derivative: deriv
                        });
                    }
                });
            }
        } else {
            // Show all verses grouped by derivative
            for (const [deriv, derivVerses] of Object.entries(groupedVerses)) {
                derivVerses.forEach(v => {
                    verses.push({
                        ...v,
                        derivative: deriv
                    });
                });
            }
        }

        return verses;
    }, [groupedVerses, selectedDerivatives]);

    // Count total verses
    const totalVerses = useMemo(() => {
        return Object.values(groupedVerses).reduce((sum, arr) => sum + arr.length, 0);
    }, [groupedVerses]);

    const handleGoBack = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    const handleDerivativePress = useCallback((derivative: string) => {
        setSelectedDerivatives(prev => {
            const newSet = new Set(prev);
            if (newSet.has(derivative)) {
                newSet.delete(derivative); // Toggle off
            } else {
                newSet.add(derivative); // Toggle on
            }
            return newSet;
        });
    }, []);

    const clearAllSelections = useCallback(() => {
        setSelectedDerivatives(new Set());
    }, []);

    // Highlight the derivative words in verse text
    const highlightWords = (text: string, wordsToHighlight: string[]): React.ReactNode => {
        const words = text.split(/(\s+)/);

        return words.map((word, index) => {
            const cleanWord = word.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '');

            // Check if this word matches any of the highlighted words
            for (const highlightWord of wordsToHighlight) {
                const cleanHighlight = highlightWord.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '');

                const isMatch = cleanWord.includes(cleanHighlight) ||
                    cleanHighlight.includes(cleanWord) ||
                    word.includes(highlightWord);

                if (isMatch && word.trim().length > 1) {
                    return (
                        <Text key={index} style={styles.highlightedWord}>
                            {word}
                        </Text>
                    );
                }
            }
            return <Text key={index}>{word}</Text>;
        });
    };

    // Get the words to highlight (selected derivatives or all if none selected)
    const getHighlightWords = (currentDerivative: string): string[] => {
        if (selectedDerivatives.size > 0) {
            return Array.from(selectedDerivatives);
        }
        return [currentDerivative];
    };

    const renderVerseItem = ({ item, index }: { item: VerseItem; index: number }) => {
        const [surah, ayah] = item.verseKey.split(':');
        const highlightList = getHighlightWords(item.derivative);

        return (
            <View style={styles.verseCard}>
                {/* Verse Header */}
                <View style={styles.verseHeader}>
                    <View style={styles.verseInfo}>
                        <Text style={styles.surahName}>{item.surahName}</Text>
                        <Text style={styles.verseRef}>الآية {ayah}</Text>
                    </View>
                    <View style={styles.derivativeBadge}>
                        <Text style={styles.derivativeBadgeText}>{item.derivative}</Text>
                    </View>
                </View>

                {/* Verse Text */}
                <Text style={styles.verseText}>
                    {highlightWords(item.text, highlightList)}
                </Text>

                {/* Ayah Number */}
                <View style={styles.ayahNumber}>
                    <Text style={styles.ayahNumberText}>{ayah}</Text>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>

                <View style={styles.headerContent}>
                    <Text style={styles.searchWord}>{searchWord || root}</Text>
                    <View style={styles.rootInfo}>
                        <Text style={styles.rootLabel}>جذر:</Text>
                        <Text style={styles.rootText}>{root}</Text>
                    </View>
                </View>

                <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{activeDerivatives.length}</Text>
                        <Text style={styles.statLabel}>مشتقات</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{totalVerses}</Text>
                        <Text style={styles.statLabel}>آيات</Text>
                    </View>
                </View>
            </View>

            {/* Derivatives Wrapping Grid */}
            <View style={styles.derivativesSection}>
                <View style={styles.derivativesHeader}>
                    <Text style={styles.derivativesSectionTitle}>المشتقات في القرآن:</Text>
                    {selectedDerivatives.size > 0 && (
                        <TouchableOpacity
                            style={styles.clearFilter}
                            onPress={clearAllSelections}
                        >
                            <Text style={styles.clearFilterText}>✕ إظهار الكل ({selectedDerivatives.size})</Text>
                        </TouchableOpacity>
                    )}
                </View>
                <ScrollView
                    style={styles.derivativesScroll}
                    contentContainerStyle={styles.derivativesWrap}
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                >
                    {activeDerivatives.map((item) => {
                        const isSelected = selectedDerivatives.has(item);
                        const isPrimary = primaryNamesOfAllah.includes(item);
                        const verseCount = groupedVerses[item]?.length || 0;

                        return (
                            <TouchableOpacity
                                key={item}
                                style={[
                                    styles.derivativeChip,
                                    isPrimary && styles.derivativeChipGold,
                                    isSelected && styles.derivativeChipSelected
                                ]}
                                onPress={() => handleDerivativePress(item)}
                            >
                                <Text style={[
                                    styles.derivativeText,
                                    isPrimary && styles.derivativeTextGold,
                                    isSelected && styles.derivativeTextSelected
                                ]}>
                                    {item}
                                </Text>
                                <View style={[
                                    styles.derivativeCount,
                                    isPrimary && styles.derivativeCountGold,
                                    isSelected && styles.derivativeCountSelected
                                ]}>
                                    <Text style={[
                                        styles.derivativeCountText,
                                        isPrimary && styles.derivativeCountTextGold,
                                        isSelected && styles.derivativeCountTextSelected
                                    ]}>
                                        {verseCount}
                                    </Text>
                                </View>
                            </TouchableOpacity>
                        );
                    })}
                </ScrollView>
            </View>

            {/* Verses List */}
            <FlatList
                data={versesToShow}
                renderItem={renderVerseItem}
                keyExtractor={(item, index) => `${item.verseKey}-${item.derivative}-${index}`}
                contentContainerStyle={styles.versesList}
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                    <View style={styles.emptyState}>
                        <Text style={styles.emptyStateText}>لا توجد آيات</Text>
                    </View>
                }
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
        backgroundColor: theme.colors.primary,
        paddingTop: 16,
        paddingBottom: 20,
        paddingHorizontal: 16,
        flexDirection: 'row',
        alignItems: 'center',
        ...theme.shadows.medium,
    },
    backButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    backButtonText: {
        fontSize: 24,
        color: theme.colors.textOnPrimary,
        fontWeight: 'bold',
    },
    headerContent: {
        flex: 1,
    },
    searchWord: {
        fontSize: 24,
        fontWeight: 'bold',
        color: theme.colors.textOnPrimary,
        writingDirection: 'rtl',
    },
    rootInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 4,
    },
    rootLabel: {
        fontSize: 12,
        color: theme.colors.textOnPrimary,
        opacity: 0.8,
        marginRight: 8,
    },
    rootText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.secondary,
        writingDirection: 'rtl',
    },
    statsContainer: {
        flexDirection: 'row',
        backgroundColor: 'rgba(255, 255, 255, 0.15)',
        borderRadius: theme.borderRadius.md,
        padding: 12,
    },
    statItem: {
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    statValue: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.colors.secondary,
    },
    statLabel: {
        fontSize: 10,
        color: theme.colors.textOnPrimary,
        opacity: 0.9,
        marginTop: 2,
        writingDirection: 'rtl',
    },
    statDivider: {
        width: 1,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },

    // Derivatives Section - Wrapping Grid
    derivativesSection: {
        backgroundColor: theme.colors.surface,
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
        maxHeight: 180, // Limit height for scrolling
    },
    derivativesHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        marginBottom: 10,
    },
    derivativesSectionTitle: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        writingDirection: 'rtl',
        textAlign: 'right',
    },
    derivativesScroll: {
        flex: 1,
    },
    derivativesWrap: {
        flexDirection: 'row-reverse', // RTL
        flexWrap: 'wrap',
        paddingHorizontal: 12,
        gap: 8,
    },
    derivativeChip: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.background,
        borderRadius: 20,
        paddingVertical: 8,
        paddingHorizontal: 14,
        marginBottom: 4,
        borderWidth: 1,
        borderColor: theme.colors.lineColor,
    },
    derivativeChipSelected: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
    },
    derivativeChipGold: {
        backgroundColor: '#FFF8E1',
        borderColor: '#D4AF37',
        borderWidth: 2,
    },
    derivativeText: {
        fontSize: 15,
        color: theme.colors.text,
        fontWeight: '600',
        writingDirection: 'rtl',
    },
    derivativeTextSelected: {
        color: theme.colors.textOnPrimary,
    },
    derivativeTextGold: {
        color: '#8B6914',
        fontWeight: 'bold',
    },
    derivativeCount: {
        backgroundColor: theme.colors.lineColor,
        borderRadius: 10,
        paddingHorizontal: 6,
        paddingVertical: 2,
        marginLeft: 6,
    },
    derivativeCountSelected: {
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },
    derivativeCountGold: {
        backgroundColor: '#D4AF37',
    },
    derivativeCountText: {
        fontSize: 11,
        color: theme.colors.textSecondary,
        fontWeight: 'bold',
    },
    derivativeCountTextSelected: {
        color: theme.colors.textOnPrimary,
    },
    derivativeCountTextGold: {
        color: '#FFFFFF',
    },
    clearFilter: {
        paddingVertical: 4,
        paddingHorizontal: 8,
        backgroundColor: 'rgba(26, 71, 42, 0.1)',
        borderRadius: 12,
    },
    clearFilterText: {
        fontSize: 12,
        color: theme.colors.primary,
        fontWeight: '600',
    },

    // Verses List
    versesList: {
        padding: 16,
        paddingBottom: 32,
    },
    verseCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        padding: 16,
        marginBottom: 12,
        ...theme.shadows.small,
    },
    verseHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 12,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    verseInfo: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    surahName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.primary,
        writingDirection: 'rtl',
    },
    verseRef: {
        fontSize: 12,
        color: theme.colors.textSecondary,
        marginLeft: 8,
        writingDirection: 'rtl',
    },
    derivativeBadge: {
        backgroundColor: theme.colors.secondary,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    derivativeBadgeText: {
        fontSize: 12,
        color: theme.colors.textOnPrimary,
        fontWeight: 'bold',
        writingDirection: 'rtl',
    },
    verseText: {
        fontSize: 20,
        lineHeight: 36,
        color: theme.colors.text,
        textAlign: 'right',
        writingDirection: 'rtl',
        fontFamily: theme.fonts.arabic,
    },
    highlightedWord: {
        backgroundColor: 'rgba(212, 175, 55, 0.4)',
        color: theme.colors.primary,
        fontWeight: 'bold',
    },
    ayahNumber: {
        position: 'absolute',
        bottom: 8,
        left: 8,
        backgroundColor: theme.colors.primary,
        borderRadius: 12,
        width: 24,
        height: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    ayahNumberText: {
        fontSize: 10,
        color: theme.colors.textOnPrimary,
        fontWeight: 'bold',
    },

    // Empty State
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyStateText: {
        fontSize: 16,
        color: theme.colors.textSecondary,
        writingDirection: 'rtl',
    },
});

export default RootSearchScreen;
