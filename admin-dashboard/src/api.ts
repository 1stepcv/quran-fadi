import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:5000/api', // Point to our backend
});

export interface Ayah {
    _id: string;
    surahNumber: number;
    ayahNumber: number;
    text: string;
    wordRoots: Array<{ word: string; root: string; wordIndex: number }>;
    annotations: {
        type: 'Muhkam' | 'Mutashabih' | null;
        location: 'Makki' | 'Madani' | null;
        nature: 'Material' | 'Energy' | null;
        categories: string[];
        topics: string[];
        entities: string[];
        contextTags: string[];
    };
    isAnnotated: boolean;
}

export const fetchNextAyah = async () => {
    const response = await api.get<Ayah>('/ayah/next');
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

export default api;
