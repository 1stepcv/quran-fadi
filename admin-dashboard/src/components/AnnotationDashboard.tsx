import React, { useState, useEffect } from 'react';
import CreatableSelect from 'react-select/creatable';
import { fetchNextAyah, saveAnnotation, fetchTagSuggestions, type Ayah } from '../api';

interface Option {
    value: string;
    label: string;
}

interface WordRoot {
    word: string;
    root: string;
    wordIndex: number;
}

const AnnotationDashboard: React.FC = () => {
    const [currentAyah, setCurrentAyah] = useState<Ayah | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Word Root Annotation State
    const [selectedWord, setSelectedWord] = useState<{ word: string; index: number } | null>(null);
    const [rootInput, setRootInput] = useState('');
    const [wordRoots, setWordRoots] = useState<WordRoot[]>([]);
    const [savingRoot, setSavingRoot] = useState(false);
    const [copied, setCopied] = useState(false);

    // Form State
    const [form, setForm] = useState({
        type: null as string | null,
        location: null as string | null,
        nature: null as string | null,
        categories: [] as Option[],
        topics: [] as Option[],
        entities: [] as Option[],
        contextTags: [] as Option[],
    });

    // Suggestions
    const [suggestions, setSuggestions] = useState({
        categories: [] as Option[],
        topics: [] as Option[],
        entities: [] as Option[]
    });

    // Previous Data for "Copy Previous"
    const [previousData, setPreviousData] = useState<any>(null);

    useEffect(() => {
        loadNextAyah();
        loadSuggestions();
    }, []);

    const loadNextAyah = async () => {
        setLoading(true);
        setError(null);
        setSelectedWord(null);
        setRootInput('');
        try {
            const ayah = await fetchNextAyah();
            if ((ayah as any).completed) {
                setError("All Ayahs have been annotated!");
                setCurrentAyah(null);
            } else {
                setCurrentAyah(ayah);
                // Load existing word roots
                setWordRoots(ayah.wordRoots || []);
                // Reset form or load existing if editing
                setForm({
                    type: ayah.annotations?.type || null,
                    location: ayah.annotations?.location || null,
                    nature: ayah.annotations?.nature || null,
                    categories: ayah.annotations?.categories?.map((c: string) => ({ value: c, label: c })) || [],
                    topics: ayah.annotations?.topics?.map((t: string) => ({ value: t, label: t })) || [],
                    entities: ayah.annotations?.entities?.map((e: string) => ({ value: e, label: e })) || [],
                    contextTags: ayah.annotations?.contextTags?.map((c: string) => ({ value: c, label: c })) || [],
                });
            }
        } catch (err: any) {
            setError(err.message || 'Failed to load Ayah');
        } finally {
            setLoading(false);
        }
    };

    const loadSuggestions = async () => {
        try {
            const data = await fetchTagSuggestions();
            setSuggestions({
                categories: data.categories.map(s => ({ value: s, label: s })),
                topics: data.topics.map(s => ({ value: s, label: s })),
                entities: data.entities.map(s => ({ value: s, label: s })),
            });
        } catch (err) {
            console.error("Failed to load suggestions", err);
        }
    };

    const handleWordClick = (word: string, index: number) => {
        // Check if this word already has a root
        const existingRoot = wordRoots.find(wr => wr.wordIndex === index);
        setSelectedWord({ word, index });
        setRootInput(existingRoot?.root || '');
    };

    const handleSaveRoot = async () => {
        if (!currentAyah || !selectedWord || !rootInput.trim()) return;

        setSavingRoot(true);
        try {
            // Update local state
            const updatedRoots = [...wordRoots];
            const existingIndex = updatedRoots.findIndex(wr => wr.wordIndex === selectedWord.index);

            if (existingIndex >= 0) {
                updatedRoots[existingIndex].root = rootInput.trim();
            } else {
                updatedRoots.push({
                    word: selectedWord.word,
                    root: rootInput.trim(),
                    wordIndex: selectedWord.index
                });
            }

            // Save to backend
            await saveAnnotation(currentAyah._id, { wordRoots: updatedRoots });

            setWordRoots(updatedRoots);
            setSelectedWord(null);
            setRootInput('');
        } catch (err: any) {
            alert('Failed to save root: ' + err.message);
        } finally {
            setSavingRoot(false);
        }
    };

    const handleCancelRoot = () => {
        setSelectedWord(null);
        setRootInput('');
    };

    const getWordRootDisplay = (index: number): string | null => {
        const wr = wordRoots.find(w => w.wordIndex === index);
        return wr?.root || null;
    };

    const handleSave = async () => {
        if (!currentAyah) return;

        const payload = {
            annotations: {
                type: form.type,
                location: form.location,
                nature: form.nature,
                categories: form.categories.map(o => o.value),
                topics: form.topics.map(o => o.value),
                entities: form.entities.map(o => o.value),
                contextTags: form.contextTags.map(o => o.value)
            }
        };

        try {
            await saveAnnotation(currentAyah._id, payload);
            // Save to previous data before loading next
            setPreviousData(payload.annotations);

            // Add saved values to suggestions for next ayah
            setSuggestions(prev => ({
                categories: [...new Set([...prev.categories.map(c => c.value), ...payload.annotations.categories])].map(v => ({ value: v, label: v })),
                topics: [...new Set([...prev.topics.map(t => t.value), ...payload.annotations.topics])].map(v => ({ value: v, label: v })),
                entities: [...new Set([...prev.entities.map(e => e.value), ...payload.annotations.entities])].map(v => ({ value: v, label: v })),
            }));

            loadNextAyah();
        } catch (err: any) {
            alert('Failed to save: ' + err.message);
        }
    };

    const handleCopyPrevious = () => {
        if (!previousData) {
            alert("No previous data to copy!");
            return;
        }
        setForm(prev => ({
            ...prev,
            type: previousData.type,
            location: previousData.location,
            nature: previousData.nature,
            categories: previousData.categories.map((v: string) => ({ value: v, label: v })),
            topics: previousData.topics.map((v: string) => ({ value: v, label: v })),
            entities: previousData.entities.map((v: string) => ({ value: v, label: v })),
            // Keep current contextTags - don't copy from previous
            contextTags: prev.contextTags
        }));
    };

    if (loading) return <div className="flex h-screen items-center justify-center text-xl">Loading...</div>;
    if (error) return <div className="flex h-screen items-center justify-center text-xl text-red-500">{error}</div>;
    if (!currentAyah) return <div className="flex h-screen items-center justify-center">No Ayah Data</div>;

    return (
        <div className="flex h-screen w-full flex-row-reverse bg-gray-100 overflow-hidden" dir="rtl">

            {/* RIGHT PANEL: AYAH TEXT (Top/Right in RTL is actually Right) */}
            <div className="w-1/2 p-8 bg-white shadow-lg flex flex-col items-center justify-start border-l border-gray-200 overflow-y-auto">
                <div className="mb-4 text-gray-500 flex items-center gap-3">
                    <span>سورة {currentAyah.surahNumber} - آية {currentAyah.ayahNumber}</span>
                    <button
                        onClick={() => {
                            navigator.clipboard.writeText(currentAyah.text);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                        }}
                        className={`px-3 py-1 text-sm rounded-md transition-colors ${copied ? 'bg-green-500 text-white' : 'bg-blue-100 text-blue-700 hover:bg-blue-200'}`}
                        title="نسخ الآية"
                    >
                        {copied ? '✓ تم النسخ' : '📋 نسخ'}
                    </button>
                    <button
                        onClick={() => {
                            const allData = `سورة ${currentAyah.surahNumber} - آية ${currentAyah.ayahNumber}
${currentAyah.text}

النوع: ${form.type === 'Muhkam' ? 'محكمة' : form.type === 'Mutashabih' ? 'متشابهة' : 'غير محدد'}
مكان النزول: ${form.location === 'Makki' ? 'مكية' : form.location === 'Madani' ? 'مدنية' : 'غير محدد'}
الطبيعة: ${form.nature === 'Material' ? 'مادية' : form.nature === 'Energy' ? 'طاقية' : 'غير محدد'}
التصنيفات: ${form.categories.map(c => c.value).join(', ') || 'لا يوجد'}
الكيانات: ${form.entities.map(e => e.value).join(', ') || 'لا يوجد'}
السياق: ${form.contextTags.map(c => c.value).join(' - ') || 'لا يوجد'}
جذور الكلمات: ${wordRoots.map(wr => `${wr.word}(${wr.root})`).join(', ') || 'لا يوجد'}`;
                            navigator.clipboard.writeText(allData);
                            setCopied(true);
                            setTimeout(() => setCopied(false), 1500);
                        }}
                        className="px-3 py-1 text-sm bg-purple-100 text-purple-700 rounded-md hover:bg-purple-200 transition-colors"
                        title="نسخ كل البيانات"
                    >
                        📄 نسخ الكل
                    </button>
                </div>
                <div className="text-4xl leading-loose text-center font-amiri font-bold text-gray-800 mb-6" dir="rtl">
                    {currentAyah.text.split(' ').map((word, idx) => {
                        const hasRoot = getWordRootDisplay(idx);
                        const isSelected = selectedWord?.index === idx;
                        return (
                            <span
                                key={idx}
                                className={`inline-block mx-1 p-1 transition-colors duration-200 cursor-pointer rounded
                                    ${isSelected ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-500' : ''}
                                    ${hasRoot && !isSelected ? 'bg-green-100 text-green-700' : ''}
                                    ${!hasRoot && !isSelected ? 'hover:bg-gray-100 hover:text-blue-600' : ''}
                                `}
                                title={hasRoot ? `الجذر: ${hasRoot}` : 'اضغط لإضافة الجذر'}
                                onClick={() => handleWordClick(word, idx)}
                            >
                                {word}
                                {hasRoot && <span className="text-xs block text-green-600">({hasRoot})</span>}
                            </span>
                        );
                    })}
                </div>

                {/* Root Input Panel */}
                {selectedWord && (
                    <div className="w-full max-w-md bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
                        <div className="text-sm text-gray-600 mb-2">
                            أدخل جذر الكلمة: <span className="font-bold text-blue-700 text-lg">{selectedWord.word}</span>
                        </div>
                        <div className="flex gap-2 items-center">
                            <input
                                type="text"
                                value={rootInput}
                                onChange={(e) => setRootInput(e.target.value)}
                                placeholder="مثال: ك ت ب"
                                className="flex-1 p-3 border border-blue-300 rounded-md focus:ring-2 focus:ring-blue-500 text-lg text-center font-amiri"
                                dir="rtl"
                                autoFocus
                            />
                            <button
                                onClick={handleSaveRoot}
                                disabled={savingRoot || !rootInput.trim()}
                                className="bg-green-600 text-white px-4 py-3 rounded-md hover:bg-green-700 disabled:bg-gray-300 disabled:cursor-not-allowed font-bold"
                            >
                                {savingRoot ? '...' : 'حفظ'}
                            </button>
                            <button
                                onClick={handleCancelRoot}
                                className="bg-gray-400 text-white px-4 py-3 rounded-md hover:bg-gray-500"
                            >
                                إلغاء
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* LEFT PANEL: ANNOTATION FORM (Bottom/Left in RTL is actually Left) */}
            <div className="w-1/2 p-8 overflow-y-auto bg-gray-50">
                <div className="max-w-xl mx-auto space-y-6">

                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-2xl font-bold text-gray-800">التعليق والتدوين</h2>
                        <button
                            onClick={handleCopyPrevious}
                            disabled={!previousData}
                            className={`px-4 py-2 rounded-md text-sm font-medium ${previousData ? 'bg-indigo-100 text-indigo-700 hover:bg-indigo-200' : 'bg-gray-200 text-gray-400 cursor-not-allowed'}`}
                        >
                            نسخ من السابق
                        </button>
                    </div>

                    {/* Type + Location Row */}
                    <div className="flex gap-4">
                        {/* Type */}
                        <div className="flex-1 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                            <label className="block text-sm font-semibold text-gray-700 mb-3">النوع</label>
                            <div className="flex gap-4">
                                {['Muhkam', 'Mutashabih'].map((opt) => (
                                    <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.type === opt}
                                            onChange={() => setForm({ ...form, type: form.type === opt ? null : opt })}
                                            className="w-4 h-4 text-blue-600 focus:ring-blue-500 rounded"
                                        />
                                        <span className="text-gray-700">{opt === 'Muhkam' ? 'محكمة' : 'متشابهة'}</span>
                                    </label>
                                ))}
                            </div>
                        </div>

                        {/* Location */}
                        <div className="flex-1 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                            <label className="block text-sm font-semibold text-gray-700 mb-3">مكان النزول</label>
                            <div className="flex gap-4">
                                {['Makki', 'Madani'].map((opt) => (
                                    <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={form.location === opt}
                                            onChange={() => setForm({ ...form, location: form.location === opt ? null : opt })}
                                            className="w-4 h-4 text-green-600 focus:ring-green-500 rounded"
                                        />
                                        <span className="text-gray-700">{opt === 'Makki' ? 'مكية' : 'مدنية'}</span>
                                    </label>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Nature */}
                    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                        <label className="block text-sm font-semibold text-gray-700 mb-3">الطبيعة / الجوهر</label>
                        <div className="flex gap-4">
                            {['Material', 'Energy'].map((opt) => (
                                <label key={opt} className="flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.nature === opt}
                                        onChange={() => setForm({ ...form, nature: form.nature === opt ? null : opt })}
                                        className="w-4 h-4 text-purple-600 focus:ring-purple-500 rounded"
                                    />
                                    <span className="text-gray-700">{opt === 'Material' ? 'مادية (قوانين/قصص)' : 'طاقية (غيبيات/روحانيات)'}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Categories + Entities Row */}
                    <div className="flex gap-4">
                        {/* Categories */}
                        <div className="flex-1 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">التصنيفات (Categories)</label>
                            <CreatableSelect
                                isMulti
                                options={suggestions.categories}
                                value={form.categories}
                                onChange={(val) => setForm({ ...form, categories: val as Option[] })}
                                placeholder="اختر أو اكتب جديداً..."
                                className="rtl-select"
                            />
                        </div>

                        {/* Entities */}
                        <div className="flex-1 bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                            <label className="block text-sm font-semibold text-gray-700 mb-2">الكيانات والقصص (Entities)</label>
                            <CreatableSelect
                                isMulti
                                options={suggestions.entities}
                                value={form.entities}
                                onChange={(val) => setForm({ ...form, entities: val as Option[] })}
                                placeholder="أسماء أنبياء، أماكن..."
                                className="rtl-select"
                            />
                        </div>
                    </div>

                    {/* Context */}
                    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                        <label className="block text-sm font-semibold text-gray-700 mb-2">السياق / أسباب النزول</label>
                        <CreatableSelect
                            isMulti
                            options={[]}
                            value={form.contextTags}
                            onChange={(val) => setForm({ ...form, contextTags: val as Option[] })}
                            placeholder="أدخل سبب النزول واضغط Enter..."
                            className="rtl-select"
                            formatCreateLabel={(inputValue) => `إضافة: ${inputValue}`}
                        />
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-4 flex justify-end gap-3">
                        <button
                            onClick={handleSave}
                            className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 font-bold shadow-md transition-transform transform active:scale-95"
                        >
                            حفظ والانتقال للتالي (Save & Next)
                        </button>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default AnnotationDashboard;
