import React, { useState, useEffect, useRef } from 'react';
import { fetchNextAyah, fetchPrevAyah, saveAnnotation, analyzeWithGemini, type Ayah } from '../api';

interface WordRoot {
    word: string;
    root: string;
    wordIndex: number;
}

const AnnotationDashboard: React.FC = () => {
    const [currentAyah, setCurrentAyah] = useState<Ayah | null>(null);
    const [loading, setLoading] = useState(true);
    const [analyzing, setAnalyzing] = useState(false);
    const [statusMessage, setStatusMessage] = useState('');
    const [activeTab, setActiveTab] = useState(0);
    const aiTimeoutRef = React.useRef<any>(null);

    // Auto-mode state
    const [autoMode, setAutoMode] = useState(false);
    const [processedCount, setProcessedCount] = useState(0);
    const [retryCount, setRetryCount] = useState(0);
    const MAX_RETRIES = 5;
    const AUTO_DELAY_MS = 5000; // 5 second delay between consecutive auto analyses to avoid rate limiting
    const currentAyahRef = useRef<string | null>(null); // Track current ayah ID to prevent race conditions
    const autoModeRef = useRef(false); // Ref to access latest autoMode in async callbacks

    // Form State - Mirrors backend filters structure (14 categories)
    const [filters, setFilters] = useState({
        linguistic: {
            discourse_pattern: '',
            morphological_weight: '',
            numerical_metrics: { char_count: 0, word_count: 0 }
        },
        thematic: {
            internal_timeline: '',
            target_audience: '',
            argument_type: ''
        },
        spatial_emotional: {
            locations: [] as string[],
            emotional_state: ''
        },
        relational: {
            verse_connection: '',
            keywords: [] as string[],
            roots: [] as string[]
        },
        energetic: {
            frequency_type: '',
            impact_level: ''
        },
        social: {
            interaction_type: '',
            dimension: ''
        },
        project_management: {
            phase: '',
            resources: [] as string[],
            success_law: ''
        },
        root_mapping: {
            binary_opposition: false,
            functional_derivation: ''
        },
        universal_laws: {
            law_type: '',
            formula: ''
        },
        semantic_ontology: {
            abstract_concepts: [] as string[],
            natural_entities: [] as string[],
            artifacts: [] as string[]
        },
        dialogue_logic: {
            argument_category: '',
            parties: '',
            tone: ''
        },
        implementation_filters: {
            admin_rule: '',
            crisis_management: ''
        },
        data_metrics: {
            linguistic_rarity: '',
            stats: { word_count: 0, char_count: 0 }
        },
        classification: {
            verse_type: '',
            revelation_type: '',
            nature: '',
            categories: [] as string[],
            entities: [] as string[],
            context: '',
            roots: [] as string[]
        }
    });

    const [wordRoots, setWordRoots] = useState<WordRoot[]>([]);

    useEffect(() => {
        loadNextAyah();

        // Auto-start auto mode after 3 seconds (gives time for initial load)
        const autoStartTimer = setTimeout(() => {
            console.log('▶️ Auto-starting auto mode...');
            setAutoMode(true);
            setProcessedCount(0);
            setRetryCount(0);
        }, 3000);

        // Auto-refresh page every 15 minutes to prevent stale state
        const refreshInterval = setInterval(() => {
            console.log('🔄 15-minute auto-refresh triggered');
            window.location.reload();
        }, 15 * 60 * 1000); // 15 minutes

        // Auto-reload when user returns to the tab after being away
        const handleVisibilityChange = () => {
            if (document.visibilityState === 'visible') {
                console.log('👁️ Tab became visible again, checking state...');
                setCurrentAyah(prev => {
                    if (!prev) {
                        console.log('🔄 Page was blank, reloading data...');
                        setTimeout(() => loadNextAyah(), 500);
                    }
                    return prev;
                });
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);

        return () => {
            if (aiTimeoutRef.current) clearTimeout(aiTimeoutRef.current);
            clearTimeout(autoStartTimer);
            clearInterval(refreshInterval);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
        };
    }, []);

    // Keep autoModeRef in sync with autoMode state
    useEffect(() => {
        autoModeRef.current = autoMode;
    }, [autoMode]);

    // Auto-trigger analysis when verse loads and autoMode is enabled
    useEffect(() => {
        if (autoMode && currentAyah && !analyzing && !loading) {
            console.log(`🚀 [AUTO-MODE] Auto-triggering analysis for ${currentAyah.surahNumber}:${currentAyah.ayahNumber} (waiting ${AUTO_DELAY_MS / 1000}s)`);
            setRetryCount(0);
            setStatusMessage(`⏳ انتظار ${AUTO_DELAY_MS / 1000} ثوانٍ قبل التحليل التالي...`);
            const delayTimer = setTimeout(() => {
                if (autoModeRef.current) {
                    runAutoAnalysis();
                }
            }, processedCount > 0 ? AUTO_DELAY_MS : 500); // First one starts fast, subsequent ones wait
            return () => clearTimeout(delayTimer);
        }
    }, [currentAyah?._id, autoMode]);

    const runAutoAnalysis = async () => {
        if (!currentAyah || analyzing) return;

        const ayahId = currentAyah._id;
        currentAyahRef.current = ayahId;

        console.log(`🧠 [AUTO-ANALYZE] Starting auto-analysis for Ayah ${currentAyah.surahNumber}:${currentAyah.ayahNumber}...`);
        setAnalyzing(true);
        setStatusMessage('🤖 [تلقائي] جاري التحليل بواسطة Gemini...');

        try {
            const result = await analyzeWithGemini(
                currentAyah.text,
                currentAyah.surahNumber,
                currentAyah.ayahNumber
            );

            // Check if we're still on the same ayah
            if (currentAyahRef.current !== ayahId) {
                console.warn('⚠️ [AUTO-MODE] Ayah changed during analysis, aborting save');
                return;
            }

            const mergedResult = {
                ...filters,
                ...result,
                wordRoots: result.wordRoots || []
            };

            setFilters(mergedResult);
            setWordRoots(mergedResult.wordRoots);
            setAnalyzing(false);
            setRetryCount(0);

            // Auto-save if still in auto mode
            if (autoModeRef.current) {
                setStatusMessage('✅ تم التحليل! جاري الحفظ التلقائي...');
                await autoSaveAndNext(ayahId, mergedResult, mergedResult.wordRoots);
            } else {
                setStatusMessage('تم التحليل! مراجعة البيانات مطلوبة 🔍');
            }
        } catch (err: any) {
            console.error('❌ [AUTO-MODE] Analysis failed:', err.message);
            setAnalyzing(false);

            // Retry logic
            if (autoModeRef.current && currentAyahRef.current === ayahId) {
                const currentRetry = retryCount + 1;
                setRetryCount(currentRetry);

                if (currentRetry < MAX_RETRIES) {
                    const delay = Math.min(2000 * Math.pow(2, currentRetry), 30000); // Exponential backoff, max 30s
                    setStatusMessage(`❌ فشل التحليل (${currentRetry}/${MAX_RETRIES}). إعادة المحاولة في ${delay / 1000} ثانية...`);
                    console.log(`🔄 [AUTO-MODE] Retrying in ${delay}ms (attempt ${currentRetry}/${MAX_RETRIES})`);

                    await new Promise(r => setTimeout(r, delay));

                    // Check if still in auto mode and same ayah
                    if (autoModeRef.current && currentAyahRef.current === ayahId) {
                        runAutoAnalysis();
                    }
                } else {
                    setStatusMessage(`❌ فشل التحليل بعد ${MAX_RETRIES} محاولات. توقف تلقائي.`);
                    setAutoMode(false);
                }
            } else {
                setStatusMessage('❌ فشل تحليل Gemini: ' + err.message);
            }
        }
    };

    const autoSaveAndNext = async (ayahId: string, filtersToSave: any, rootsToSave: any[]) => {
        try {
            setStatusMessage('💾 [تلقائي] جاري الحفظ...');
            await saveAnnotation(ayahId, {
                filters: filtersToSave,
                wordRoots: rootsToSave
            });

            setProcessedCount(prev => prev + 1);
            console.log(`✅ [AUTO-MODE] Saved ayah ${ayahId}. Total processed: ${processedCount + 1}`);
            setStatusMessage(`✅ تم الحفظ! (${processedCount + 1} آية) جاري تحميل الآية التالية...`);

            // Load next verse after a brief pause (main rate-limit delay happens before next analysis)
            await new Promise(r => setTimeout(r, 1000));
            if (autoModeRef.current) {
                loadNextAyah();
            }
        } catch (err: any) {
            console.error('❌ [AUTO-MODE] Save failed:', err.message);
            setStatusMessage('❌ خطأ في الحفظ: ' + err.message);
            setAutoMode(false); // Stop auto mode on save error
        }
    };

    const loadNextAyah = async (retryAttempt = 0) => {
        const MAX_LOAD_RETRIES = 3;

        if (loading && currentAyah === null && statusMessage === '' && retryAttempt === 0) {
            // Initial load - don't return early
        } else if (loading && currentAyah === null && retryAttempt === 0) {
            return; // Already loading
        }

        // Clear any pending AI triggers
        if (aiTimeoutRef.current) {
            clearTimeout(aiTimeoutRef.current);
            aiTimeoutRef.current = null;
        }

        setLoading(true);
        if (retryAttempt === 0) {
            setCurrentAyah(null);
            setStatusMessage('');
        }

        try {
            // Small delay to let database settle
            await new Promise(r => setTimeout(r, 400));

            const ayah = await fetchNextAyah();
            if ((ayah as any).completed) {
                setStatusMessage('جميع الآيات تم شرحها! ✅');
                setLoading(false);
                return;
            }

            if (ayah.isAnnotated) {
                console.warn(`⚠️ Already annotated ayah ${ayah.surahNumber}:${ayah.ayahNumber}. Skip.`);
                setLoading(false);
                setTimeout(() => loadNextAyah(), 300);
                return;
            }

            setupAyah(ayah);

        } catch (err: any) {
            console.error('Load error:', err);

            // Auto-retry on failure to prevent blank page
            if (retryAttempt < MAX_LOAD_RETRIES) {
                const delay = (retryAttempt + 1) * 2000; // 2s, 4s, 6s
                console.log(`🔄 Load failed, retrying in ${delay / 1000}s (attempt ${retryAttempt + 1}/${MAX_LOAD_RETRIES})...`);
                setStatusMessage(`❌ فشل التحميل. إعادة المحاولة في ${delay / 1000} ثانية... (${retryAttempt + 1}/${MAX_LOAD_RETRIES})`);
                await new Promise(r => setTimeout(r, delay));
                return loadNextAyah(retryAttempt + 1);
            }

            setStatusMessage('❌ خطأ في تحميل الآية: ' + err.message + ' — اضغط "تحديث" لإعادة المحاولة');
        } finally {
            setLoading(false);
        }
    };

    const handleAiAnalyze = async () => {
        if (!currentAyah || analyzing) return;

        console.log(`🧠 [AI ANALYZE] Starting analysis for Ayah ${currentAyah.surahNumber}:${currentAyah.ayahNumber}... 🔍`);
        setAnalyzing(true);
        setStatusMessage('🤖 جاري التحليل بواسطة Gemini...');
        try {
            const result = await analyzeWithGemini(
                currentAyah.text,
                currentAyah.surahNumber,
                currentAyah.ayahNumber
            );

            const mergedResult = {
                ...filters,
                ...result,
                wordRoots: result.wordRoots || []
            };

            setFilters(mergedResult);
            setWordRoots(mergedResult.wordRoots);

            setStatusMessage('تم التحليل! مراجعة البيانات مطلوبة 🔍');
            return true; // Success
        } catch (err: any) {
            setStatusMessage('❌ فشل تحليل Gemini: ' + err.message);
            return false; // Failure
        } finally {
            setAnalyzing(false);
        }
    };

    const handlePrevAyah = async () => {
        if (!currentAyah) return;
        setLoading(true);
        setStatusMessage('⏮️ جاري العودة للآية السابقة...');
        try {
            const ayah = await fetchPrevAyah(currentAyah._id);
            setupAyah(ayah);
        } catch (err: any) {
            setStatusMessage('❌ لا توجد آية سابقة: ' + (err.response?.data?.message || err.message));
            setLoading(false);
        }
    };

    const setupAyah = (ayah: Ayah) => {
        setCurrentAyah(ayah);
        setWordRoots(ayah.wordRoots || []);

        const f = (ayah.filters || {}) as any;
        const initialFilters = {
            linguistic: f.linguistic || { discourse_pattern: '', morphological_weight: '', numerical_metrics: { char_count: 0, word_count: 0 } },
            thematic: f.thematic || { internal_timeline: '', target_audience: '', argument_type: '' },
            spatial_emotional: f.spatial_emotional || { locations: [], emotional_state: '' },
            relational: f.relational || { verse_connection: '', keywords: [], roots: [] },
            energetic: f.energetic || { frequency_type: '', impact_level: '' },
            social: f.social || { interaction_type: '', dimension: '' },
            project_management: f.project_management || { phase: '', resources: [], success_law: '' },
            root_mapping: f.root_mapping || { binary_opposition: false, functional_derivation: '' },
            universal_laws: f.universal_laws || { law_type: '', formula: '' },
            semantic_ontology: f.semantic_ontology || { abstract_concepts: [], natural_entities: [], artifacts: [] },
            dialogue_logic: f.dialogue_logic || { argument_category: '', parties: '', tone: '' },
            implementation_filters: f.implementation_filters || { admin_rule: '', crisis_management: '' },
            data_metrics: f.data_metrics || { linguistic_rarity: '', stats: { word_count: 0, char_count: 0 } },
            classification: f.classification || { verse_type: '', revelation_type: '', nature: '', categories: [], entities: [], context: '', roots: [] }
        };

        setFilters(initialFilters);
        setLoading(false);
        console.log(`📖 [DASHBOARD] Loaded Ayah ${ayah.surahNumber}:${ayah.ayahNumber} 🟢`);
    };

    const handleSave = async () => {
        if (!currentAyah) return;
        setStatusMessage('💾 جاري الحفظ...');
        try {
            await saveAnnotation(currentAyah._id, {
                filters,
                wordRoots
            });
            setStatusMessage('تم الحفظ بنجاح! ✅');
            setTimeout(() => loadNextAyah(), 1500);
        } catch (err: any) {
            setStatusMessage('❌ خطأ في الحفظ: ' + err.message);
        }
    };

    const tabs = [
        { id: 0, label: 'التصنيف والبيانات', icon: '📋' },
        { id: 1, label: 'الموضوع والوجود', icon: '🎯' },
        { id: 2, label: 'المكاني ومنطق الحوار', icon: '💭' },
        { id: 3, label: 'الطاقة والاجتماع', icon: '⚡' },
        { id: 4, label: 'السنن والإدارة', icon: '⚖️' },
        { id: 5, label: 'العلاقات والجذور', icon: '🌱' }
    ];

    if (!currentAyah) {
        if (loading) return <div className="flex items-center justify-center min-h-screen bg-slate-50"><p className="text-2xl animate-pulse">جاري التحميل من قاعدة البيانات... ⏳</p></div>;
        return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 gap-6">
                {statusMessage && (
                    <p className={`text-xl font-bold ${statusMessage.includes('❌') ? 'text-red-600' : 'text-blue-900 animate-bounce'}`}>
                        {statusMessage.includes('❌') ? statusMessage : 'تم الانتهاء من جميع الآيات! 🎉'}
                    </p>
                )}
                {!statusMessage && <p className="text-3xl font-black text-blue-900 animate-bounce">تم الانتهاء من جميع الآيات! 🎉</p>}
                <button
                    onClick={() => loadNextAyah()}
                    className="px-8 py-3 bg-blue-600 text-white rounded-xl font-bold shadow-lg hover:bg-blue-700 transition-all"
                >
                    🔄 تحديث البيانات
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-100 p-4 md:p-6" dir="rtl">
            <div className="w-full">
                {/* Header Section */}
                <div className="bg-white rounded-2xl shadow-xl p-6 mb-8 border border-blue-100">
                    <div className="flex flex-col md:flex-row justify-between items-center mb-6 border-b pb-4">
                        <h1 className="text-3xl font-black text-blue-900">
                            سورة {currentAyah.surahNumber} <span className="text-blue-400 mx-2">|</span> آية {currentAyah.ayahNumber}
                        </h1>
                        <div className="text-gray-500 font-medium mt-2 md:mt-0">نظام التحليل المتقدم للقرآن</div>
                    </div>

                    <div className="p-8 bg-gradient-to-r from-blue-900 to-indigo-900 rounded-xl text-white shadow-inner mb-6 relative overflow-hidden">
                        <div className="absolute top-0 right-0 opacity-10 pointer-events-none text-9xl">📖</div>
                        <p className="text-3xl font-arabic text-center leading-relaxed drop-shadow-md">
                            {currentAyah.text}
                        </p>
                    </div>

                    {/* Status Message Display */}
                    {statusMessage && (
                        <div className={`mb-6 p-4 rounded-xl border-2 text-center font-bold animate-bounce ${statusMessage.includes('❌') ? 'bg-red-50 border-red-500 text-red-700' : 'bg-green-50 border-green-500 text-green-800'}`}>
                            {statusMessage}
                        </div>
                    )}

                    {/* Dashboard Controls */}
                    <div className="flex flex-col items-center gap-4 py-6 bg-slate-50 rounded-2xl border border-blue-50">


                        <div className="flex flex-wrap justify-center gap-4">
                            <button
                                onClick={handleAiAnalyze}
                                disabled={analyzing}
                                className={`bg-blue-600 text-white px-8 py-4 rounded-xl font-black transition-all hover:bg-blue-700 disabled:opacity-50`}
                            >
                                {analyzing ? '⏳ جاري التحليل...' : '🤖 تحليل بواسطة Gemini'}
                            </button>

                            <button
                                onClick={handlePrevAyah}
                                className="bg-slate-600 text-white px-8 py-4 rounded-xl font-black transition-all hover:bg-slate-700"
                            >
                                ⏮️ رجوع للآية السابقة
                            </button>

                            <button
                                onClick={handleSave}
                                className="bg-emerald-600 text-white px-8 py-4 rounded-xl font-black transition-all hover:bg-emerald-700"
                            >
                                💾 حفظ الآية والمتابعة
                            </button>

                            {/* Auto Mode Toggle */}
                            <button
                                onClick={() => {
                                    setAutoMode(!autoMode);
                                    if (!autoMode) {
                                        setProcessedCount(0);
                                        setRetryCount(0);
                                    }
                                }}
                                className={`px-8 py-4 rounded-xl font-black transition-all ${autoMode
                                    ? 'bg-red-600 hover:bg-red-700 text-white animate-pulse'
                                    : 'bg-purple-600 hover:bg-purple-700 text-white'
                                    }`}
                            >
                                {autoMode ? '⏹️ إيقاف التلقائي' : '▶️ بدء التلقائي'}
                            </button>
                        </div>

                        {/* Auto Mode Status */}
                        {autoMode && (
                            <div className="mt-4 p-4 bg-purple-100 border-2 border-purple-400 rounded-xl text-center">
                                <p className="text-purple-800 font-bold text-lg">
                                    🤖 الوضع التلقائي نشط | تم معالجة: {processedCount} آية
                                    {retryCount > 0 && ` | محاولة: ${retryCount}/${MAX_RETRIES}`}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Main Content Tabs */}
                <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-100">
                    <div className="flex overflow-x-auto bg-slate-50 p-2 gap-2 border-b">
                        {tabs.map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-6 py-4 rounded-xl font-bold whitespace-nowrap transition-all ${activeTab === tab.id ? 'bg-blue-600 text-white' : 'text-slate-500 hover:bg-white'}`}
                            >
                                <span className="text-xl">{tab.icon}</span>
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="p-8 bg-white min-h-[400px]">
                        {/* Tab 0: Classification & Data Analysis */}
                        {activeTab === 0 && (
                            <div className="space-y-8">
                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-blue-800 border-r-4 border-blue-600 pr-3">تصنيف الآية الشامل</h3>
                                        <div className="grid grid-cols-2 gap-4">
                                            <InputField label="نوع الآية" value={filters.classification.verse_type} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, verse_type: v } })} placeholder="محكمة / متشابهة" />
                                            <InputField label="نوع النزول" value={filters.classification.revelation_type} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, revelation_type: v } })} placeholder="مكية / مدنية" />
                                        </div>
                                        <InputField label="طبيعة الآية" value={filters.classification.nature} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, nature: v } })} placeholder="طاقية / تشريعية..." />
                                        <InputField label="السياق والخلفية" value={filters.classification.context} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, context: v } })} multiline />
                                    </div>
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-indigo-800 border-r-4 border-indigo-600 pr-3">الكيانات والمفاهيم</h3>
                                        <ArrayInputField label="التصنيفات (Categories)" values={filters.classification.categories} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, categories: v } })} />
                                        <ArrayInputField label="الكيانات (Entities)" values={filters.classification.entities} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, entities: v } })} />
                                        <ArrayInputField label="الجذور الرئيسية" values={filters.classification.roots} onChange={(v) => setFilters({ ...filters, classification: { ...filters.classification, roots: v } })} />
                                    </div>
                                </div>
                                <div className="grid md:grid-cols-2 gap-8 border-t pt-8">
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-slate-800 border-r-4 border-slate-600 pr-3">التحليل اللغوي</h3>
                                        <InputField label="نمط الخطاب" value={filters.linguistic.discourse_pattern} onChange={(v) => setFilters({ ...filters, linguistic: { ...filters.linguistic, discourse_pattern: v } })} />
                                        <InputField label="الوزن الصرفي" value={filters.linguistic.morphological_weight} onChange={(v) => setFilters({ ...filters, linguistic: { ...filters.linguistic, morphological_weight: v } })} />
                                    </div>
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-rose-800 border-r-4 border-rose-600 pr-3">البيانات الرقمية والنادرة</h3>
                                        <InputField label="كلمات غريبة/نادرة" value={filters.data_metrics.linguistic_rarity} onChange={(v) => setFilters({ ...filters, data_metrics: { ...filters.data_metrics, linguistic_rarity: v } })} multiline />
                                        <div className="grid grid-cols-2 gap-4">
                                            <InputField label="عدد الأحرف" type="number" value={String(filters.data_metrics.stats.char_count)} onChange={(v) => setFilters({ ...filters, data_metrics: { ...filters.data_metrics, stats: { ...filters.data_metrics.stats, char_count: Number(v) } } })} />
                                            <InputField label="عدد الكلمات" type="number" value={String(filters.data_metrics.stats.word_count)} onChange={(v) => setFilters({ ...filters, data_metrics: { ...filters.data_metrics, stats: { ...filters.data_metrics.stats, word_count: Number(v) } } })} />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Tab 1: Thematic & Ontology */}
                        {activeTab === 1 && (
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <h3 className="text-xl font-black text-orange-800 border-r-4 border-orange-600 pr-3">التحليل الموضوعي</h3>
                                    <InputField label="الزمن الذاتي" value={filters.thematic.internal_timeline} onChange={(v) => setFilters({ ...filters, thematic: { ...filters.thematic, internal_timeline: v } })} />
                                    <InputField label="المخاطب" value={filters.thematic.target_audience} onChange={(v) => setFilters({ ...filters, thematic: { ...filters.thematic, target_audience: v } })} />
                                    <InputField label="نوع الحجة" value={filters.thematic.argument_type} onChange={(v) => setFilters({ ...filters, thematic: { ...filters.thematic, argument_type: v } })} />
                                </div>
                                <div className="space-y-6">
                                    <h3 className="text-xl font-black text-green-800 border-r-4 border-green-600 pr-3">الأنطولوجيا والمعاني</h3>
                                    <ArrayInputField label="مفاهيم كلية" values={filters.semantic_ontology.abstract_concepts} onChange={(v) => setFilters({ ...filters, semantic_ontology: { ...filters.semantic_ontology, abstract_concepts: v } })} />
                                    <ArrayInputField label="كيانات طبيعية" values={filters.semantic_ontology.natural_entities} onChange={(v) => setFilters({ ...filters, semantic_ontology: { ...filters.semantic_ontology, natural_entities: v } })} />
                                    <ArrayInputField label="أدوات ومصنوعات" values={filters.semantic_ontology.artifacts} onChange={(v) => setFilters({ ...filters, semantic_ontology: { ...filters.semantic_ontology, artifacts: v } })} />
                                </div>
                            </div>
                        )}

                        {/* Tab 2: Spatial & Dialogue */}
                        {activeTab === 2 && (
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <h3 className="text-xl font-black text-teal-800 border-r-4 border-teal-600 pr-3">البعد المكاني والانفعالي</h3>
                                    <ArrayInputField label="المواقع المذكورة" values={filters.spatial_emotional.locations} onChange={(v) => setFilters({ ...filters, spatial_emotional: { ...filters.spatial_emotional, locations: v } })} />
                                    <InputField label="الحالة الشعورية" value={filters.spatial_emotional.emotional_state} onChange={(v) => setFilters({ ...filters, spatial_emotional: { ...filters.spatial_emotional, emotional_state: v } })} />
                                </div>
                                <div className="space-y-6">
                                    <h3 className="text-xl font-black text-rose-800 border-r-4 border-rose-600 pr-3">منطق الحوار</h3>
                                    <InputField label="فئة الحجة" value={filters.dialogue_logic.argument_category} onChange={(v) => setFilters({ ...filters, dialogue_logic: { ...filters.dialogue_logic, argument_category: v } })} />
                                    <InputField label="الأطراف" value={filters.dialogue_logic.parties} onChange={(v) => setFilters({ ...filters, dialogue_logic: { ...filters.dialogue_logic, parties: v } })} />
                                    <InputField label="نبرة الخطاب" value={filters.dialogue_logic.tone} onChange={(v) => setFilters({ ...filters, dialogue_logic: { ...filters.dialogue_logic, tone: v } })} />
                                </div>
                            </div>
                        )}

                        {/* Tab 3: Energy & Social */}
                        {activeTab === 3 && (
                            <div className="grid md:grid-cols-2 gap-8">
                                <div className="space-y-6">
                                    <h3 className="text-xl font-black text-yellow-700 border-r-4 border-yellow-500 pr-3">البعد الطاقي</h3>
                                    <InputField label="نوع التردد" value={filters.energetic.frequency_type} onChange={(v) => setFilters({ ...filters, energetic: { ...filters.energetic, frequency_type: v } })} />
                                    <InputField label="مستوى التأثير" value={filters.energetic.impact_level} onChange={(v) => setFilters({ ...filters, energetic: { ...filters.energetic, impact_level: v } })} />
                                </div>
                                <div className="space-y-6">
                                    <h3 className="text-xl font-black text-purple-800 border-r-4 border-purple-600 pr-3">البعد الاجتماعي</h3>
                                    <InputField label="نوع التفاعل" value={filters.social.interaction_type} onChange={(v) => setFilters({ ...filters, social: { ...filters.social, interaction_type: v } })} />
                                    <InputField label="البعد الاجتماعي" value={filters.social.dimension} onChange={(v) => setFilters({ ...filters, social: { ...filters.social, dimension: v } })} />
                                </div>
                            </div>
                        )}

                        {/* Tab 4: Laws & Management */}
                        {activeTab === 4 && (
                            <div className="space-y-8">
                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-cyan-800 border-r-4 border-cyan-600 pr-3">السنن الكونية</h3>
                                        <InputField label="نوع السنة" value={filters.universal_laws.law_type} onChange={(v) => setFilters({ ...filters, universal_laws: { ...filters.universal_laws, law_type: v } })} />
                                        <InputField label="الصيغة (Law Formula)" value={filters.universal_laws.formula} onChange={(v) => setFilters({ ...filters, universal_laws: { ...filters.universal_laws, formula: v } })} />
                                    </div>
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-emerald-800 border-r-4 border-emerald-600 pr-3">إدارة المشروع</h3>
                                        <InputField label="المرحلة" value={filters.project_management.phase} onChange={(v) => setFilters({ ...filters, project_management: { ...filters.project_management, phase: v } })} />
                                        <ArrayInputField label="الموارد" values={filters.project_management.resources} onChange={(v) => setFilters({ ...filters, project_management: { ...filters.project_management, resources: v } })} />
                                        <InputField label="قانون النجاح" value={filters.project_management.success_law} onChange={(v) => setFilters({ ...filters, project_management: { ...filters.project_management, success_law: v } })} />
                                    </div>
                                </div>
                                <div className="border-t pt-8">
                                    <h3 className="text-xl font-black text-red-800 border-r-4 border-red-600 pr-3 mb-6">فلاتر التنفيذ والتعامل مع الأزمات</h3>
                                    <div className="grid md:grid-cols-2 gap-8">
                                        <InputField label="القاعدة الإدارية" value={filters.implementation_filters.admin_rule} onChange={(v) => setFilters({ ...filters, implementation_filters: { ...filters.implementation_filters, admin_rule: v } })} />
                                        <InputField label="إدارة الأزمات" value={filters.implementation_filters.crisis_management} onChange={(v) => setFilters({ ...filters, implementation_filters: { ...filters.implementation_filters, crisis_management: v } })} />
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* Tab 5: Relations & Roots */}
                        {activeTab === 5 && (
                            <div className="space-y-8">
                                <div className="grid md:grid-cols-2 gap-8">
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-indigo-900 border-r-4 border-indigo-700 pr-3">العلاقات البينية</h3>
                                        <InputField label="اتصال الآية" value={filters.relational.verse_connection} onChange={(v) => setFilters({ ...filters, relational: { ...filters.relational, verse_connection: v } })} />
                                        <ArrayInputField label="الكلمات المفتاحية" values={filters.relational.keywords} onChange={(v) => setFilters({ ...filters, relational: { ...filters.relational, keywords: v } })} />
                                    </div>
                                    <div className="space-y-6">
                                        <h3 className="text-xl font-black text-amber-800 border-r-4 border-amber-600 pr-3">تخريط الجذور</h3>
                                        <div className="flex items-center gap-4 bg-amber-50 p-4 rounded-xl border border-amber-100 mb-4">
                                            <label className="font-bold text-amber-900">التقابل الثنائي (Binary Opposition):</label>
                                            <button
                                                onClick={() => setFilters({ ...filters, root_mapping: { ...filters.root_mapping, binary_opposition: !filters.root_mapping.binary_opposition } })}
                                                className={`relative inline-flex h-6 w-12 items-center rounded-full transition-all ${filters.root_mapping.binary_opposition ? 'bg-amber-600' : 'bg-gray-300'}`}
                                            >
                                                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${filters.root_mapping.binary_opposition ? 'translate-x-7' : 'translate-x-1'}`} />
                                            </button>
                                        </div>
                                        <InputField label="الاشتقاق الوظيفي" value={filters.root_mapping.functional_derivation} onChange={(v) => setFilters({ ...filters, root_mapping: { ...filters.root_mapping, functional_derivation: v } })} />
                                    </div>
                                </div>

                                <div className="border-t pt-8">
                                    <h3 className="text-xl font-black text-emerald-900 mb-6 flex items-center gap-2">🌱 خريطة جذور الكلمات</h3>
                                    <div className="flex flex-wrap gap-4">
                                        {wordRoots.length > 0 ? wordRoots.map((wr, i) => (
                                            <div key={i} className="flex gap-4 items-center bg-white px-6 py-4 rounded-2xl border-2 border-green-100 shadow-sm transition-all hover:scale-105">
                                                <span className="text-2xl font-arabic font-black text-slate-800">{wr.word}</span>
                                                <span className="text-green-300 text-xl font-black">❯❯</span>
                                                <span className="text-2xl font-black bg-green-600 text-white px-4 py-1 rounded-lg tracking-[0.5em] shadow-sm">{wr.root}</span>
                                            </div>
                                        )) : <p className="text-slate-400 italic bg-slate-50 p-4 rounded-xl w-full text-center">لم يتم تعيين جذور بعد لهذه الآية...</p>}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

const InputField: React.FC<{ label: string, value: string, onChange: (v: string) => void, type?: string, multiline?: boolean, placeholder?: string }> = ({ label, value, onChange, type = 'text', multiline = false, placeholder = '' }) => (
    <div className="group">
        <label className="block font-bold text-slate-600 mb-2 group-focus-within:text-blue-600 transition-colors">{label}</label>
        {multiline ? (
            <textarea
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:bg-white focus:border-blue-400 outline-none transition-all resize-none shadow-sm"
                rows={3}
            />
        ) : (
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:bg-white focus:border-blue-400 outline-none transition-all shadow-sm"
            />
        )}
    </div>
);

const ArrayInputField: React.FC<{ label: string, values: string[], onChange: (v: string[]) => void }> = ({ label, values, onChange }) => {
    const [input, setInput] = useState('');
    const addItem = () => { if (input.trim()) { onChange([...values, input.trim()]); setInput(''); } };
    const removeItem = (index: number) => { onChange(values.filter((_, i) => i !== index)); };

    return (
        <div className="group">
            <label className="block font-bold text-slate-600 mb-2 group-focus-within:text-blue-600 transition-colors">{label}</label>
            <div className="flex gap-2 mb-3">
                <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addItem())}
                    className="flex-1 p-4 bg-slate-50 border-2 border-slate-100 rounded-xl focus:bg-white focus:border-blue-400 outline-none transition-all shadow-sm"
                    placeholder="أضف عنصراً جديداً..."
                />
                <button
                    onClick={addItem}
                    className="px-6 bg-blue-100 text-blue-600 rounded-xl font-black text-2xl hover:bg-blue-600 hover:text-white transition-all shadow-sm"
                >
                    +
                </button>
            </div>
            <div className="flex flex-wrap gap-2">
                {values.map((v, i) => (
                    <div key={i} className="flex items-center gap-2 bg-blue-50 text-blue-800 px-4 py-2 rounded-xl font-bold border border-blue-100 shadow-sm animate-fadeIn">
                        {v}
                        <button
                            onClick={() => removeItem(i)}
                            className="text-red-400 hover:text-red-600 font-black text-xl leading-none"
                        >
                            ×
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default AnnotationDashboard;
