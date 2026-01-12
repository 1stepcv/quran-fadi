// Home Screen - Main search interface
import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    SafeAreaView,
    StatusBar,
    ScrollView,
    Image,
    Dimensions,
    TouchableOpacity,
} from 'react-native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SearchInput, ExampleSearches } from '../components/SearchInput';
import { findRoot, getRootData } from '../services/rootService';
import { groupVersesByDerivative, searchVerses, getGroupsForKeywords } from '../services/quranService';
import { theme } from '../styles/theme';
import { namesOfAllah } from '../data/namesOfAllah';
import { namesHierarchy } from '../data/namesHierarchy';

type RootStackParamList = {
    Home: undefined;
    MindMap: {
        root: string;
        searchWord: string;
        derivatives: string[];
        groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>;
        hierarchyData?: Array<{ name: string; children: string[] }>;
    };
    SurahList: undefined;
    QuranReader: { surahNumber: number; surahName: string };
};

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
    navigation: HomeScreenNavigationProp;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleSearch = useCallback(async (query: string) => {
        setIsLoading(true);
        setError(null);

        try {
            // Find the root of the search word
            const root = findRoot(query);

            if (root) {
                // Get root data
                const rootData = getRootData(root);
                if (rootData) {
                    // Group verses by derivative
                    const groupedVerses = groupVersesByDerivative(root);

                    // Navigate to mind map screen
                    navigation.navigate('MindMap', {
                        root,
                        searchWord: query,
                        derivatives: rootData.derivatives,
                        groupedVerses: Object.fromEntries(
                            Object.entries(groupedVerses).map(([key, verses]) => [
                                key,
                                verses.map(v => ({
                                    verseKey: v.verseKey,
                                    text: v.text,
                                    surahName: v.surahNameAr,
                                })),
                            ])
                        ),
                    });
                    return;
                }
            }

            // Fallback: Search verses directly
            const verses = searchVerses(query);

            if (verses.length > 0) {
                const groupedVerses = {
                    [query]: verses.map(v => ({
                        verseKey: v.verseKey,
                        text: v.text,
                        surahName: v.surahNameAr
                    }))
                };

                navigation.navigate('MindMap', {
                    root: query,
                    searchWord: query,
                    derivatives: [query],
                    groupedVerses,
                });
                return;
            }

            setError(`لم يتم العثور على نتائج للكلمة "${query}"`);
        } catch (err) {
            setError('حدث خطأ أثناء البحث');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, [navigation]);

    const handleNamesOfAllah = useCallback(async () => {
        setIsLoading(true);
        // Use timeout to allow UI to show loading state
        setTimeout(() => {
            try {
                const groups = getGroupsForKeywords(namesOfAllah);
                // Filter out names with no verses (shouldn't happen but good practice)
                const validNames = namesOfAllah.filter(n => groups[n] && groups[n].length > 0);

                navigation.navigate('MindMap', {
                    root: 'أسماء الله الحسنى',
                    searchWord: '',
                    derivatives: validNames,
                    groupedVerses: groups,
                    hierarchyData: namesHierarchy
                });
            } catch (error) {
                console.error("Error processing Names of Allah:", error);
                setError("حدث خطأ أثناء تحميل البيانات");
            } finally {
                setIsLoading(false);
            }
        }, 100);
    }, [navigation]);

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                {/* Header */}
                <View style={styles.header}>
                    <View style={styles.headerDecor} />
                    <Text style={styles.title}>خريطة القرآن</Text>
                    <Text style={styles.subtitle}>Quran Mind Map</Text>
                    <Text style={styles.description}>
                        ابحث عن أي كلمة لاكتشاف جذرها ومشتقاتها في القرآن الكريم
                    </Text>
                </View>

                {/* Search Section */}
                <View style={styles.searchSection}>
                    <SearchInput onSearch={handleSearch} isLoading={isLoading} />

                    {error && (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}
                </View>

                {/* Example Searches */}
                <ExampleSearches onSelect={handleSearch} />

                {/* Quran Reader Link */}
                <View style={{ marginVertical: 20, paddingHorizontal: 20 }}>
                    <TouchableOpacity
                        style={{
                            backgroundColor: theme.colors.secondary,
                            padding: 16,
                            borderRadius: 12,
                            alignItems: 'center',
                            flexDirection: 'row',
                            justifyContent: 'center',
                            ...theme.shadows.medium,
                        }}
                        onPress={() => navigation.navigate('SurahList')}
                    >
                        <Text style={{
                            color: theme.colors.textOnPrimary,
                            fontSize: 18,
                            fontWeight: 'bold',
                            fontFamily: theme.fonts.arabic,
                            marginRight: 8
                        }}>
                            📖 تصفح السور
                        </Text>
                    </TouchableOpacity>

                    {/* Names of Allah Button */}
                    <TouchableOpacity
                        style={{
                            backgroundColor: theme.colors.primary,
                            padding: 16,
                            borderRadius: 12,
                            alignItems: 'center',
                            flexDirection: 'row',
                            justifyContent: 'center',
                            ...theme.shadows.medium,
                            marginTop: 12,
                        }}
                        onPress={handleNamesOfAllah}
                        disabled={isLoading}
                    >
                        <Text style={{
                            color: theme.colors.textOnPrimary,
                            fontSize: 18,
                            fontWeight: 'bold',
                            fontFamily: theme.fonts.arabic,
                            marginRight: 8
                        }}>
                            ✨ أسماء الله الحسنى
                        </Text>
                    </TouchableOpacity>
                </View>

                {/* Info Section */}
                <View style={styles.infoSection}>
                    <View style={styles.infoCard}>
                        <Text style={styles.infoIcon}>🌳</Text>
                        <Text style={styles.infoTitle}>استكشف الجذور</Text>
                        <Text style={styles.infoText}>
                            اكتشف كيف ترتبط الكلمات العربية في القرآن من خلال جذورها الثلاثية
                        </Text>
                    </View>

                    <View style={styles.infoCard}>
                        <Text style={styles.infoIcon}>📖</Text>
                        <Text style={styles.infoTitle}>اقرأ الآيات</Text>
                        <Text style={styles.infoText}>
                            اضغط على أي آية لقراءتها كاملة مع معلومات السورة
                        </Text>
                    </View>

                    <View style={styles.infoCard}>
                        <Text style={styles.infoIcon}>🔍</Text>
                        <Text style={styles.infoTitle}>تصفح المشتقات</Text>
                        <Text style={styles.infoText}>
                            شاهد جميع المشتقات من نفس الجذر وأين وردت في القرآن
                        </Text>
                    </View>
                </View>

                {/* Footer */}
                <View style={styles.footer}>
                    <Text style={styles.footerText}>
                        القرآن الكريم - رواية حفص عن عاصم
                    </Text>
                    <Text style={styles.footerSubtext}>
                        بالتشكيل القرآني الكامل
                    </Text>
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
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 32,
    },
    header: {
        backgroundColor: theme.colors.primary,
        paddingTop: 40,
        paddingBottom: 48,
        paddingHorizontal: 24,
        alignItems: 'center',
        borderBottomLeftRadius: 32,
        borderBottomRightRadius: 32,
        marginBottom: -24,
        zIndex: 1,
    },
    headerDecor: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 4,
        backgroundColor: theme.colors.secondary,
    },
    title: {
        fontSize: 36,
        fontWeight: 'bold',
        color: theme.colors.textOnPrimary,
        writingDirection: 'rtl',
    },
    subtitle: {
        fontSize: 16,
        color: theme.colors.secondary,
        marginTop: 4,
    },
    description: {
        fontSize: 14,
        color: theme.colors.textOnPrimary,
        opacity: 0.9,
        textAlign: 'center',
        marginTop: 16,
        writingDirection: 'rtl',
        lineHeight: 22,
    },
    searchSection: {
        marginTop: 40,
        paddingHorizontal: 0,
    },
    errorContainer: {
        marginTop: 16,
        marginHorizontal: 16,
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderRadius: theme.borderRadius.md,
        padding: 12,
        borderWidth: 1,
        borderColor: theme.colors.error,
    },
    errorText: {
        color: theme.colors.error,
        textAlign: 'center',
        fontSize: 14,
        writingDirection: 'rtl',
    },
    infoSection: {
        paddingHorizontal: 16,
        marginTop: 32,
        gap: 12,
    },
    infoCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        padding: 20,
        flexDirection: 'row',
        alignItems: 'center',
        flexWrap: 'wrap',
        ...theme.shadows.small,
    },
    infoIcon: {
        fontSize: 32,
        marginRight: 16,
    },
    infoTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.text,
        flex: 1,
        writingDirection: 'rtl',
    },
    infoText: {
        fontSize: 13,
        color: theme.colors.textSecondary,
        marginTop: 4,
        width: '100%',
        paddingLeft: 48,
        writingDirection: 'rtl',
        textAlign: 'right',
    },
    footer: {
        marginTop: 40,
        alignItems: 'center',
        paddingVertical: 24,
        borderTopWidth: 1,
        borderTopColor: theme.colors.lineColor,
        marginHorizontal: 16,
    },
    footerText: {
        fontSize: 14,
        color: theme.colors.primary,
        fontWeight: '600',
        writingDirection: 'rtl',
    },
    footerSubtext: {
        fontSize: 12,
        color: theme.colors.textSecondary,
        marginTop: 4,
        writingDirection: 'rtl',
    },
});

export default HomeScreen;
