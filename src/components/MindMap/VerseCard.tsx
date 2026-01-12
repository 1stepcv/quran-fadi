// Verse Card Component - Shows verse text in a readable card format
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { LayoutNode } from './TreeLayout';
import { theme } from '../../styles/theme';

interface VerseCardProps {
    node: LayoutNode;
    onPress?: (node: LayoutNode) => void;
    isSelected?: boolean;
    scale?: number;
}

const CARD_WIDTH = 200;
const CARD_HEIGHT = 80;

export const VerseCard: React.FC<VerseCardProps> = ({
    node,
    onPress,
    isSelected = false,
    scale = 1,
}) => {
    const verseText = node.data?.verseText || node.arabicLabel || '';
    const verseKey = node.data?.verseKey || node.label;
    const [surahNum, ayahNum] = verseKey.split(':');

    return (
        <TouchableOpacity
            style={[
                styles.cardContainer,
                {
                    left: node.x - (CARD_WIDTH * scale) / 2,
                    top: node.y - (CARD_HEIGHT * scale) / 2,
                    width: CARD_WIDTH * scale,
                    minHeight: CARD_HEIGHT * scale,
                    borderColor: isSelected ? theme.colors.secondary : theme.colors.primaryLight,
                },
            ]}
            onPress={() => onPress?.(node)}
            activeOpacity={0.8}
        >
            {/* Verse Reference Badge */}
            <View style={styles.badge}>
                <Text style={[styles.badgeText, { fontSize: 10 * scale }]}>
                    {surahNum}:{ayahNum}
                </Text>
            </View>

            {/* Verse Text */}
            <Text
                style={[
                    styles.verseText,
                    { fontSize: 14 * scale, lineHeight: 22 * scale },
                ]}
                numberOfLines={3}
                ellipsizeMode="tail"
            >
                {verseText}
            </Text>

            {/* Tap indicator */}
            <View style={styles.tapIndicator}>
                <Text style={[styles.tapText, { fontSize: 8 * scale }]}>اضغط للمزيد</Text>
            </View>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    cardContainer: {
        position: 'absolute',
        backgroundColor: theme.colors.surface,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: theme.colors.primaryLight,
        padding: 10,
        ...theme.shadows.medium,
        overflow: 'hidden',
    },
    badge: {
        position: 'absolute',
        top: 0,
        right: 0,
        backgroundColor: theme.colors.secondary,
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderBottomLeftRadius: 8,
    },
    badgeText: {
        color: theme.colors.text,
        fontWeight: 'bold',
    },
    verseText: {
        color: theme.colors.arabicText,
        textAlign: 'right',
        writingDirection: 'rtl',
        marginTop: 16,
        fontWeight: '500',
    },
    tapIndicator: {
        position: 'absolute',
        bottom: 4,
        left: 8,
    },
    tapText: {
        color: theme.colors.textLight,
        writingDirection: 'rtl',
    },
});

export default VerseCard;
