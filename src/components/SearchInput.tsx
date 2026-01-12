// Search Input Component
import React, { useState } from 'react';
import {
    View,
    TextInput,
    Text,
    StyleSheet,
    TouchableOpacity,
    ActivityIndicator,
    I18nManager,
} from 'react-native';
import { theme } from '../styles/theme';

// Enable RTL layout for Arabic
I18nManager.allowRTL(true);

interface SearchInputProps {
    onSearch: (query: string) => void;
    isLoading?: boolean;
    placeholder?: string;
}

export const SearchInput: React.FC<SearchInputProps> = ({
    onSearch,
    isLoading = false,
    placeholder = 'ابحث عن كلمة عربية...',
}) => {
    const [query, setQuery] = useState('');

    const handleSearch = () => {
        if (query.trim()) {
            onSearch(query.trim());
        }
    };

    const handleClear = () => {
        setQuery('');
    };

    return (
        <View style={styles.container}>
            <View style={styles.inputContainer}>
                <TextInput
                    style={styles.input}
                    value={query}
                    onChangeText={setQuery}
                    placeholder={placeholder}
                    placeholderTextColor={theme.colors.textLight}
                    textAlign="right"
                    onSubmitEditing={handleSearch}
                    returnKeyType="search"
                    autoCapitalize="none"
                    autoCorrect={false}
                />
                {query.length > 0 && (
                    <TouchableOpacity style={styles.clearButton} onPress={handleClear}>
                        <Text style={styles.clearButtonText}>✕</Text>
                    </TouchableOpacity>
                )}
            </View>

            <TouchableOpacity
                style={[styles.searchButton, !query.trim() && styles.searchButtonDisabled]}
                onPress={handleSearch}
                disabled={!query.trim() || isLoading}
            >
                {isLoading ? (
                    <ActivityIndicator color={theme.colors.textOnPrimary} />
                ) : (
                    <Text style={styles.searchButtonText}>بحث</Text>
                )}
            </TouchableOpacity>
        </View>
    );
};

// Example searches component
export const ExampleSearches: React.FC<{ onSelect: (word: string) => void }> = ({
    onSelect,
}) => {
    const examples = [
        { word: 'الرحمن', meaning: 'The Most Merciful' },
        { word: 'الكتاب', meaning: 'The Book' },
        { word: 'يؤمنون', meaning: 'They believe' },
        { word: 'الصلاة', meaning: 'Prayer' },
        { word: 'الجنة', meaning: 'Paradise' },
        { word: 'نور', meaning: 'Light' },
    ];

    return (
        <View style={styles.examplesContainer}>
            <Text style={styles.examplesTitle}>أمثلة للبحث:</Text>
            <View style={styles.examplesList}>
                {examples.map((example, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.exampleChip}
                        onPress={() => onSelect(example.word)}
                    >
                        <Text style={styles.exampleWord}>{example.word}</Text>
                        <Text style={styles.exampleMeaning}>{example.meaning}</Text>
                    </TouchableOpacity>
                ))}
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flexDirection: 'row',
        paddingHorizontal: 16,
        gap: 12,
    },
    inputContainer: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: theme.colors.surface,
        borderRadius: theme.borderRadius.lg,
        borderWidth: 2,
        borderColor: theme.colors.primary,
        paddingHorizontal: 16,
        ...theme.shadows.small,
    },
    input: {
        flex: 1,
        height: 50,
        fontSize: 18,
        color: theme.colors.arabicText,
        writingDirection: 'rtl',
    },
    clearButton: {
        padding: 8,
    },
    clearButtonText: {
        fontSize: 16,
        color: theme.colors.textLight,
    },
    searchButton: {
        backgroundColor: theme.colors.primary,
        paddingHorizontal: 24,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: theme.borderRadius.lg,
        ...theme.shadows.medium,
    },
    searchButtonDisabled: {
        opacity: 0.5,
    },
    searchButtonText: {
        fontSize: 16,
        fontWeight: 'bold',
        color: theme.colors.textOnPrimary,
    },
    examplesContainer: {
        paddingHorizontal: 16,
        marginTop: 24,
    },
    examplesTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.colors.textSecondary,
        marginBottom: 12,
        textAlign: 'right',
        writingDirection: 'rtl',
    },
    examplesList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        justifyContent: 'flex-end',
    },
    exampleChip: {
        backgroundColor: theme.colors.surface,
        paddingVertical: 8,
        paddingHorizontal: 16,
        borderRadius: theme.borderRadius.full,
        borderWidth: 1,
        borderColor: theme.colors.primaryLight,
        alignItems: 'center',
    },
    exampleWord: {
        fontSize: 16,
        fontWeight: '600',
        color: theme.colors.primary,
        writingDirection: 'rtl',
    },
    exampleMeaning: {
        fontSize: 10,
        color: theme.colors.textSecondary,
        marginTop: 2,
    },
});

export default SearchInput;
