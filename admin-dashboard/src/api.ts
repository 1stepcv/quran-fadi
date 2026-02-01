import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

export interface Ayah {
    _id: string;
    surahNumber: number;
    ayahNumber: number;
    text: string;
    wordRoots: Array<{ word: string; root: string; wordIndex: number }>;
    filters?: {
        // Original 8
        linguistic: {
            discourse_pattern: string;
            morphological_weight: string;
            numerical_metrics: { char_count: number; word_count: number };
        };
        thematic: {
            internal_timeline: string;
            target_audience: string;
            argument_type: string;
        };
        spatial_emotional: {
            locations: string[];
            emotional_state: string;
        };
        relational: {
            verse_connection: string;
            keywords: string[];
            roots: string[];
        };
        energetic: {
            frequency_type: string;
            impact_level: string;
        };
        social: {
            interaction_type: string;
            dimension: string;
        };
        project_management: {
            phase: string;
            resources: string[];
            success_law: string;
        };
        root_mapping: {
            binary_opposition: boolean;
            functional_derivation: string;
        };

        // New 5
        universal_laws: {
            law_type: string;
            formula: string;
        };
        semantic_ontology: {
            abstract_concepts: string[];
            natural_entities: string[];
            artifacts: string[];
        };
        dialogue_logic: {
            argument_category: string;
            parties: string;
            tone: string;
        };
        implementation_filters: {
            admin_rule: string;
            crisis_management: string;
        };
        data_metrics: {
            linguistic_rarity: string;
            stats: {
                word_count: number;
                char_count: number;
            };
        };
        classification: {
            verse_type: string;
            revelation_type: string;
            nature: string;
            categories: string[];
            entities: string[];
            context: string;
            roots: string[];
        };
    };
    isAnnotated: boolean;
}

export const fetchNextAyah = async () => {
    const response = await api.get<Ayah>('/ayah/next');
    return response.data;
};

export const fetchPrevAyah = async (currentId: string) => {
    const response = await api.get<Ayah>(`/ayah/${currentId}/prev`);
    return response.data;
};

export const saveAnnotation = async (id: string, data: any) => {
    const response = await api.post<Ayah>(`/ayah/${id}/annotate`, data);
    return response.data;
};

export const fetchTagSuggestions = async () => {
    const response = await api.get<{ categories: string[], topics: string[], entities: string[] }>('/tags/suggestions');
    return response.data;
};

export const analyzeWithGemini = async (text: string, surahNumber: number, ayahNumber: number) => {
    const response = await api.post('/gemini/analyze', { text, surahNumber, ayahNumber });
    return response.data;
};

export default api;
