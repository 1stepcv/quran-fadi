// Mind Map Screen - Displays the tree visualization
import React, { useState, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,

    StatusBar,
    TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { RouteProp } from '@react-navigation/native';
import { MindMapView } from '../components/MindMap/MindMapView';
import { VerseModal } from '../components/VerseModal';
import { LayoutNode } from '../components/MindMap/TreeLayout';
import { theme } from '../styles/theme';

type RootStackParamList = {
    Home: undefined;
    MindMap: {
        root: string;
        searchWord: string;
        derivatives: string[];
        groupedVerses: Record<string, Array<{ verseKey: string; text: string; surahName: string }>>;
    };
};

type MindMapScreenProps = {
    navigation: NativeStackNavigationProp<RootStackParamList, 'MindMap'>;
    route: RouteProp<RootStackParamList, 'MindMap'>;
};

export const MindMapScreen: React.FC<MindMapScreenProps> = ({ navigation, route }) => {
    const { root, searchWord, derivatives, groupedVerses } = route.params;

    const [selectedVerse, setSelectedVerse] = useState<{
        verseKey: string;
        verseText: string;
        surahName: string;
    } | null>(null);
    const [showModal, setShowModal] = useState(false);

    const handleNodePress = useCallback((node: LayoutNode) => {
        if (node.type === 'verse' && node.data?.verseKey) {
            setSelectedVerse({
                verseKey: node.data.verseKey,
                verseText: node.data.verseText || '',
                surahName: node.data.surahName || '',
            });
            setShowModal(true);
        }
    }, []);

    const handleCloseModal = useCallback(() => {
        setShowModal(false);
    }, []);

    const handleGoBack = useCallback(() => {
        navigation.goBack();
    }, [navigation]);

    // Count total verses
    const totalVerses = Object.values(groupedVerses).reduce(
        (sum, arr) => sum + arr.length,
        0
    );

    // Count derivatives with verses
    const activeDerivatives = Object.keys(groupedVerses).length;

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor={theme.colors.primary} />

            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity style={styles.backButton} onPress={handleGoBack}>
                    <Text style={styles.backButtonText}>←</Text>
                </TouchableOpacity>

                <View style={styles.headerContent}>
                    <Text style={styles.searchWord}>{searchWord}</Text>
                    <View style={styles.rootInfo}>
                        <Text style={styles.rootLabel}>جذر:</Text>
                        <Text style={styles.rootText}>{root}</Text>
                    </View>
                </View>

                <View style={styles.statsContainer}>
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{activeDerivatives}</Text>
                        <Text style={styles.statLabel}>مشتقات</Text>
                    </View>
                    <View style={styles.statDivider} />
                    <View style={styles.statItem}>
                        <Text style={styles.statValue}>{totalVerses}</Text>
                        <Text style={styles.statLabel}>آيات</Text>
                    </View>
                </View>
            </View>

            {/* Instructions */}
            <View style={styles.instructions}>
                <Text style={styles.instructionText}>
                    اضغط على الدوائر الذهبية لقراءة الآيات
                </Text>
            </View>

            {/* Mind Map */}
            <View style={styles.mapContainer}>
                <MindMapView
                    root={root}
                    derivatives={derivatives}
                    groupedVerses={groupedVerses}
                    initialSearchTerm={searchWord}
                    onNodePress={handleNodePress}
                />
            </View>

            {/* Verse Modal */}
            <VerseModal
                visible={showModal}
                onClose={handleCloseModal}
                verseKey={selectedVerse?.verseKey}
                verseText={selectedVerse?.verseText}
                surahNameAr={selectedVerse?.surahName}
                highlightedWord={root}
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
    instructions: {
        backgroundColor: theme.colors.surface,
        paddingVertical: 10,
        paddingHorizontal: 16,
        borderBottomWidth: 1,
        borderBottomColor: theme.colors.lineColor,
    },
    instructionText: {
        fontSize: 12,
        color: theme.colors.textSecondary,
        textAlign: 'center',
        writingDirection: 'rtl',
    },
    mapContainer: {
        flex: 1,
    },
});

export default MindMapScreen;
