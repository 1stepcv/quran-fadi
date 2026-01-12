// Mind Map Node Component
import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { LayoutNode } from './TreeLayout';
import { theme } from '../../styles/theme';
import { getAdjacentVerse, VerseWithInfo } from '../../services/quranService';

interface MindMapNodeProps {
    node: LayoutNode;
    onPress?: (node: LayoutNode) => void;
    isSelected?: boolean;
    scale?: number;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const BASE_NODE_SIZE = 60;
const CARD_WIDTH = 200;

export const MindMapNode: React.FC<MindMapNodeProps> = ({
    node,
    onPress,
    isSelected = false,
    scale = 1,
}) => {
    // Local state for expanded verses (only for verse nodes)
    const [verses, setVerses] = useState<VerseWithInfo[]>([]);

    // Initialize with the node's own verse if empty
    React.useEffect(() => {
        if (node.type === 'verse' && verses.length === 0 && node.data?.verseKey) {
            // Mocking initial verse structure from node data
            // We ideally fetch full info, but for now using node data
            // We can't use getVerse easily since it's synchronous? Yes it is.
            // But we need to import it.
            const initialVerse = {
                verseKey: node.data.verseKey,
                text: node.data.verseText || '',
                surahName: node.data.surahName || '',
                // dummy values for missing
                id: 0,
                surahNameAr: '',
                surahNumber: 0,
                ayahNumber: 0
            } as VerseWithInfo;
            setVerses([initialVerse]);
        }
    }, [node]);

    const handleExpand = (direction: 'next' | 'prev') => {
        if (verses.length === 0) return;

        const referenceVerse = direction === 'next' ? verses[verses.length - 1] : verses[0];
        const newVerse = getAdjacentVerse(referenceVerse.verseKey, direction);

        if (newVerse) {
            if (direction === 'next') {
                setVerses([...verses, newVerse]);
            } else {
                setVerses([newVerse, ...verses]);
            }
        }
    };

    const isVerse = node.type === 'verse';

    const getNodeStyle = () => {
        switch (node.type) {
            case 'root':
                return {
                    backgroundColor: theme.colors.rootNode,
                    width: BASE_NODE_SIZE * 1.5 * scale,
                    height: BASE_NODE_SIZE * 1.5 * scale,
                    borderRadius: (BASE_NODE_SIZE * 1.5 * scale) / 2,
                    borderWidth: 3,
                    borderColor: theme.colors.secondary,
                };
            case 'derivative':
                return {
                    backgroundColor: theme.colors.derivativeNode,
                    width: BASE_NODE_SIZE * 1.2 * scale,
                    height: BASE_NODE_SIZE * 1.2 * scale,
                    borderRadius: (BASE_NODE_SIZE * 1.2 * scale) / 2,
                    borderWidth: 2,
                    borderColor: theme.colors.primaryDark,
                };
            case 'verse':
                return {
                    backgroundColor: theme.colors.verseNode,
                    width: CARD_WIDTH * scale,
                    // Dynamic height? Fixed for now to avoid layout shift issues in static tree
                    // User said "card will grow". 
                    // But our layout algorithm assumes static size!
                    // If it grows, it will overlap below elements.
                    // For now, let it grow and overlapping z-index handle it.
                    minHeight: 120 * scale,
                    borderRadius: 12 * scale,
                    borderWidth: 1,
                    borderColor: theme.colors.secondaryDark,
                };
            default:
                return {
                    backgroundColor: theme.colors.surface,
                    width: BASE_NODE_SIZE * scale,
                    height: BASE_NODE_SIZE * scale,
                    borderRadius: (BASE_NODE_SIZE * scale) / 2,
                    borderWidth: 1,
                    borderColor: theme.colors.lineColor,
                };
        }
    };

    const nodeStyle = getNodeStyle();
    const fontSize = node.type === 'root' ? 18 : node.type === 'derivative' ? 14 : 11;

    // Render Verse Card
    if (isVerse) {
        return (
            <View
                style={[
                    styles.nodeContainer,
                    {
                        left: node.x - nodeStyle.width / 2,
                        top: node.y, // Pin to top anchor to grow downwards
                        width: nodeStyle.width,
                        // Allow growth
                        minHeight: nodeStyle.minHeight,
                        backgroundColor: nodeStyle.backgroundColor,
                        borderWidth: nodeStyle.borderWidth,
                        borderColor: isSelected ? theme.colors.secondary : nodeStyle.borderColor,
                        borderRadius: nodeStyle.borderRadius,
                        ...(isSelected && styles.selectedNode),
                        zIndex: 100 // Ensure cards are above lines
                    },
                ]}
            >
                {/* Header / Content */}
                <TouchableOpacity onPress={() => onPress?.(node)} activeOpacity={0.9}>
                    <View style={{ padding: 8 * scale }}>
                        {verses.map((v, i) => (
                            <View key={i} style={{ marginBottom: 8 * scale, borderBottomWidth: i < verses.length - 1 ? 0.5 : 0, borderColor: '#ddd', paddingBottom: 4 }}>
                                <Text style={[styles.nodeLabel, { fontSize: fontSize * scale, color: theme.colors.text, writingDirection: 'rtl' }]}>
                                    {v.text}
                                </Text>
                                <Text style={{ fontSize: 9 * scale, color: '#666', textAlign: 'right' }}>
                                    {v.surahName} {v.verseKey}
                                </Text>
                            </View>
                        ))}
                    </View>
                </TouchableOpacity>

                {/* Footer Arrows */}
                <View style={styles.arrowContainer}>
                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => handleExpand('prev')}
                    >
                        <Text style={[styles.arrowText, { fontSize: 16 * scale }]}>→</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.arrowButton}
                        onPress={() => handleExpand('next')}
                    >
                        <Text style={[styles.arrowText, { fontSize: 16 * scale }]}>←</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    // Render Standard Circle Node
    return (
        <TouchableOpacity
            style={[
                styles.nodeContainer,
                {
                    left: node.x - (nodeStyle.width || 0) / 2,
                    top: node.y - (nodeStyle.height || 0) / 2,
                    width: nodeStyle.width,
                    height: nodeStyle.height,
                    backgroundColor: nodeStyle.backgroundColor,
                    borderWidth: nodeStyle.borderWidth,
                    borderColor: isSelected ? theme.colors.secondary : nodeStyle.borderColor,
                    borderRadius: nodeStyle.borderRadius,
                    ...(isSelected && styles.selectedNode),
                    zIndex: 10
                },
            ]}
            onPress={() => onPress?.(node)}
            activeOpacity={0.7}
        >
            <Text
                style={[
                    styles.nodeLabel,
                    {
                        fontSize: fontSize * scale,
                        color: theme.colors.textOnPrimary,
                    },
                ]}
                numberOfLines={2}
                ellipsizeMode="tail"
            >
                {node.arabicLabel || node.label}
            </Text>
            {node.data?.count && node.data.count > 0 && (
                <View style={styles.countBadge}>
                    <Text style={styles.countText}>{node.data.count}</Text>
                </View>
            )}
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    nodeContainer: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
        ...theme.shadows.medium,
        overflow: 'hidden' // Important for card content
    },
    selectedNode: {
        ...theme.shadows.large,
    },
    nodeLabel: {
        textAlign: 'center',
        fontWeight: '600',
        writingDirection: 'rtl',
    },
    countBadge: {
        position: 'absolute',
        top: -5,
        right: -5,
        backgroundColor: theme.colors.secondary,
        borderRadius: 10,
        minWidth: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 4,
    },
    countText: {
        color: theme.colors.text,
        fontSize: 10,
        fontWeight: 'bold',
    },
    arrowContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
        paddingHorizontal: 10,
        backgroundColor: 'rgba(0,0,0,0.03)',
        paddingVertical: 4
    },
    arrowButton: {
        padding: 4,
    },
    arrowText: {
        color: theme.colors.primary,
        fontWeight: 'bold'
    }
});

export default MindMapNode;
