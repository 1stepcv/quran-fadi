const mongoose = require('mongoose');

const AyahSchema = new mongoose.Schema({
  surahNumber: { type: Number, required: true },
  ayahNumber: { type: Number, required: true },
  text: { type: String, required: true },

  // Word-level interactions (Roots)
  // Store an array of objects where we map specific word indices or raw words to roots
  wordRoots: [{
    word: String,
    root: String,
    wordIndex: Number // Optional: to handle duplicate words correctly
  }],

  // Refined Filters for sophisticated Quranic analysis
  // Merged Filters for comprehensive Quranic analysis (Original 8 + New 5)
  filters: {
    // 1. Linguistic Analysis
    linguistic: {
      discourse_pattern: String, // نمط الخطاب: نداء، أمر، نهي، استفهام، إخبار
      morphological_weight: String, // الوزن الصرفي
      numerical_metrics: {
        char_count: Number,
        word_count: Number
      }
    },

    // 2. Thematic Filters
    thematic: {
      internal_timeline: String, // الزمن الذاتي: ماضي، حاضر، مستقبل
      target_audience: String, // المخاطب: المؤمنون، الكافرون، الناس
      argument_type: String // نوع الحجة: عقلية، وجدانية، تاريخية
    },

    // 3. Spatial & Emotional
    spatial_emotional: {
      locations: [String], // أماكن مذكورة
      emotional_state: String // الحالة الشعورية: طمأنينة، صبر، رجاء
    },

    // 4. Relational Data
    relational: {
      verse_connection: String, // العلاقة بما قبلها: تفسير، تأكيد، تفصيل
      keywords: [String], // كلمات مفتاحية
      roots: [String] // جذور ثلاثية
    },

    // 5. Energetic Frequency (التواتر الطاقي)
    energetic: {
      frequency_type: String, // بناء، حماية، تطهير
      impact_level: String // شدة الأثر الطاقي
    },

    // 6. Social Intelligence (الذكاء الاجتماعي)
    social: {
      interaction_type: String, // إدارة صراع، آداب حديث، تفاوض
      dimension: String // أفقية، عمودية، داخلية
    },

    // 7. Divine Project Management (إدارة المشاريع الربانية)
    project_management: {
      phase: String, // نية، تنفيذ، تقييم، استدامة
      resources: [String], // وقت، جهد، مال، صبر، علم
      success_law: String // قانون كوني مستخرج
    },

    // 8. Cross-Root Mapping (الارتباط الجذري)
    root_mapping: {
      binary_opposition: Boolean, // هل يوجد تضاد جذري
      functional_derivation: String // التمييز بين الثبات والحركة
    },

    // --- New Dimensions ---

    // 9. Universal Laws (السنن الكونية)
    universal_laws: {
      law_type: String, // قانون السببية، قانون التداول، قانون الوفرة والندرة
      formula: String   // العلاقة: إذا حدث X يقع Y
    },

    // 10. Semantic Ontology (الأنطولوجيا والمعاني)
    semantic_ontology: {
      abstract_concepts: [String], // مفاهيم كلية: استخلاف، أمانة، حرية
      natural_entities: [String],  // كيانات: أجرام سماوية، ظواهر جوية
      artifacts: [String]          // أدوات ومصنوعات: قلم، سفينة، حديد
    },

    // 11. Dialogue Logic (أنماط الحوار والمنطق)
    dialogue_logic: {
      argument_category: String, // حجة عقلية، فطريّة، تاريخية
      parties: String,          // أطراف الحوار: الله والملائكة، النفس وذاتها
      tone: String               // نبرة الخطاب: تبشير، تحذير، مواساة، تعليم
    },

    // 12. Implementation Filters (التطبيقات العملية والإدارية)
    implementation_filters: {
      admin_rule: String,        // شورى، وفاء بالعقود، عدل
      crisis_management: String  // خطوات عملية لتجاوز الأزمات أو الصدمات
    },

    // 13. Data Metrics (البيانات الرقمية واللغوية)
    data_metrics: {
      linguistic_rarity: String, // كلمات غريبة أو نادرة
      stats: {
        word_count: Number,
        char_count: Number
      }
    },

    // 14. Classification & Meta Analysis (التصنيف والتحليل الشامل)
    classification: {
      verse_type: String,      // نوع الآية: محكمة، متشابهة
      revelation_type: String, // نوع النزول: مكية، مدنية
      nature: String,          // طبيعة الآية: طاقية، تشريعية، أخلاقية، قصصية
      categories: [String],    // التصنيفات: العقيدة، اليوم الآخر، إلخ
      entities: [String],      // الكيانات والأسماء المذكورة
      context: String,         // سياق الآية وخلفيتها
      roots: [String]          // الجذور الثلاثية (تكرار للسهولة)
    }
  },

  isAnnotated: { type: Boolean, default: false }
});

// Compound index for fast lookup
AyahSchema.index({ surahNumber: 1, ayahNumber: 1 }, { unique: true });

module.exports = mongoose.model('Ayah', AyahSchema);
