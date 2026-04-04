// Quran Reader Screen with clickable words and multi-verse expansion
import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,

    StatusBar,
    Modal,
    FlatList,
    Dimensions
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { theme } from '../styles/theme';
import { getVersesBySurah, VerseWithInfo, searchVerses, getVerse, getAdjacentVerse } from '../services/quranService';
import { findRoot, getRootData } from '../services/rootService';
import { surahsMap } from '../data/surahsData';

type RootStackParamList = {
    SurahList: undefined;
    QuranReader: { surahNumber: number; surahName: string };
};

type QuranReaderScreenProps = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'QuranReader'>;
    route: RouteProp<RootStackParamList, 'QuranReader'>;
};

interface ExpandedVerse {
    verse: VerseWithInfo;
    prevVerses: VerseWithInfo[]; // Array of previous verses (can add multiple)
    nextVerses: VerseWithInfo[]; // Array of next verses (can add multiple)
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const QuranReaderScreen: React.FC<QuranReaderScreenProps> = ({ navigation, route }) => {
    const { surahNumber, surahName } = route.params;
    const [verses, setVerses] = useState<VerseWithInfo[]>([]);

    // Modal state - support stacking modals for word-in-word search
    const [modalStack, setModalStack] = useState<{
        word: string;
        root: string;
        verses: ExpandedVerse[];
        isLoading: boolean;
    }[]>([]);

    useEffect(() => {
        const surahVerses = getVersesBySurah(surahNumber);
        setVerses(surahVerses);
    }, [surahNumber]);

    const searchForWord = useCallback(async (word: string) => {
        const cleanWord = word.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '').trim();
        if (cleanWord.length < 2) return;

        // Add new modal to stack
        setModalStack(prev => [...prev, {
            word,
            root: '',
            verses: [],
            isLoading: true
        }]);

        try {
            const root = findRoot(cleanWord);
            let foundVerses: VerseWithInfo[] = [];

            if (root) {
                const rootData = getRootData(root);
                if (rootData && rootData.allVerseRefs) {
                    foundVerses = rootData.allVerseRefs
                        .slice(0, 50)
                        .map(ref => getVerse(ref))
                        .filter((v): v is VerseWithInfo => v !== null);
                }
            }

            if (foundVerses.length === 0) {
                foundVerses = searchVerses(cleanWord).slice(0, 50);
            }

            const expandedVerses: ExpandedVerse[] = foundVerses.map(verse => ({
                verse,
                prevVerses: [],
                nextVerses: []
            }));

            // Update the last modal in stack
            setModalStack(prev => {
                const newStack = [...prev];
                const lastIndex = newStack.length - 1;
                if (lastIndex >= 0) {
                    newStack[lastIndex] = {
                        word,
                        root: root || cleanWord,
                        verses: expandedVerses,
                        isLoading: false
                    };
                }
                return newStack;
            });
        } catch (err) {
            console.error('Error searching for word:', err);
            // Remove failed modal
            setModalStack(prev => prev.slice(0, -1));
        }
    }, []);

    const handleWordPress = useCallback((word: string) => {
        searchForWord(word);
    }, [searchForWord]);

    const addPrevVerse = useCallback((modalIndex: number, verseIndex: number) => {
        setModalStack(prev => {
            const newStack = [...prev];
            const modal = newStack[modalIndex];
            if (!modal) return prev;

            const newVerses = [...modal.verses];
            const item = { ...newVerses[verseIndex] };

            // Get the earliest verse we have
            const earliestVerse = item.prevVerses.length > 0
                ? item.prevVerses[item.prevVerses.length - 1]
                : item.verse;

            // Get the verse before it
            const prevVerse = getAdjacentVerse(earliestVerse.verseKey, 'prev');
            if (prevVerse) {
                item.prevVerses = [...item.prevVerses, prevVerse];
                newVerses[verseIndex] = item;
                newStack[modalIndex] = { ...modal, verses: newVerses };
            }

            return newStack;
        });
    }, []);

    const addNextVerse = useCallback((modalIndex: number, verseIndex: number) => {
        setModalStack(prev => {
            const newStack = [...prev];
            const modal = newStack[modalIndex];
            if (!modal) return prev;

            const newVerses = [...modal.verses];
            const item = { ...newVerses[verseIndex] };

            // Get the latest verse we have
            const latestVerse = item.nextVerses.length > 0
                ? item.nextVerses[item.nextVerses.length - 1]
                : item.verse;

            // Get the verse after it
            const nextVerse = getAdjacentVerse(latestVerse.verseKey, 'next');
            if (nextVerse) {
                item.nextVerses = [...item.nextVerses, nextVerse];
                newVerses[verseIndex] = item;
                newStack[modalIndex] = { ...modal, verses: newVerses };
            }

            return newStack;
        });
    }, []);

    const closeTopModal = useCallback(() => {
        setModalStack(prev => prev.slice(0, -1));
    }, []);

    const closeAllModals = useCallback(() => {
        setModalStack([]);
    }, []);

    // Render clickable words for a verse
    const renderClickableText = (verse: VerseWithInfo) => {
        const words = verse.text.split(/(\s+)/);

        return (
            <Text style={styles.verseText}>
                {words.map((word, wordIndex) => {
                    const isWordNotSpace = word.trim().length > 0;
                    if (isWordNotSpace) {
                        return (
                            <Text
                                key={wordIndex}
                                style={styles.clickableWord}
                                onPress={() => handleWordPress(word)}
                            >
                                {word}
                            </Text>
                        );
                    }
                    return <Text key={wordIndex}>{word}</Text>;
                })}
                <Text style={styles.verseNumber}> ﴿{verse.verseKey.split(':')[1]}﴾ </Text>
            </Text>
        );
    };

    // Render clickable text in modal with highlighting
    const renderClickableModalText = (text: string, wordToHighlight: string) => {
        const words = text.split(/(\s+)/);
        const cleanHighlight = wordToHighlight.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '');

        return words.map((word, index) => {
            const cleanWord = word.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED]/g, '');
            const isMatch = (cleanWord.includes(cleanHighlight) || cleanHighlight.includes(cleanWord)) && word.trim().length > 1;

            if (word.trim().length > 0) {
                return (
                    <Text
                        key={index}
                        style={isMatch ? styles.highlightedWord : styles.clickableModalWord}
                        onPress={() => handleWordPress(word)}
                    >
                        {word}
                    </Text>
                );
            }
            return <Text key={index}>{word}</Text>;
        });
    };

    // Render adjacent verse (prev/next) with clickable words
    const renderAdjacentVerse = (verse: VerseWithInfo, wordToHighlight: string) => {
        return (
            <Text style={styles.adjacentVerseText}>
                {renderClickableModalText(verse.text, wordToHighlight)}
                <Text style={styles.adjacentVerseNumber}> ﴿{verse.verseKey.split(':')[1]}﴾</Text>
            </Text>
        );
    };

    const renderVerseCard = (
        item: ExpandedVerse,
        verseIndex: number,
        modalIndex: number,
        wordToHighlight: string
    ) => {
        const verse = item.verse;
        const surahNum = parseInt(verse.verseKey.split(':')[0]);
        const ayahNum = verse.verseKey.split(':')[1];
        const surahInfo = surahsMap[surahNum];

        // Build continuous text: prev verses + main verse + next verses
        const allVerses: Array<{ text: string; verseKey: string; isMain?: boolean }> = [
            ...item.prevVerses.slice().reverse().map(v => ({ text: v.text, verseKey: v.verseKey })),
            { text: verse.text, verseKey: verse.verseKey, isMain: true },
            ...item.nextVerses.map(v => ({ text: v.text, verseKey: v.verseKey }))
        ];

        return (
            <View style={styles.verseCard} key={`${verse.verseKey}-${verseIndex}`}>
                {/* Header */}
                <View style={styles.verseHeader}>
                    <View style={styles.verseInfo}>
                        <Text style={styles.surahName}>{surahInfo?.arabic || verse.surahNameAr}</Text>
                        <View style={[
                            styles.surahTypeBadge,
                            surahInfo?.type === 'مدنية' && styles.madaniBadge
                        ]}>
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

                {/* Verse content with arrows */}
                <View style={styles.verseWithArrows}>
                    {/* Left Arrow - Add Next Verse */}
                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => addNextVerse(modalIndex, verseIndex)}
                    >
                        <Text style={styles.arrowText}>◀</Text>
                        {item.nextVerses.length > 0 && (
                            <Text style={styles.arrowCount}>{item.nextVerses.length}</Text>
                        )}
                    </TouchableOpacity>

                    {/* All verses flow as one continuous text */}
                    <View style={styles.verseContent}>
                        <Text style={styles.modalVerseText}>
                            {allVerses.map((v, idx) => (
                                <Text key={idx}>
                                    {v.isMain
                                        ? renderClickableModalText(v.text, wordToHighlight)
                                        : <Text style={styles.adjacentVerseInline}>{v.text}</Text>
                                    }
                                    <Text style={v.isMain ? styles.mainVerseNumber : styles.adjacentVerseNumber}>
                                        {' '}﴿{v.verseKey.split(':')[1]}﴾{' '}
                                    </Text>
                                </Text>
                            ))}
                        </Text>
                    </View>

                    {/* Right Arrow - Add Previous Verse */}
                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => addPrevVerse(modalIndex, verseIndex)}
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

    const renderModal = (modal: typeof modalStack[0], modalIndex: number) => {
        const isTopModal = modalIndex === modalStack.length - 1;

        return (
            <Modal
                key={modalIndex}
                visible={true}
                animationType="slide"
                transparent={true}
                onRequestClose={closeTopModal}
            >
                <View style={[styles.modalOverlay, !isTopModal && styles.hiddenModal]}>
                    <View style={[styles.modalContainer, modalIndex > 0 && styles.nestedModal]}>
                        {/* Modal Header */}
                        <View style={styles.modalHeader}>
                            <TouchableOpacity onPress={closeTopModal} style={styles.closeButton}>
                                <Text style={styles.closeButtonText}>✕</Text>
                            </TouchableOpacity>
                            <View style={styles.modalHeaderContent}>
                                <Text style={styles.modalTitle}>{modal.word}</Text>
                                {modal.root && (
                                    <Text style={styles.modalSubtitle}>جذر: {modal.root}</Text>
                                )}
                            </View>
                            <View style={styles.headerButtons}>
                                <View style={styles.resultCount}>
                                    <Text style={styles.resultCountText}>{modal.verses.length} آية</Text>
                                </View>
                                {modalStack.length > 1 && (
                                    <TouchableOpacity onPress={closeAllModals} style={styles.closeAllButton}>
                                        <Text style={styles.closeAllText}>إغلاق الكل</Text>
                                    </TouchableOpacity>
                                )}
                            </View>
                        </View>

                        {/* Breadcrumb for nested modals */}
                        {modalStack.length > 1 && (
                            <View style={styles.breadcrumb}>
                                <Text style={styles.breadcrumbText}>
                                    {modalStack.map((m, i) => m.word).join(' ← ')}
                                </Text>
                            </View>
                        )}

                        {/* Loading or Content */}
                        {modal.isLoading ? (
                            <View style={styles.loadingContainer}>
                                <Text style={styles.loadingText}>جاري البحث...</Text>
                            </View>
                        ) : (
                            <ScrollView
                                style={styles.modalScroll}
                                contentContainerStyle={styles.modalContent}
                                showsVerticalScrollIndicator={false}
                            >
                                {modal.verses.map((item, verseIndex) =>
                                    renderVerseCard(item, verseIndex, modalIndex, modal.word)
                                )}
                            </ScrollView>
                        )}

                        {/* Instruction Footer */}
                        <View style={styles.modalFooter}>
                            <Text style={styles.modalFooterText}>
                                ◀ ▶ أضف آيات | اضغط على أي كلمة للبحث عنها
                            </Text>
                        </View>
                    </View>
                </View>
            </Modal>
        );
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>
                <View style={styles.headerCenter}>
                    <Text style={styles.headerTitle}>{surahName}</Text>
                    <Text style={styles.headerSubtitle}>
                        {surahsMap[surahNumber]?.type} | {verses.length} آية
                    </Text>
                </View>
                <View style={{ width: 40 }} />
            </View>

            {/* Instruction Banner */}
            <View style={styles.instructionBanner}>
                <Text style={styles.instructionText}>💡 اضغط على أي كلمة لرؤية الآيات المتعلقة بها</Text>
            </View>

            {/* Content */}
            <ScrollView contentContainerStyle={styles.content}>
                {surahNumber !== 9 && surahNumber !== 1 && (
                    <View style={styles.basmalaContainer}>
                        <Text style={styles.basmalaText}>بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</Text>
                    </View>
                )}

                <View style={styles.textContainer}>
                    {verses.map((verse) => (
                        <React.Fragment key={verse.id}>
                            {renderClickableText(verse)}
                        </React.Fragment>
                    ))}
                </View>
            </ScrollView>

            {/* Stacked Modals */}
            {modalStack.map((modal, index) => renderModal(modal, index))}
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
    headerCenter: {
        alignItems: 'center',
    },
    headerTitle: {
        color: '#fff',
        fontSize: 24,
        fontWeight: 'bold',
        fontFamily: theme.fonts.arabic,
    },
    headerSubtitle: {
        color: theme.colors.secondary,
        fontSize: 12,
        marginTop: 2,
    },
    instructionBanner: {
        backgroundColor: theme.colors.secondary,
        paddingVertical: 8,
        paddingHorizontal: 16,
        alignItems: 'center',
    },
    instructionText: {
        color: '#fff',
        fontSize: 13,
        fontWeight: '600',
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
        textAlign: 'justify',
        fontFamily: theme.fonts.arabic,
        writingDirection: 'rtl'
    },
    clickableWord: {
        // Words are clickable
    },
    verseNumber: {
        fontSize: 18,
        color: theme.colors.primary,
        fontFamily: theme.fonts.arabic,
    },

    // Modal Styles
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.6)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    hiddenModal: {
        display: 'none',
    },
    modalContainer: {
        width: SCREEN_WIDTH * 0.95,
        maxHeight: SCREEN_HEIGHT * 0.85,
        backgroundColor: theme.colors.background,
        borderRadius: 16,
        overflow: 'hidden',
    },
    nestedModal: {
        borderWidth: 2,
        borderColor: theme.colors.secondary,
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
    headerButtons: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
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
    closeAllButton: {
        backgroundColor: 'rgba(255,255,255,0.2)',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 12,
    },
    closeAllText: {
        color: '#fff',
        fontSize: 12,
    },
    breadcrumb: {
        backgroundColor: theme.colors.surface,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    breadcrumbText: {
        fontSize: 12,
        color: theme.colors.textSecondary,
        textAlign: 'center',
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
        color: theme.colors.textOnPrimary,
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
        fontWeight: '600',
        color: theme.colors.text,
    },
    verseRef: {
        fontSize: 12,
        color: theme.colors.textSecondary,
    },
    modalVerseText: {
        fontSize: 20,
        lineHeight: 36,
        color: theme.colors.text,
        textAlign: 'right',
        fontFamily: theme.fonts.arabic,
        writingDirection: 'rtl',
    },
    clickableModalWord: {
        // Clickable words in modal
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
        writingDirection: 'rtl',
    },
    adjacentVerseNumber: {
        fontSize: 14,
        color: theme.colors.primary,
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
});
