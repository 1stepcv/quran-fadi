// Advanced Filter Screen - Search verses by AI-analyzed categories
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,

    ScrollView,
    TouchableOpacity,
    FlatList,
    ActivityIndicator,
    useWindowDimensions,
    Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { theme } from '../styles/theme';

// API Base URL - adjust based on environment
// API Base URL - use 127.0.0.1 (localhost) for development
const API_BASE_URL = 'http://127.0.0.1:5000'; // local server
// const API_BASE_URL = 'https://quran-annotation-server.onrender.com'; // production server

type RootStackParamList = {
    Home: undefined;
    AdvancedFilter: undefined;
};

type AdvancedFilterNavigationProp = NativeStackNavigationProp<RootStackParamList, 'AdvancedFilter'>;

interface AdvancedFilterScreenProps {
    navigation: AdvancedFilterNavigationProp;
}

interface FilterOptions {
    linguistic: { discourse_pattern: string[] };
    thematic: { internal_timeline: string[]; target_audience: string[]; argument_type: string[] };
    spatial_emotional: { emotional_state: string[] };
    energetic: { frequency_type: string[]; impact_level: string[] };
    social: { interaction_type: string[]; dimension: string[] };
    classification: { verse_type: string[]; revelation_type: string[]; nature: string[] };
    dialogue_logic: { tone: string[]; parties: string[] };
    universal_laws: { law_type: string[] };
    project_management: { phase: string[] };
}

interface Verse {
    surahNumber: number;
    ayahNumber: number;
    text: string;
    filters: any;
}

interface SearchResult {
    verses: Verse[];
    total: number;
    page: number;
    totalPages: number;
    hasMore: boolean;
}

// Filter categories with Arabic labels
const FILTER_CATEGORIES = [
    { key: 'discourse_pattern', label: 'نمط الخطاب', category: 'linguistic', icon: '📝' },
    { key: 'internal_timeline', label: 'الزمن', category: 'thematic', icon: '⏳' },
    { key: 'target_audience', label: 'المخاطب', category: 'thematic', icon: '👥' },
    { key: 'emotional_state', label: 'الحالة الشعورية', category: 'spatial_emotional', icon: '💭' },
    { key: 'frequency_type', label: 'التواتر الطاقي', category: 'energetic', icon: '⚡' },
    { key: 'impact_level', label: 'شدة الأثر', category: 'energetic', icon: '📊' },
    { key: 'verse_type', label: 'نوع الآية', category: 'classification', icon: '📖' },
    { key: 'revelation_type', label: 'النزول', category: 'classification', icon: '🕌' },
    { key: 'nature', label: 'طبيعة الآية', category: 'classification', icon: '🌟' },
    { key: 'tone', label: 'نبرة الخطاب', category: 'dialogue_logic', icon: '🎭' },
    { key: 'law_type', label: 'السنة الكونية', category: 'universal_laws', icon: '⚖️' },
    { key: 'phase', label: 'مرحلة المشروع', category: 'project_management', icon: '📋' },
];

export const AdvancedFilterScreen: React.FC<AdvancedFilterScreenProps> = ({ navigation }) => {
    const { width } = useWindowDimensions();
    const isMobile = width < 768;

    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(false);
    const [filterOptions, setFilterOptions] = useState<FilterOptions | null>(null);
    const [annotatedCount, setAnnotatedCount] = useState(0);
    const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({});
    const [results, setResults] = useState<SearchResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

    // Fetch available filter options on mount
    useEffect(() => {
        fetchFilterOptions();
    }, []);

    const fetchFilterOptions = async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch(`${API_BASE_URL}/api/ayah/filter-options`);
            if (!response.ok) throw new Error('Failed to fetch filter options');
            const data = await response.json();
            setFilterOptions(data.options);
            setAnnotatedCount(data.annotatedCount);
        } catch (err: any) {
            setError('فشل تحميل خيارات التصفية: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleSearch = async () => {
        if (Object.keys(selectedFilters).length === 0) {
            setError('اختر فلتر واحد على الأقل');
            return;
        }

        try {
            setSearching(true);
            setError(null);
            const response = await fetch(`${API_BASE_URL}/api/ayah/advanced-search`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ filters: selectedFilters, limit: 100 })
            });
            if (!response.ok) throw new Error('Search failed');
            const data = await response.json();
            setResults(data);
        } catch (err: any) {
            setError('فشل البحث: ' + err.message);
        } finally {
            setSearching(false);
        }
    };

    const toggleFilter = (key: string, value: string) => {
        setSelectedFilters(prev => {
            if (prev[key] === value) {
                const { [key]: _, ...rest } = prev;
                return rest;
            }
            return { ...prev, [key]: value };
        });
    };

    const clearFilters = () => {
        setSelectedFilters({});
        setResults(null);
    };

    const getOptionsForFilter = (filterKey: string, category: string): string[] => {
        if (!filterOptions) return [];
        const cat = filterOptions[category as keyof FilterOptions];
        if (!cat) return [];
        return (cat as any)[filterKey] || [];
    };

    const renderFilterChip = (filterDef: typeof FILTER_CATEGORIES[0]) => {
        const options = getOptionsForFilter(filterDef.key, filterDef.category);
        const isSelected = selectedFilters[filterDef.key];
        const isExpanded = expandedCategory === filterDef.key;

        if (options.length === 0) return null;

        return (
            <View key={filterDef.key} style={styles.filterGroup}>
                <TouchableOpacity
                    style={[styles.filterHeader, isSelected && styles.filterHeaderActive]}
                    onPress={() => setExpandedCategory(isExpanded ? null : filterDef.key)}
                >
                    <Text style={styles.filterIcon}>{filterDef.icon}</Text>
                    <Text style={[styles.filterLabel, isSelected && styles.filterLabelActive]}>
                        {filterDef.label}
                    </Text>
                    {isSelected && (
                        <Text style={styles.selectedValue}>: {selectedFilters[filterDef.key]}</Text>
                    )}
                    <Text style={styles.expandArrow}>{isExpanded ? '▲' : '▼'}</Text>
                </TouchableOpacity>

                {isExpanded && (
                    <View style={styles.optionsContainer}>
                        {options.map(option => (
                            <TouchableOpacity
                                key={option}
                                style={[
                                    styles.optionChip,
                                    selectedFilters[filterDef.key] === option && styles.optionChipActive
                                ]}
                                onPress={() => toggleFilter(filterDef.key, option)}
                            >
                                <Text style={[
                                    styles.optionText,
                                    selectedFilters[filterDef.key] === option && styles.optionTextActive
                                ]}>
                                    {option}
                                </Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </View>
        );
    };

    const renderVerse = ({ item }: { item: Verse }) => (
        <View style={styles.verseCard}>
            <View style={styles.verseHeader}>
                <Text style={styles.verseRef}>
                    سورة {item.surahNumber} | آية {item.ayahNumber}
                </Text>
            </View>
            <Text style={styles.verseText}>{item.text}</Text>
            {item.filters?.classification?.nature && (
                <Text style={styles.verseNature}>
                    {item.filters.classification.nature}
                </Text>
            )}
        </View>
    );

    if (loading) {
        return (
            <SafeAreaView style={styles.container}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color={theme.colors.primary} />
                    <Text style={styles.loadingText}>جاري تحميل الفلاتر...</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <Text style={styles.backButtonText}>← رجوع</Text>
                </TouchableOpacity>
                <Text style={styles.headerTitle}>🔬 البحث المتقدم</Text>
                <Text style={styles.headerSubtitle}>
                    {annotatedCount} آية محللة
                </Text>
            </View>

            {/* Error Message */}
            {error && (
                <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>{error}</Text>
                </View>
            )}

            {/* Main Content */}
            <View style={[styles.mainContent, isMobile && styles.mainContentMobile]}>
                {/* Filters Panel */}
                <ScrollView style={[styles.filtersPanel, isMobile && styles.filtersPanelMobile]}>
                    <Text style={styles.sectionTitle}>اختر الفلاتر</Text>

                    {/* Selected Filters Summary */}
                    {Object.keys(selectedFilters).length > 0 && (
                        <View style={styles.selectedSummary}>
                            <Text style={styles.selectedCount}>
                                {Object.keys(selectedFilters).length} فلتر مختار
                            </Text>
                            <TouchableOpacity onPress={clearFilters}>
                                <Text style={styles.clearButton}>مسح الكل</Text>
                            </TouchableOpacity>
                        </View>
                    )}

                    {/* Filter Categories */}
                    {FILTER_CATEGORIES.map(renderFilterChip)}

                    {/* Search Button */}
                    <TouchableOpacity
                        style={[styles.searchButton, searching && styles.searchButtonDisabled]}
                        onPress={handleSearch}
                        disabled={searching}
                    >
                        {searching ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.searchButtonText}>🔍 بحث</Text>
                        )}
                    </TouchableOpacity>
                </ScrollView>

                {/* Results Panel */}
                <View style={[styles.resultsPanel, isMobile && styles.resultsPanelMobile]}>
                    {results ? (
                        <>
                            <Text style={styles.resultsTitle}>
                                النتائج: {results.total} آية
                            </Text>
                            <FlatList
                                data={results.verses}
                                keyExtractor={(item) => `${item.surahNumber}:${item.ayahNumber}`}
                                renderItem={renderVerse}
                                contentContainerStyle={styles.resultsList}
                            />
                        </>
                    ) : (
                        <View style={styles.emptyResults}>
                            <Text style={styles.emptyIcon}>🔬</Text>
                            <Text style={styles.emptyText}>
                                اختر الفلاتر واضغط بحث لعرض النتائج
                            </Text>
                        </View>
                    )}
                </View>
            </View>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        fontSize: 16,
        color: theme.colors.textSecondary,
    },
    header: {
        backgroundColor: theme.colors.primary,
        padding: 16,
        paddingTop: 20,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    backButton: {
        padding: 8,
    },
    backButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#fff',
    },
    headerSubtitle: {
        fontSize: 12,
        color: 'rgba(255,255,255,0.8)',
    },
    errorContainer: {
        backgroundColor: '#fee2e2',
        padding: 12,
        margin: 8,
        borderRadius: 8,
    },
    errorText: {
        color: '#dc2626',
        textAlign: 'center',
    },
    mainContent: {
        flex: 1,
        flexDirection: 'row',
    },
    mainContentMobile: {
        flexDirection: 'column',
    },
    filtersPanel: {
        width: 320,
        borderRightWidth: 1,
        borderRightColor: '#e5e7eb',
        padding: 16,
        backgroundColor: '#f9fafb',
    },
    filtersPanelMobile: {
        width: '100%',
        maxHeight: 300,
        borderRightWidth: 0,
        borderBottomWidth: 1,
        borderBottomColor: '#e5e7eb',
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.text,
        marginBottom: 16,
        textAlign: 'right',
    },
    selectedSummary: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#dbeafe',
        padding: 10,
        borderRadius: 8,
        marginBottom: 12,
    },
    selectedCount: {
        color: '#1d4ed8',
        fontWeight: 'bold',
    },
    clearButton: {
        color: '#dc2626',
        fontWeight: 'bold',
    },
    filterGroup: {
        marginBottom: 8,
    },
    filterHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 12,
        backgroundColor: '#fff',
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#e5e7eb',
    },
    filterHeaderActive: {
        backgroundColor: '#dbeafe',
        borderColor: '#3b82f6',
    },
    filterIcon: {
        fontSize: 18,
        marginLeft: 8,
    },
    filterLabel: {
        flex: 1,
        fontSize: 14,
        color: theme.colors.text,
        textAlign: 'right',
    },
    filterLabelActive: {
        color: '#1d4ed8',
        fontWeight: 'bold',
    },
    selectedValue: {
        fontSize: 12,
        color: '#3b82f6',
        marginHorizontal: 4,
    },
    expandArrow: {
        fontSize: 12,
        color: '#6b7280',
    },
    optionsContainer: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        padding: 8,
        backgroundColor: '#f3f4f6',
        borderBottomLeftRadius: 8,
        borderBottomRightRadius: 8,
        gap: 6,
    },
    optionChip: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: '#fff',
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#d1d5db',
    },
    optionChipActive: {
        backgroundColor: '#3b82f6',
        borderColor: '#3b82f6',
    },
    optionText: {
        fontSize: 12,
        color: theme.colors.text,
    },
    optionTextActive: {
        color: '#fff',
        fontWeight: 'bold',
    },
    searchButton: {
        backgroundColor: theme.colors.primary,
        padding: 16,
        borderRadius: 12,
        marginTop: 16,
        alignItems: 'center',
    },
    searchButtonDisabled: {
        opacity: 0.6,
    },
    searchButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    resultsPanel: {
        flex: 1,
        padding: 16,
    },
    resultsPanelMobile: {
        flex: 1,
    },
    resultsTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: theme.colors.text,
        marginBottom: 12,
        textAlign: 'right',
    },
    resultsList: {
        paddingBottom: 20,
    },
    emptyResults: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyIcon: {
        fontSize: 64,
        marginBottom: 16,
    },
    emptyText: {
        fontSize: 16,
        color: theme.colors.textSecondary,
        textAlign: 'center',
    },
    verseCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 2,
    },
    verseHeader: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: 8,
    },
    verseRef: {
        fontSize: 12,
        color: theme.colors.primary,
        fontWeight: 'bold',
    },
    verseText: {
        fontSize: 20,
        lineHeight: 36,
        textAlign: 'right',
        color: theme.colors.text,
        fontFamily: 'Amiri_400Regular',
    },
    verseNature: {
        marginTop: 8,
        fontSize: 11,
        color: '#6b7280',
        textAlign: 'right',
        fontStyle: 'italic',
    },
});

export default AdvancedFilterScreen;
