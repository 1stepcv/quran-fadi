// Verse Modal Component - Shows full verse details
import React from 'react';
import {
    View,
    Text,
    StyleSheet,
    Modal,
    TouchableOpacity,
    ScrollView,
    Dimensions,
    ActivityIndicator,
} from 'react-native';
import { theme } from '../styles/theme';
import { getAdjacentVerse, VerseWithInfo } from '../services/quranService';

interface VerseModalProps {
    visible: boolean;
    onClose: () => void;
    verseKey?: string;
    verseText?: string;
    surahName?: string;
    surahNameAr?: string;
    highlightedWord?: string;
}

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

export const VerseModal: React.FC<VerseModalProps> = ({
    visible,
    onClose,
    verseKey,
    verseText,
    surahName,
    surahNameAr,
    highlightedWord,
}) => {
    if (!verseKey || !verseText) return null;

    const [currentVerse, setCurrentVerse] = React.useState<{
        key: string;
        text: string;
        surahNameAr: string;
        surahNameEn: string;
        ayahNum: number;
        surahNum: number;
    } | null>(null);

    // Initialize state when props change
    React.useEffect(() => {
        if (verseKey && verseText) {
            const [sNum, aNum] = verseKey.split(':').map(Number);
            setCurrentVerse({
                key: verseKey,
                text: verseText,
                surahNameAr: surahNameAr || '',
                surahNameEn: surahName || '',
                surahNum: sNum,
                ayahNum: aNum
            });
        }
    }, [verseKey, verseText, surahName, surahNameAr]);

    const handleNavigate = (direction: 'next' | 'prev') => {
        if (!currentVerse) return;
        const newVerse = getAdjacentVerse(currentVerse.key, direction);
        if (newVerse) {
            setCurrentVerse({
                key: newVerse.verseKey,
                text: newVerse.text,
                surahNameAr: newVerse.surahNameAr,
                surahNameEn: newVerse.surahName,
                surahNum: newVerse.surahNumber,
                ayahNum: newVerse.ayahNumber
            });
        }
    };

    if (!currentVerse) return null;

    const { surahNum, ayahNum, surahNameAr: sNameAr, surahNameEn: sNameEn, text } = currentVerse;

    return (
        <Modal
            visible={visible}
            transparent
            animationType="fade"
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <TouchableOpacity style={styles.backdrop} onPress={onClose} />

                <View style={styles.modalContainer}>
                    {/* Header */}
                    <View style={styles.header}>
                        <View style={styles.headerContent}>
                            <Text style={styles.surahName}>{sNameAr}</Text>
                            <Text style={styles.surahNameEn}>{sNameEn}</Text>
                        </View>
                        <View style={styles.verseInfo}>
                            <Text style={styles.verseNumber}>آية {ayahNum}</Text>
                            <Text style={styles.surahNumber}>سورة {surahNum}</Text>
                        </View>
                    </View>

                    {/* Verse Text */}
                    <ScrollView
                        style={styles.verseContainer}
                        showsVerticalScrollIndicator={false}
                    >
                        <View style={styles.navigationContainer}>
                            <TouchableOpacity
                                style={styles.navButton}
                                onPress={() => handleNavigate('prev')}
                            >
                                <Text style={styles.navButtonText}>→</Text>
                            </TouchableOpacity>

                            <Text style={styles.verseText}>{text}</Text>

                            <TouchableOpacity
                                style={styles.navButton}
                                onPress={() => handleNavigate('next')}
                            >
                                <Text style={styles.navButtonText}>←</Text>
                            </TouchableOpacity>
                        </View>

                        {highlightedWord && (
                            <View style={styles.highlightInfo}>
                                <Text style={styles.highlightLabel}>الكلمة المحددة:</Text>
                                <Text style={styles.highlightWord}>{highlightedWord}</Text>
                            </View>
                        )}
                    </ScrollView>

                    {/* Footer */}
                    <View style={styles.footer}>
                        <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                            <Text style={styles.closeButtonText}>إغلاق</Text>
                        </TouchableOpacity>
                    </View>

                    {/* Decorative Border */}
                    <View style={styles.decorTop} />
                    <View style={styles.decorBottom} />
                </View>
            </View>
        </Modal>
    );
};

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: theme.colors.overlay,
    },
    backdrop: {
        ...StyleSheet.absoluteFillObject,
    },
    modalContainer: {
        width: SCREEN_WIDTH * 0.9,
        maxHeight: SCREEN_HEIGHT * 0.7,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        overflow: 'hidden',
        ...theme.shadows.large,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: theme.colors.primary,
        paddingVertical: 16,
        paddingHorizontal: 20,
    },
    headerContent: {
        flex: 1,
    },
    surahName: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.colors.textOnPrimary,
        writingDirection: 'rtl',
    },
    surahNameEn: {
        fontSize: 12,
        color: theme.colors.textOnPrimary,
        opacity: 0.8,
        marginTop: 2,
    },
    verseInfo: {
        alignItems: 'flex-end',
    },
    verseNumber: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.colors.secondary,
        writingDirection: 'rtl',
    },
    surahNumber: {
        fontSize: 12,
        color: theme.colors.textOnPrimary,
        opacity: 0.8,
        writingDirection: 'rtl',
    },
    verseContainer: {
        padding: 24,
        maxHeight: SCREEN_HEIGHT * 0.4,
    },
    verseText: {
        fontSize: 24,
        lineHeight: 48,
        color: theme.colors.arabicText,
        textAlign: 'center',
        writingDirection: 'rtl',
    },
    highlightInfo: {
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: theme.colors.lineColor,
        alignItems: 'center',
    },
    highlightLabel: {
        fontSize: 14,
        color: theme.colors.textSecondary,
        writingDirection: 'rtl',
    },
    highlightWord: {
        fontSize: 20,
        fontWeight: 'bold',
        color: theme.colors.primary,
        marginTop: 8,
        writingDirection: 'rtl',
    },
    footer: {
        padding: 16,
        borderTopWidth: 1,
        borderTopColor: theme.colors.lineColor,
        alignItems: 'center',
    },
    closeButton: {
        backgroundColor: theme.colors.primary,
        paddingVertical: 12,
        paddingHorizontal: 32,
        borderRadius: theme.borderRadius.full,
    },
    closeButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.colors.textOnPrimary,
    },
    decorTop: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 4,
        backgroundColor: theme.colors.secondary,
    },
    decorBottom: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 4,
        backgroundColor: theme.colors.secondary,
    },
    navigationContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
    },
    navButton: {
        padding: 10,
        backgroundColor: 'rgba(0,0,0,0.05)',
        borderRadius: 20,
    },
    navButtonText: {
        fontSize: 24,
        color: theme.colors.primary,
        fontWeight: 'bold',
    },
});

export default VerseModal;
