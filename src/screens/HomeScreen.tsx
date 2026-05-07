// Home Screen - Main search interface with inline results and word popup
import React, { useState, useCallback, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,

    StatusBar,
    ScrollView,
    TouchableOpacity,
    TextInput,
    FlatList,
    Dimensions,
    Modal,
    useWindowDimensions,
    TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { findRoot, getRootData, normalizeArabic } from '../services/rootService';
import { groupVersesByDerivative, searchVerses, getGroupsForKeywords, getVerse, getAdjacentVerse, VerseWithInfo } from '../services/quranService';
import { theme } from '../styles/theme';
import { namesOfAllah } from '../data/namesOfAllah';
import { surahsMap } from '../data/surahsData';
import { commandsAndProhibitions } from '../data/commandsAndProhibitions';

type RootStackParamList = {
    Home: undefined;
    RootSearch: {
        root: string;
        searchWord: string;
        derivatives: string[];
        groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>;
    };
    SurahList: undefined;
    QuranReader: { surahNumber: number; surahName: string };
};

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Home'>;

interface HomeScreenProps {
    navigation: HomeScreenNavigationProp;
}

interface VerseResult {
    verseKey: string;
    text: string;
    surahName: string;
    derivative: string;
    surahType: 'مكية' | 'مدنية';
    prevVerses: VerseWithInfo[];
    nextVerses: VerseWithInfo[];
}

interface PopupVerse {
    verse: VerseWithInfo;
    prevVerses: VerseWithInfo[];
    nextVerses: VerseWithInfo[];
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Sample Allah names for quick search
const sampleAllahNames = ['الرحمن', 'الرحيم', 'الملك', 'القدوس', 'السلام', 'المؤمن', 'العزيز', 'الجبار'];

// Example search words
const exampleSearches = ['الكتاب', 'يؤمنون', 'الصلاة', 'الجنة', 'النار', 'العلم'];

export const HomeScreen: React.FC<HomeScreenProps> = ({ navigation }) => {
    const { width } = useWindowDimensions();
    const isMobile = width < 768;
    const [searchQuery, setSearchQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Search results state
    const [searchResults, setSearchResults] = useState<{
        root: string;
        roots: string[];
        searchWord: string;
        derivatives: string[];
        groupedVerses: Record<string, VerseResult[]>;
    } | null>(null);

    // Filters
    const [selectedDerivatives, setSelectedDerivatives] = useState<Set<string>>(new Set());
    const [surahTypeFilter, setSurahTypeFilter] = useState<'all' | 'مكية' | 'مدنية'>('all');
    const [surahFilterOpen, setSurahFilterOpen] = useState(false);

    // Popup modal state
    const [popupVisible, setPopupVisible] = useState(false);
    const [popupWord, setPopupWord] = useState('');
    const [popupRoot, setPopupRoot] = useState('');
    const [popupVerses, setPopupVerses] = useState<PopupVerse[]>([]);
    const [popupLoading, setPopupLoading] = useState(false);
    // Search history stack for popup navigation
    const [popupHistory, setPopupHistory] = useState<Array<{ word: string; root: string; verses: PopupVerse[] }>>([]);

    const performSearch = useCallback(async (query: string) => {
        if (!query.trim()) return;

        setIsLoading(true);
        setError(null);
        setSelectedDerivatives(new Set());
        setSurahTypeFilter('all');

        try {
            // Split by comma (Latin , or Arabic ،) and trim each word
            const words = query.split(/[,،]/).map(w => w.trim()).filter(w => w.length > 0);

            if (words.length === 0) return;

            // Collect results from all words
            const allGroupedVerses: Record<string, VerseResult[]> = {};
            const allDerivatives: string[] = [];
            const foundRoots: string[] = [];
            const notFound: string[] = [];

            for (const word of words) {
                const root = findRoot(word);

                if (root) {
                    const rootData = getRootData(root);
                    if (rootData) {
                        if (!foundRoots.includes(root)) {
                            foundRoots.push(root);
                        }
                        const groupedVerses = groupVersesByDerivative(root);

                        for (const [deriv, verses] of Object.entries(groupedVerses)) {
                            if (!allGroupedVerses[deriv]) {
                                allDerivatives.push(deriv);
                                allGroupedVerses[deriv] = verses.map(v => {
                                    const surahNum = parseInt(v.verseKey.split(':')[0]);
                                    return {
                                        verseKey: v.verseKey,
                                        text: v.text,
                                        surahName: v.surahNameAr,
                                        derivative: deriv,
                                        surahType: surahsMap[surahNum]?.type || 'مكية',
                                        prevVerses: [],
                                        nextVerses: []
                                    };
                                });
                            }
                        }
                        continue;
                    }
                }

                // Fallback: direct text search for this word
                const directVerses = searchVerses(word);
                if (directVerses.length > 0) {
                    allDerivatives.push(word);
                    allGroupedVerses[word] = directVerses.map(v => {
                        const surahNum = parseInt(v.verseKey.split(':')[0]);
                        return {
                            verseKey: v.verseKey,
                            text: v.text,
                            surahName: v.surahNameAr,
                            derivative: word,
                            surahType: surahsMap[surahNum]?.type || 'مكية' as const,
                            prevVerses: [] as VerseWithInfo[],
                            nextVerses: [] as VerseWithInfo[]
                        };
                    });
                } else {
                    notFound.push(word);
                }
            }

            if (Object.keys(allGroupedVerses).length > 0) {
                const rootDisplay = foundRoots.length > 0 ? foundRoots.join(' ، ') : words.join(' ، ');
                setSearchResults({
                    root: rootDisplay,
                    roots: foundRoots,
                    searchWord: words.join(' ، '),
                    derivatives: allDerivatives,
                    groupedVerses: allGroupedVerses
                });

                if (notFound.length > 0) {
                    setError(`لم يتم العثور على نتائج للكلمات: ${notFound.join('، ')}`);
                }
                return;
            }

            setError(`لم يتم العثور على نتائج للكلمات "${query}"`);
            setSearchResults(null);
        } catch (err) {
            setError('حدث خطأ أثناء البحث');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleSearch = useCallback(() => {
        performSearch(searchQuery);
    }, [searchQuery, performSearch]);

    const handleExamplePress = useCallback((word: string) => {
        setSearchQuery(word);
        performSearch(word);
    }, [performSearch]);

    const handleNamesOfAllah = useCallback(() => {
        navigation.navigate('RootSearch', {
            root: 'أسماء الله الحسنى',
            searchWord: '',
            derivatives: namesOfAllah,
            groupedVerses: getGroupsForKeywords(namesOfAllah)
        });
    }, [navigation]);

    const handleCommandsAndProhibitions = useCallback(() => {
        navigation.navigate('RootSearch', {
            root: 'الأوامر والنواهي',
            searchWord: '',
            derivatives: commandsAndProhibitions,
            groupedVerses: getGroupsForKeywords(commandsAndProhibitions)
        });
    }, [navigation]);

    // Handle word click - show popup instead of changing main search
    const handleWordClick = useCallback(async (word: string) => {
        const cleanWord = word.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '').trim();
        if (cleanWord.length < 2) return;

        // If popup is already open, save current state to history before searching new word
        if (popupVisible && popupWord && popupVerses.length > 0) {
            setPopupHistory(prev => [...prev, { word: popupWord, root: popupRoot, verses: popupVerses }]);
        }

        setPopupWord(word);
        setPopupVisible(true);
        setPopupLoading(true);

        try {
            const root = findRoot(cleanWord);
            setPopupRoot(root || cleanWord);

            let foundVerses: VerseWithInfo[] = [];

            if (root) {
                const rootData = getRootData(root);
                if (rootData && rootData.allVerseRefs) {
                    foundVerses = rootData.allVerseRefs
                        .map(ref => getVerse(ref))
                        .filter((v): v is VerseWithInfo => v !== null);
                }
            }

            if (foundVerses.length === 0) {
                foundVerses = searchVerses(cleanWord);
            }

            setPopupVerses(foundVerses.map(v => ({
                verse: v,
                prevVerses: [],
                nextVerses: []
            })));
        } catch (err) {
            console.error('Error in word popup search:', err);
        } finally {
            setPopupLoading(false);
        }
    }, [popupVisible, popupWord, popupRoot, popupVerses]);

    // Add prev/next verse in main results
    const addVerseToResult = useCallback((verseKey: string, derivative: string, direction: 'prev' | 'next') => {
        if (!searchResults) return;

        setSearchResults(prev => {
            if (!prev) return prev;
            const newGrouped = { ...prev.groupedVerses };
            const derivVerses = [...(newGrouped[derivative] || [])];

            const index = derivVerses.findIndex(v => v.verseKey === verseKey);
            if (index === -1) return prev;

            const item = { ...derivVerses[index] };

            if (direction === 'prev') {
                const earliestKey = item.prevVerses.length > 0
                    ? item.prevVerses[item.prevVerses.length - 1].verseKey
                    : item.verseKey;
                const prevVerse = getAdjacentVerse(earliestKey, 'prev');
                if (prevVerse) {
                    item.prevVerses = [...item.prevVerses, prevVerse];
                }
            } else {
                const latestKey = item.nextVerses.length > 0
                    ? item.nextVerses[item.nextVerses.length - 1].verseKey
                    : item.verseKey;
                const nextVerse = getAdjacentVerse(latestKey, 'next');
                if (nextVerse) {
                    item.nextVerses = [...item.nextVerses, nextVerse];
                }
            }

            derivVerses[index] = item;
            newGrouped[derivative] = derivVerses;
            return { ...prev, groupedVerses: newGrouped };
        });
    }, [searchResults]);

    // Add prev/next verse in popup
    const addVerseToPopup = useCallback((index: number, direction: 'prev' | 'next') => {
        setPopupVerses(prev => {
            const newVerses = [...prev];
            const item = { ...newVerses[index] };

            if (direction === 'prev') {
                const earliestKey = item.prevVerses.length > 0
                    ? item.prevVerses[item.prevVerses.length - 1].verseKey
                    : item.verse.verseKey;
                const prevVerse = getAdjacentVerse(earliestKey, 'prev');
                if (prevVerse) {
                    item.prevVerses = [...item.prevVerses, prevVerse];
                }
            } else {
                const latestKey = item.nextVerses.length > 0
                    ? item.nextVerses[item.nextVerses.length - 1].verseKey
                    : item.verse.verseKey;
                const nextVerse = getAdjacentVerse(latestKey, 'next');
                if (nextVerse) {
                    item.nextVerses = [...item.nextVerses, nextVerse];
                }
            }

            newVerses[index] = item;
            return newVerses;
        });
    }, []);

    const closePopup = useCallback(() => {
        setPopupVisible(false);
        setPopupWord('');
        setPopupRoot('');
        setPopupVerses([]);
        setPopupHistory([]); // Clear history when closing
    }, []);

    // Go back to previous search in popup history
    const goBackInPopupHistory = useCallback(() => {
        if (popupHistory.length === 0) return;
        const prevState = popupHistory[popupHistory.length - 1];
        setPopupWord(prevState.word);
        setPopupRoot(prevState.root);
        setPopupVerses(prevState.verses);
        setPopupHistory(prev => prev.slice(0, -1));
    }, [popupHistory]);

    // Filter and group results by derivative
    const groupedFilteredVerses = useMemo(() => {
        if (!searchResults) return {};

        const result: Record<string, VerseResult[]> = {};

        const derivsToShow = selectedDerivatives.size > 0
            ? Array.from(selectedDerivatives)
            : Object.keys(searchResults.groupedVerses);

        for (const deriv of derivsToShow) {
            let verses = searchResults.groupedVerses[deriv] || [];

            if (surahTypeFilter !== 'all') {
                verses = verses.filter(v => v.surahType === surahTypeFilter);
            }

            if (verses.length > 0) {
                result[deriv] = verses;
            }
        }

        return result;
    }, [searchResults, selectedDerivatives, surahTypeFilter]);

    // Get active derivatives with counts
    const activeDerivatives = useMemo(() => {
        if (!searchResults) return [];
        return searchResults.derivatives.filter(d =>
            searchResults.groupedVerses[d] && searchResults.groupedVerses[d].length > 0
        );
    }, [searchResults]);

    const toggleDerivative = useCallback((deriv: string) => {
        setSelectedDerivatives(prev => {
            const newSet = new Set(prev);
            if (newSet.has(deriv)) {
                newSet.delete(deriv);
            } else {
                newSet.add(deriv);
            }
            return newSet;
        });
    }, []);

    // Render clickable text with highlighting
    // rootsToHighlight: if provided, highlight words whose root matches any of these roots
    const renderClickableText = (text: string, wordsToHighlight: string[], onWordClick: (word: string) => void, rootsToHighlight?: string[]) => {
        // Pre-normalize highlights to avoid recalculating per word
        const normalizedHighlights = wordsToHighlight.map(h => normalizeArabic(h)).filter(h => h.length > 1);
        
        const words = text.split(/(\s+)/);
        return words.map((word, index) => {
            const cleanWord = word.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '');
            let isMatch = false;

            if (cleanWord.trim().length > 1) {
                // Primary: root-based matching (most accurate for Arabic)
                if (rootsToHighlight && rootsToHighlight.length > 0) {
                    const wordRoot = findRoot(cleanWord);
                    if (wordRoot && rootsToHighlight.includes(wordRoot)) {
                        isMatch = true;
                    }
                }

                // Fallback: substring matching with pre-normalized highlights
                if (!isMatch) {
                    const normalizedWord = normalizeArabic(cleanWord);
                    for (const normalizedHighlight of normalizedHighlights) {
                        if (normalizedWord.includes(normalizedHighlight) || normalizedHighlight.includes(normalizedWord)) {
                            isMatch = true;
                            break;
                        }
                    }
                }
            }

            if (word.trim().length > 1) {
                return (
                    <Text
                        key={index}
                        style={isMatch ? styles.highlightedWord : undefined}
                        onPress={() => onWordClick(word)}
                    >
                        {word}
                    </Text>
                );
            }
            return <Text key={index}>{word}</Text>;
        });
    };

    // Render verse card with arrows - verses flow inline
    const renderVerseItem = (item: VerseResult) => {
        const [surah, ayah] = item.verseKey.split(':');
        const highlightList = selectedDerivatives.size > 0 ? Array.from(selectedDerivatives) : (searchResults?.derivatives || [item.derivative]);

        // Build continuous text: prev verses + main verse + next verses
        const allVerses: Array<{ text: string; verseKey: string; isMain?: boolean }> = [
            ...item.prevVerses.slice().reverse().map(v => ({ text: v.text, verseKey: v.verseKey })),
            { text: item.text, verseKey: item.verseKey, isMain: true },
            ...item.nextVerses.map(v => ({ text: v.text, verseKey: v.verseKey }))
        ];

        return (
            <View style={styles.verseCard} key={item.verseKey}>
                {/* Header on the RIGHT side */}
                <View style={styles.verseHeaderRight}>
                    <Text style={styles.verseRef}>
                        {item.prevVerses.length > 0 || item.nextVerses.length > 0
                            ? `آية ${allVerses[0].verseKey.split(':')[1]} - ${allVerses[allVerses.length - 1].verseKey.split(':')[1]}`
                            : `آية ${ayah}`
                        }
                    </Text>
                    <View style={[styles.surahTypeBadge, item.surahType === 'مدنية' && styles.madaniBadge]}>
                        <Text style={styles.surahTypeText}>{item.surahType}</Text>
                    </View>
                    <Text style={styles.surahName}>{item.surahName}</Text>
                </View>

                {/* Verse content with arrows */}
                <View style={styles.verseWithArrows}>
                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => addVerseToResult(item.verseKey, item.derivative, 'next')}
                    >
                        <Text style={styles.arrowText}>◀</Text>
                        {item.nextVerses.length > 0 && (
                            <Text style={styles.arrowCount}>{item.nextVerses.length}</Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.verseContent}>
                        {/* All verses flow as one continuous text */}
                        <Text style={styles.verseText}>
                            {allVerses.map((v, idx) => (
                                <Text key={idx}>
                                    {v.isMain
                                        ? renderClickableText(v.text, highlightList, handleWordClick, searchResults?.roots)
                                        : renderClickableText(v.text, [], handleWordClick)
                                    }
                                    <Text style={v.isMain ? styles.mainVerseNumber : styles.adjacentVerseNumber}>
                                        {' '}﴿{v.verseKey.split(':')[1]}﴾{' '}
                                    </Text>
                                </Text>
                            ))}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => addVerseToResult(item.verseKey, item.derivative, 'prev')}
                    >
                        <Text style={styles.arrowText}>▶</Text>
                        {item.prevVerses.length > 0 && (
                            <Text style={styles.arrowCount}>{item.prevVerses.length}</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    // Render popup verse card - verses flow inline
    const renderPopupVerse = (item: PopupVerse, index: number) => {
        const surahNum = parseInt(item.verse.verseKey.split(':')[0]);
        const ayahNum = item.verse.verseKey.split(':')[1];
        const surahInfo = surahsMap[surahNum];

        // Build continuous text
        const allVerses: Array<{ text: string; verseKey: string; isMain?: boolean }> = [
            ...item.prevVerses.slice().reverse().map(v => ({ text: v.text, verseKey: v.verseKey })),
            { text: item.verse.text, verseKey: item.verse.verseKey, isMain: true },
            ...item.nextVerses.map(v => ({ text: v.text, verseKey: v.verseKey }))
        ];

        return (
            <View key={`popup-${index}`} style={styles.popupVerseCard}>
                <View style={styles.verseHeader}>
                    <View style={styles.verseInfo}>
                        <Text style={styles.surahName}>{surahInfo?.arabic}</Text>
                        <View style={[styles.surahTypeBadge, surahInfo?.type === 'مدنية' && styles.madaniBadge]}>
                            <Text style={styles.surahTypeText}>{surahInfo?.type}</Text>
                        </View>
                        <Text style={styles.verseRef}>
                            {item.prevVerses.length > 0 || item.nextVerses.length > 0
                                ? `آية ${allVerses[0].verseKey.split(':')[1]} - ${allVerses[allVerses.length - 1].verseKey.split(':')[1]}`
                                : `آية ${ayahNum}`
                            }
                        </Text>
                    </View>
                </View>

                <View style={styles.verseWithArrows}>
                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => addVerseToPopup(index, 'next')}
                    >
                        <Text style={styles.arrowText}>◀</Text>
                        {item.nextVerses.length > 0 && (
                            <Text style={styles.arrowCount}>{item.nextVerses.length}</Text>
                        )}
                    </TouchableOpacity>

                    <View style={styles.verseContent}>
                        <Text style={styles.verseText}>
                            {allVerses.map((v, idx) => (
                                <Text key={idx}>
                                    {v.isMain
                                        ? renderClickableText(v.text, [popupWord], handleWordClick, popupRoot ? [popupRoot] : undefined)
                                        : renderClickableText(v.text, [], handleWordClick)
                                    }
                                    <Text style={v.isMain ? styles.mainVerseNumber : styles.adjacentVerseNumber}>
                                        {' '}﴿{v.verseKey.split(':')[1]}﴾{' '}
                                    </Text>
                                </Text>
                            ))}
                        </Text>
                    </View>

                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => addVerseToPopup(index, 'prev')}
                    >
                        <Text style={styles.arrowText}>▶</Text>
                        {item.prevVerses.length > 0 && (
                            <Text style={styles.arrowCount}>{item.prevVerses.length}</Text>
                        )}
                    </TouchableOpacity>
                </View>
            </View>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Top Bar - Search + Buttons */}
            <View style={styles.topBar}>
                <View style={[styles.searchRow, isMobile && styles.searchRowMobile]}>
                    {/* Search Group */}
                    <View style={[styles.searchGroup, isMobile && styles.searchGroupMobile]}>
                        <TextInput
                            style={styles.searchInput}
                            placeholder="ابحث عن كلمة أو عدة كلمات مفصولة بفاصلة..."
                            placeholderTextColor={theme.colors.textSecondary}
                            value={searchQuery}
                            onChangeText={setSearchQuery}
                            onSubmitEditing={handleSearch}
                            returnKeyType="search"
                        />
                        <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
                            <Text style={styles.searchButtonText}>🔍</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Nav Group */}
                    <View style={[styles.navGroup, isMobile && styles.navGroupMobile]}>
                        <TouchableOpacity
                            style={[styles.navButton, isMobile && styles.navButtonMobile]}
                            onPress={() => navigation.navigate('SurahList')}
                        >
                            <Text style={styles.navButtonText}>📖 السور</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[
                                styles.navButton,
                                styles.namesButton,
                                isMobile && styles.navButtonMobile
                            ]}
                            onPress={handleNamesOfAllah}
                        >
                            <Text style={styles.navButtonText}>✨ الأسماء</Text>
                        </TouchableOpacity>

                        <TouchableOpacity
                            style={[
                                styles.navButton,
                                styles.commandsButton,
                                isMobile && styles.navButtonMobile
                            ]}
                            onPress={handleCommandsAndProhibitions}
                        >
                            <Text style={styles.navButtonText}>⚖️ أوامر و نواهي</Text>
                        </TouchableOpacity>

                    </View>
                </View>
            </View>

            {/* Examples Row */}
            <View style={styles.examplesRow}>
                <Text style={styles.examplesLabel}>أمثلة:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.examplesScroll}>
                    {[...exampleSearches, ...sampleAllahNames.slice(0, 4)].map(word => (
                        <TouchableOpacity
                            key={word}
                            style={styles.exampleChip}
                            onPress={() => handleExamplePress(word)}
                        >
                            <Text style={styles.exampleChipText}>{word}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            {/* Main Content */}
            <View style={[styles.mainContent, isMobile && styles.mainContentMobile]}>
                {/* Left Sidebar - Filters */}
                {searchResults && (
                    <View style={[styles.sidebar, isMobile && styles.sidebarMobile]}>
                        {!isMobile && <Text style={styles.sidebarTitle}>تصفية النتائج</Text>}

                        {/* Surah Type Filter */}
                        <View style={[styles.filterSection, isMobile && styles.filterSectionMobile]}>
                            {isMobile ? (
                                <View style={styles.mobileFilterRow}>
                                    <Text style={[styles.filterLabel, styles.filterLabelMobile]}>نوع السورة:</Text>
                                    <View style={styles.dropdownContainerMobile}>
                                        <TouchableOpacity
                                            style={styles.dropdownHeader}
                                            onPress={() => setSurahFilterOpen(!surahFilterOpen)}
                                        >
                                            <Text style={styles.dropdownHeaderText}>
                                                {surahTypeFilter === 'all' ? 'الكل' : surahTypeFilter}
                                            </Text>
                                            <Text style={styles.dropdownArrow}>{surahFilterOpen ? '▲' : '▼'}</Text>
                                        </TouchableOpacity>
                                        {surahFilterOpen && (
                                            <View style={styles.dropdownList}>
                                                {(['all', 'مكية', 'مدنية'] as const).map(type => (
                                                    <TouchableOpacity
                                                        key={type}
                                                        style={[styles.dropdownOption, surahTypeFilter === type && styles.dropdownOptionActive]}
                                                        onPress={() => {
                                                            setSurahTypeFilter(type);
                                                            setSurahFilterOpen(false);
                                                        }}
                                                    >
                                                        <Text style={[styles.dropdownOptionText, surahTypeFilter === type && styles.dropdownOptionTextActive]}>
                                                            {type === 'all' ? 'الكل' : type}
                                                        </Text>
                                                    </TouchableOpacity>
                                                ))}
                                            </View>
                                        )}
                                    </View>
                                </View>
                            ) : (
                                <>
                                    <Text style={styles.filterLabel}>نوع السورة:</Text>
                                    {(['all', 'مكية', 'مدنية'] as const).map(type => (
                                        <TouchableOpacity
                                            key={type}
                                            style={[styles.filterOption, surahTypeFilter === type && styles.filterOptionActive]}
                                            onPress={() => setSurahTypeFilter(type)}
                                        >
                                            <Text style={[styles.filterOptionText, surahTypeFilter === type && styles.filterOptionTextActive]}>
                                                {type === 'all' ? 'الكل' : type}
                                            </Text>
                                        </TouchableOpacity>
                                    ))}
                                </>
                            )}
                        </View>

                        {/* Derivatives Filter */}
                        <View style={[styles.filterSection, isMobile && styles.filterSectionMobile]}>
                            {isMobile ? (
                                <View style={styles.mobileFilterRow}>
                                    <Text style={[styles.filterLabel, styles.filterLabelMobile]}>المشتقات:</Text>
                                    <ScrollView
                                        style={[styles.derivativesList, styles.derivativesListInlineMobile]}
                                        contentContainerStyle={styles.derivativesListContentMobile}
                                        showsHorizontalScrollIndicator={false}
                                        horizontal={true}
                                    >
                                        {activeDerivatives.map(deriv => {
                                            const isSelected = selectedDerivatives.has(deriv);
                                            const count = searchResults.groupedVerses[deriv]?.length || 0;
                                            return (
                                                <TouchableOpacity
                                                    key={deriv}
                                                    style={[
                                                        styles.derivativeFilter,
                                                        isSelected && styles.derivativeFilterActive,
                                                        styles.derivativeFilterMobile
                                                    ]}
                                                    onPress={() => toggleDerivative(deriv)}
                                                >
                                                    <Text style={[styles.derivativeFilterText, isSelected && styles.derivativeFilterTextActive]}>
                                                        {deriv}
                                                    </Text>
                                                    <Text style={[styles.derivativeCount, isSelected && styles.derivativeCountActive]}>
                                                        {count}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </ScrollView>
                                </View>
                            ) : (
                                <>
                                    <View style={styles.filterHeaderRow}>
                                        <Text style={styles.filterLabel}>المشتقات ({activeDerivatives.length}):</Text>
                                        {selectedDerivatives.size > 0 && (
                                            <TouchableOpacity
                                                style={styles.clearFilters}
                                                onPress={() => setSelectedDerivatives(new Set())}
                                            >
                                                <Text style={styles.clearFiltersText}>✕ مسح</Text>
                                            </TouchableOpacity>
                                        )}
                                    </View>

                                    <ScrollView style={styles.derivativesList} showsVerticalScrollIndicator={false}>
                                        {activeDerivatives.map(deriv => {
                                            const isSelected = selectedDerivatives.has(deriv);
                                            const count = searchResults.groupedVerses[deriv]?.length || 0;
                                            return (
                                                <TouchableOpacity
                                                    key={deriv}
                                                    style={[styles.derivativeFilter, isSelected && styles.derivativeFilterActive]}
                                                    onPress={() => toggleDerivative(deriv)}
                                                >
                                                    <Text style={[styles.derivativeFilterText, isSelected && styles.derivativeFilterTextActive]}>
                                                        {deriv}
                                                    </Text>
                                                    <Text style={[styles.derivativeCount, isSelected && styles.derivativeCountActive]}>
                                                        {count}
                                                    </Text>
                                                </TouchableOpacity>
                                            );
                                        })}
                                    </ScrollView>
                                </>
                            )}
                        </View>
                    </View>
                )}

                {/* Results Area */}
                <View style={[styles.resultsArea, !searchResults && styles.resultsAreaFull]}>
                    {error && (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    )}

                    {!searchResults && !error && (
                        <View style={styles.welcomeView}>
                            <Text style={styles.welcomeTitle}>خريطة القرآن</Text>
                            <Text style={styles.welcomeSubtitle}>Quran Mind Map</Text>
                            <Text style={styles.welcomeText}>
                                ابحث عن أي كلمة لاكتشاف جذرها ومشتقاتها في القرآن الكريم
                            </Text>
                            <View style={styles.statsRow}>
                                <View style={styles.statBox}>
                                    <Text style={styles.statNumber}>6236</Text>
                                    <Text style={styles.statLabel}>آية</Text>
                                </View>
                                <View style={styles.statBox}>
                                    <Text style={styles.statNumber}>114</Text>
                                    <Text style={styles.statLabel}>سورة</Text>
                                </View>
                                <View style={styles.statBox}>
                                    <Text style={styles.statNumber}>1922</Text>
                                    <Text style={styles.statLabel}>جذر</Text>
                                </View>
                            </View>
                        </View>
                    )}

                    {searchResults && (
                        <>
                            <View style={styles.resultsHeader}>
                                <Text style={styles.resultsTitle}>
                                    نتائج البحث: {searchResults.searchWord}
                                </Text>
                                <Text style={styles.resultsSubtitle}>
                                    جذر: {searchResults.root} | {Object.values(groupedFilteredVerses).flat().length} آية | اضغط ◀▶ لإضافة آيات
                                </Text>
                            </View>
                            <ScrollView
                                contentContainerStyle={styles.versesList}
                                showsVerticalScrollIndicator={false}
                            >
                                {Object.entries(groupedFilteredVerses).map(([derivative, verses]) => (
                                    <View key={derivative} style={styles.derivativeGroup}>
                                        {/* Derivative header - compact, shown once */}
                                        <View style={styles.derivativeHeaderRow}>
                                            <View style={styles.derivativeHeaderCompact}>
                                                <Text style={styles.derivativeHeaderText}>{derivative}</Text>
                                            </View>
                                            <Text style={styles.derivativeHeaderCount}>{verses.length} آية</Text>
                                        </View>
                                        {/* All verses for this derivative */}
                                        {verses.map(verse => renderVerseItem(verse))}
                                    </View>
                                ))}
                            </ScrollView>
                        </>
                    )}
                </View>
            </View>

            {/* Word Popup Modal */}
            <Modal
                visible={popupVisible}
                animationType="slide"
                transparent={true}
                onRequestClose={closePopup}
            >
                <TouchableOpacity
                    style={styles.modalOverlay}
                    activeOpacity={1}
                    onPress={closePopup}
                >
                    <TouchableWithoutFeedback>
                        <View style={styles.modalContainer}>
                            <View style={styles.modalHeader}>
                                <View style={styles.headerButtons}>
                                    <TouchableOpacity onPress={closePopup} style={styles.closeButton}>
                                        <Text style={styles.closeButtonText}>✕</Text>
                                    </TouchableOpacity>
                                    {popupHistory.length > 0 && (
                                        <TouchableOpacity onPress={goBackInPopupHistory} style={styles.backButton}>
                                            <Text style={styles.backButtonText}>→</Text>
                                        </TouchableOpacity>
                                    )}
                                </View>
                                <View style={styles.modalHeaderContent}>
                                    <Text style={styles.modalTitle}>{popupWord}</Text>
                                    {popupRoot && <Text style={styles.modalSubtitle}>جذر: {popupRoot}</Text>}
                                </View>
                                <View style={styles.resultCount}>
                                    <Text style={styles.resultCountText}>{popupVerses.length} آية</Text>
                                </View>
                            </View>

                            {popupLoading ? (
                                <View style={styles.loadingContainer}>
                                    <Text style={styles.loadingText}>جاري البحث...</Text>
                                </View>
                            ) : (
                                <ScrollView style={styles.modalScroll} contentContainerStyle={styles.modalContent}>
                                    {popupVerses.map((item, index) => renderPopupVerse(item, index))}
                                </ScrollView>
                            )}

                            <View style={styles.modalFooter}>
                                <Text style={styles.modalFooterText}>◀ ▶ أضف آيات | اضغط على كلمة للبحث عنها</Text>
                            </View>
                        </View>
                    </TouchableWithoutFeedback>
                </TouchableOpacity>
            </Modal>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.background,
    },
    topBar: {
        backgroundColor: theme.colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 16,
    },
    searchRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    searchInput: {
        flex: 1,
        backgroundColor: '#fff',
        borderRadius: 8,
        paddingHorizontal: 16,
        paddingVertical: 10,
        fontSize: 16,
        textAlign: 'right',
        writingDirection: 'rtl',
    },
    searchButton: {
        backgroundColor: theme.colors.secondary,
        borderRadius: 8,
        padding: 10,
    },
    searchButtonText: {
        fontSize: 18,
    },
    navButton: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
    },
    namesButton: {
        backgroundColor: theme.colors.secondary,
    },
    commandsButton: {
        backgroundColor: '#7c3aed', // Purple for commands/prohibitions
    },
    advancedButton: {
        backgroundColor: '#7c3aed', // Purple for advanced
    },
    navButtonText: {
        color: '#fff',
        fontSize: 14,
        fontWeight: '600',
    },
    // Responsive Styles
    searchRowMobile: {
        flexDirection: 'column',
        gap: 12,
    },
    searchGroup: {
        flex: 1,
        flexDirection: 'row',
        gap: 8,
    },
    searchGroupMobile: {
        width: '100%',
    },
    navGroup: {
        flexDirection: 'row',
        gap: 8,
    },
    navGroupMobile: {
        width: '100%',
        flexDirection: 'row',
        gap: 8,
    },
    navButtonMobile: {
        flex: 1, // Split width equally
        alignItems: 'center',
        justifyContent: 'center',
    },
    mainContentMobile: {
        flexDirection: 'column',
    },
    sidebarMobile: {
        width: '100%',
        borderRightWidth: 0,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    examplesRow: {
        backgroundColor: theme.colors.surface,
        paddingVertical: 10,
        paddingHorizontal: 16,
        flexDirection: 'row-reverse',
        alignItems: 'center',
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    examplesLabel: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        marginLeft: 10,
    },
    examplesScroll: {
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        flexGrow: 1,
        transform: [{ scaleX: -1 }], // RTL Scroll Hack
    },
    exampleChip: {
        backgroundColor: theme.colors.background,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderWidth: 1,
        borderColor: theme.colors.lineColor,
        transform: [{ scaleX: -1 }], // Unflip text
    },
    exampleChipText: {
        fontSize: 14,
        color: theme.colors.text,
    },
    mainContent: {
        flex: 1,
        flexDirection: 'row',
    },
    sidebar: {
        width: 200,
        backgroundColor: theme.colors.surface,
        borderRightWidth: 1,
        borderRightColor: theme.colors.lineColor,
        padding: 12,
    },
    sidebarTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 16,
        textAlign: 'right',
    },
    filterSection: {
        marginBottom: 20,
    },
    filterSectionMobile: {
        marginBottom: 12,
    },
    filterLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: theme.colors.text,
        marginBottom: 8,
        textAlign: 'right',
    },
    filterLabelMobile: {
        marginBottom: 0,
        marginLeft: 10,
    },
    // Dropdown Styles
    dropdownContainer: {
        width: '100%',
        marginBottom: 8,
    },
    dropdownContainerMobile: {
        width: 120,
    },
    mobileFilterRow: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        marginBottom: 4,
    },
    dropdownHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: theme.colors.background,
        padding: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: theme.colors.lineColor,
    },
    dropdownHeaderText: {
        fontSize: 13,
        color: theme.colors.text,
    },
    dropdownArrow: {
        fontSize: 12,
        color: theme.colors.textSecondary,
    },
    dropdownList: {
        position: 'absolute',
        top: '100%',
        left: 0,
        right: 0,
        backgroundColor: theme.colors.background,
        marginTop: 4,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: theme.colors.lineColor,
        zIndex: 1000,
        elevation: 5,
    },
    dropdownOption: {
        padding: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    dropdownOptionActive: {
        backgroundColor: theme.colors.primary,
    },
    dropdownOptionText: {
        fontSize: 13,
        color: theme.colors.text,
        textAlign: 'right',
    },
    dropdownOptionTextActive: {
        color: '#fff',
    },
    filterOption: {
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        marginBottom: 4,
        backgroundColor: theme.colors.background,
    },
    filterOptionActive: {
        backgroundColor: theme.colors.primary,
    },
    filterOptionText: {
        fontSize: 14,
        color: theme.colors.text,
        textAlign: 'right',
    },
    filterOptionTextActive: {
        color: '#fff',
    },
    filterHeaderRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    filterHeaderRowMobile: {
        flexDirection: 'row-reverse',
    },
    clearFilters: {
        // marginBottom: 8, // Moved to header row
    },
    clearFiltersText: {
        fontSize: 12,
        color: theme.colors.error,
        textAlign: 'right',
    },
    derivativesList: {
        maxHeight: 300,
    },
    derivativesListInlineMobile: {
        flexGrow: 1,
        maxHeight: 40,
        marginRight: 10,
        transform: [{ scaleX: -1 }], // RTL Scroll Hack
    },
    derivativesListMobile: {
        maxHeight: 50,
        flexGrow: 0,
    },
    derivativesListContentMobile: {
        flexDirection: 'row',
        gap: 8,
        alignItems: 'center',
        paddingHorizontal: 4,
        flexGrow: 1,
    },
    derivativeFilter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 6,
        paddingHorizontal: 10,
        borderRadius: 6,
        marginBottom: 4,
        backgroundColor: theme.colors.background,
    },
    derivativeFilterMobile: {
        marginBottom: 0,
        marginRight: 8,
        minWidth: 80,
        transform: [{ scaleX: -1 }], // Unflip text
    },
    derivativeFilterActive: {
        backgroundColor: theme.colors.primary,
    },
    derivativeFilterText: {
        fontSize: 13,
        color: theme.colors.text,
    },
    derivativeFilterTextActive: {
        color: '#fff',
    },
    derivativeCount: {
        fontSize: 11,
        color: theme.colors.textSecondary,
        backgroundColor: theme.colors.lineColor,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
    },
    derivativeCountActive: {
        backgroundColor: 'rgba(255,255,255,0.3)',
        color: '#fff',
    },
    resultsArea: {
        flex: 1,
        padding: 16,
    },
    resultsAreaFull: {
        padding: 24,
    },
    errorContainer: {
        backgroundColor: 'rgba(244, 67, 54, 0.1)',
        borderRadius: 8,
        padding: 12,
        marginBottom: 16,
    },
    errorText: {
        color: theme.colors.error,
        textAlign: 'center',
    },
    welcomeView: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    welcomeTitle: {
        fontSize: 42,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginBottom: 8,
    },
    welcomeSubtitle: {
        fontSize: 18,
        color: theme.colors.secondary,
        marginBottom: 24,
    },
    welcomeText: {
        fontSize: 16,
        color: theme.colors.textSecondary,
        textAlign: 'center',
        maxWidth: 400,
        lineHeight: 24,
    },
    statsRow: {
        flexDirection: 'row',
        gap: 24,
        marginTop: 32,
    },
    statBox: {
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        padding: 16,
        borderRadius: 12,
        minWidth: 80,
    },
    statNumber: {
        fontSize: 28,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    statLabel: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        marginTop: 4,
    },
    resultsHeader: {
        marginBottom: 16,
    },
    resultsTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.colors.text,
        textAlign: 'right',
    },
    resultsSubtitle: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        textAlign: 'right',
        marginTop: 4,
    },
    versesList: {
        paddingBottom: 32,
    },
    verseCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: 12,
        marginBottom: 12,
        overflow: 'hidden',
        ...theme.shadows.small,
    },
    verseWithArrows: {
        flexDirection: 'row',
        alignItems: 'stretch',
    },
    arrowButton: {
        width: 44,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: theme.colors.lineColor,
    },
    arrowText: {
        fontSize: 18,
        color: theme.colors.primary,
    },
    arrowCount: {
        fontSize: 10,
        color: '#fff',
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 8,
        marginTop: 4,
    },
    verseContent: {
        flex: 1,
        padding: 12,
    },
    verseHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    verseInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    surahName: {
        fontSize: 14,
        fontWeight: 'bold',
        color: theme.colors.primary,
    },
    surahTypeBadge: {
        backgroundColor: '#E8F5E9',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 8,
    },
    madaniBadge: {
        backgroundColor: '#E3F2FD',
    },
    surahTypeText: {
        fontSize: 11,
        color: theme.colors.text,
        fontWeight: '600',
    },
    verseRef: {
        fontSize: 12,
        color: theme.colors.textSecondary,
    },
    derivativeBadge: {
        backgroundColor: theme.colors.secondary,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 4,
    },
    derivativeBadgeText: {
        fontSize: 12,
        color: '#fff',
        fontWeight: 'bold',
    },
    verseText: {
        fontSize: 20,
        lineHeight: 36,
        color: theme.colors.text,
        textAlign: 'right',
        fontFamily: theme.fonts.arabic,
    },
    highlightedWord: {
        backgroundColor: 'rgba(212, 175, 55, 0.4)',
        color: theme.colors.primary,
        fontWeight: 'bold',
    },
    adjacentVerse: {
        backgroundColor: 'rgba(212, 175, 55, 0.1)',
        padding: 12,
        borderTopWidth: 1,
        borderBottomWidth: 1,
        borderColor: theme.colors.lineColor,
    },
    adjacentVerseText: {
        fontSize: 18,
        lineHeight: 32,
        color: theme.colors.text,
        textAlign: 'right',
        fontFamily: theme.fonts.arabic,
    },
    adjacentVerseNumber: {
        fontSize: 14,
        color: theme.colors.primary,
    },
    // Modal styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modalContainer: {
        width: SCREEN_WIDTH * 0.9,
        maxHeight: SCREEN_HEIGHT * 0.8,
        backgroundColor: theme.colors.background,
        borderRadius: 16,
        overflow: 'hidden',
    },
    modalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: theme.colors.primary,
    },
    closeButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    closeButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    headerButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    backButton: {
        width: 36,
        height: 36,
        borderRadius: 18,
        backgroundColor: 'rgba(255,255,255,0.3)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButtonText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: 'bold',
    },
    modalHeaderContent: {
        flex: 1,
        alignItems: 'center',
    },
    modalTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#fff',
        fontFamily: theme.fonts.arabic,
    },
    modalSubtitle: {
        fontSize: 14,
        color: theme.colors.secondary,
        marginTop: 4,
    },
    resultCount: {
        backgroundColor: theme.colors.secondary,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 12,
    },
    resultCountText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    loadingContainer: {
        padding: 40,
        alignItems: 'center',
    },
    loadingText: {
        fontSize: 16,
        color: theme.colors.textSecondary,
    },
    modalScroll: {
        flex: 1,
    },
    modalContent: {
        padding: 12,
    },
    popupVerseCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: 12,
        marginBottom: 12,
        overflow: 'hidden',
        ...theme.shadows.small,
    },
    modalFooter: {
        padding: 12,
        backgroundColor: theme.colors.surface,
        borderTopWidth: 1,
        borderTopColor: theme.colors.lineColor,
        alignItems: 'center',
    },
    modalFooterText: {
        fontSize: 12,
        color: theme.colors.textSecondary,
    },
    adjacentVerseInline: {
        color: theme.colors.textSecondary,
    },
    mainVerseNumber: {
        fontSize: 16,
        color: theme.colors.primary,
        fontWeight: 'bold',
    },
    verseHeaderRight: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    derivativeGroup: {
        marginBottom: 24,
    },
    derivativeHeader: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: theme.colors.secondary,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderRadius: 8,
        marginBottom: 8,
    },
    derivativeHeaderRow: {
        flexDirection: 'row-reverse',
        alignItems: 'center',
        gap: 12,
        marginBottom: 8,
    },
    derivativeHeaderCompact: {
        backgroundColor: theme.colors.secondary,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: 20,
    },
    derivativeHeaderText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        fontFamily: theme.fonts.arabic,
    },
    derivativeHeaderCount: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        fontWeight: '500',
    },
});

export default HomeScreen;
