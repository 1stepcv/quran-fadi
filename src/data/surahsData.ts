// Surah metadata including Makki/Madani revelation type
// مكية = Revealed in Mecca (before Hijra)
// مدنية = Revealed in Medina (after Hijra)

export interface SurahInfo {
    number: number;
    arabic: string;
    english: string;
    type: 'مكية' | 'مدنية';
    versesCount: number;
}

export const surahsData: SurahInfo[] = [
    { number: 1, arabic: 'الفاتحة', english: 'Al-Fatiha', type: 'مكية', versesCount: 7 },
    { number: 2, arabic: 'البقرة', english: 'Al-Baqarah', type: 'مدنية', versesCount: 286 },
    { number: 3, arabic: 'آل عمران', english: 'Ali Imran', type: 'مدنية', versesCount: 200 },
    { number: 4, arabic: 'النساء', english: 'An-Nisa', type: 'مدنية', versesCount: 176 },
    { number: 5, arabic: 'المائدة', english: 'Al-Maidah', type: 'مدنية', versesCount: 120 },
    { number: 6, arabic: 'الأنعام', english: 'Al-Anam', type: 'مكية', versesCount: 165 },
    { number: 7, arabic: 'الأعراف', english: 'Al-Araf', type: 'مكية', versesCount: 206 },
    { number: 8, arabic: 'الأنفال', english: 'Al-Anfal', type: 'مدنية', versesCount: 75 },
    { number: 9, arabic: 'التوبة', english: 'At-Tawbah', type: 'مدنية', versesCount: 129 },
    { number: 10, arabic: 'يونس', english: 'Yunus', type: 'مكية', versesCount: 109 },
    { number: 11, arabic: 'هود', english: 'Hud', type: 'مكية', versesCount: 123 },
    { number: 12, arabic: 'يوسف', english: 'Yusuf', type: 'مكية', versesCount: 111 },
    { number: 13, arabic: 'الرعد', english: 'Ar-Rad', type: 'مدنية', versesCount: 43 },
    { number: 14, arabic: 'إبراهيم', english: 'Ibrahim', type: 'مكية', versesCount: 52 },
    { number: 15, arabic: 'الحجر', english: 'Al-Hijr', type: 'مكية', versesCount: 99 },
    { number: 16, arabic: 'النحل', english: 'An-Nahl', type: 'مكية', versesCount: 128 },
    { number: 17, arabic: 'الإسراء', english: 'Al-Isra', type: 'مكية', versesCount: 111 },
    { number: 18, arabic: 'الكهف', english: 'Al-Kahf', type: 'مكية', versesCount: 110 },
    { number: 19, arabic: 'مريم', english: 'Maryam', type: 'مكية', versesCount: 98 },
    { number: 20, arabic: 'طه', english: 'Ta-Ha', type: 'مكية', versesCount: 135 },
    { number: 21, arabic: 'الأنبياء', english: 'Al-Anbiya', type: 'مكية', versesCount: 112 },
    { number: 22, arabic: 'الحج', english: 'Al-Hajj', type: 'مدنية', versesCount: 78 },
    { number: 23, arabic: 'المؤمنون', english: 'Al-Muminun', type: 'مكية', versesCount: 118 },
    { number: 24, arabic: 'النور', english: 'An-Nur', type: 'مدنية', versesCount: 64 },
    { number: 25, arabic: 'الفرقان', english: 'Al-Furqan', type: 'مكية', versesCount: 77 },
    { number: 26, arabic: 'الشعراء', english: 'Ash-Shuara', type: 'مكية', versesCount: 227 },
    { number: 27, arabic: 'النمل', english: 'An-Naml', type: 'مكية', versesCount: 93 },
    { number: 28, arabic: 'القصص', english: 'Al-Qasas', type: 'مكية', versesCount: 88 },
    { number: 29, arabic: 'العنكبوت', english: 'Al-Ankabut', type: 'مكية', versesCount: 69 },
    { number: 30, arabic: 'الروم', english: 'Ar-Rum', type: 'مكية', versesCount: 60 },
    { number: 31, arabic: 'لقمان', english: 'Luqman', type: 'مكية', versesCount: 34 },
    { number: 32, arabic: 'السجدة', english: 'As-Sajdah', type: 'مكية', versesCount: 30 },
    { number: 33, arabic: 'الأحزاب', english: 'Al-Ahzab', type: 'مدنية', versesCount: 73 },
    { number: 34, arabic: 'سبأ', english: 'Saba', type: 'مكية', versesCount: 54 },
    { number: 35, arabic: 'فاطر', english: 'Fatir', type: 'مكية', versesCount: 45 },
    { number: 36, arabic: 'يس', english: 'Ya-Sin', type: 'مكية', versesCount: 83 },
    { number: 37, arabic: 'الصافات', english: 'As-Saffat', type: 'مكية', versesCount: 182 },
    { number: 38, arabic: 'ص', english: 'Sad', type: 'مكية', versesCount: 88 },
    { number: 39, arabic: 'الزمر', english: 'Az-Zumar', type: 'مكية', versesCount: 75 },
    { number: 40, arabic: 'غافر', english: 'Ghafir', type: 'مكية', versesCount: 85 },
    { number: 41, arabic: 'فصلت', english: 'Fussilat', type: 'مكية', versesCount: 54 },
    { number: 42, arabic: 'الشورى', english: 'Ash-Shura', type: 'مكية', versesCount: 53 },
    { number: 43, arabic: 'الزخرف', english: 'Az-Zukhruf', type: 'مكية', versesCount: 89 },
    { number: 44, arabic: 'الدخان', english: 'Ad-Dukhan', type: 'مكية', versesCount: 59 },
    { number: 45, arabic: 'الجاثية', english: 'Al-Jathiyah', type: 'مكية', versesCount: 37 },
    { number: 46, arabic: 'الأحقاف', english: 'Al-Ahqaf', type: 'مكية', versesCount: 35 },
    { number: 47, arabic: 'محمد', english: 'Muhammad', type: 'مدنية', versesCount: 38 },
    { number: 48, arabic: 'الفتح', english: 'Al-Fath', type: 'مدنية', versesCount: 29 },
    { number: 49, arabic: 'الحجرات', english: 'Al-Hujurat', type: 'مدنية', versesCount: 18 },
    { number: 50, arabic: 'ق', english: 'Qaf', type: 'مكية', versesCount: 45 },
    { number: 51, arabic: 'الذاريات', english: 'Adh-Dhariyat', type: 'مكية', versesCount: 60 },
    { number: 52, arabic: 'الطور', english: 'At-Tur', type: 'مكية', versesCount: 49 },
    { number: 53, arabic: 'النجم', english: 'An-Najm', type: 'مكية', versesCount: 62 },
    { number: 54, arabic: 'القمر', english: 'Al-Qamar', type: 'مكية', versesCount: 55 },
    { number: 55, arabic: 'الرحمن', english: 'Ar-Rahman', type: 'مدنية', versesCount: 78 },
    { number: 56, arabic: 'الواقعة', english: 'Al-Waqiah', type: 'مكية', versesCount: 96 },
    { number: 57, arabic: 'الحديد', english: 'Al-Hadid', type: 'مدنية', versesCount: 29 },
    { number: 58, arabic: 'المجادلة', english: 'Al-Mujadilah', type: 'مدنية', versesCount: 22 },
    { number: 59, arabic: 'الحشر', english: 'Al-Hashr', type: 'مدنية', versesCount: 24 },
    { number: 60, arabic: 'الممتحنة', english: 'Al-Mumtahanah', type: 'مدنية', versesCount: 13 },
    { number: 61, arabic: 'الصف', english: 'As-Saf', type: 'مدنية', versesCount: 14 },
    { number: 62, arabic: 'الجمعة', english: 'Al-Jumuah', type: 'مدنية', versesCount: 11 },
    { number: 63, arabic: 'المنافقون', english: 'Al-Munafiqun', type: 'مدنية', versesCount: 11 },
    { number: 64, arabic: 'التغابن', english: 'At-Taghabun', type: 'مدنية', versesCount: 18 },
    { number: 65, arabic: 'الطلاق', english: 'At-Talaq', type: 'مدنية', versesCount: 12 },
    { number: 66, arabic: 'التحريم', english: 'At-Tahrim', type: 'مدنية', versesCount: 12 },
    { number: 67, arabic: 'الملك', english: 'Al-Mulk', type: 'مكية', versesCount: 30 },
    { number: 68, arabic: 'القلم', english: 'Al-Qalam', type: 'مكية', versesCount: 52 },
    { number: 69, arabic: 'الحاقة', english: 'Al-Haqqah', type: 'مكية', versesCount: 52 },
    { number: 70, arabic: 'المعارج', english: 'Al-Maarij', type: 'مكية', versesCount: 44 },
    { number: 71, arabic: 'نوح', english: 'Nuh', type: 'مكية', versesCount: 28 },
    { number: 72, arabic: 'الجن', english: 'Al-Jinn', type: 'مكية', versesCount: 28 },
    { number: 73, arabic: 'المزمل', english: 'Al-Muzzammil', type: 'مكية', versesCount: 20 },
    { number: 74, arabic: 'المدثر', english: 'Al-Muddaththir', type: 'مكية', versesCount: 56 },
    { number: 75, arabic: 'القيامة', english: 'Al-Qiyamah', type: 'مكية', versesCount: 40 },
    { number: 76, arabic: 'الإنسان', english: 'Al-Insan', type: 'مدنية', versesCount: 31 },
    { number: 77, arabic: 'المرسلات', english: 'Al-Mursalat', type: 'مكية', versesCount: 50 },
    { number: 78, arabic: 'النبأ', english: 'An-Naba', type: 'مكية', versesCount: 40 },
    { number: 79, arabic: 'النازعات', english: 'An-Naziat', type: 'مكية', versesCount: 46 },
    { number: 80, arabic: 'عبس', english: 'Abasa', type: 'مكية', versesCount: 42 },
    { number: 81, arabic: 'التكوير', english: 'At-Takwir', type: 'مكية', versesCount: 29 },
    { number: 82, arabic: 'الانفطار', english: 'Al-Infitar', type: 'مكية', versesCount: 19 },
    { number: 83, arabic: 'المطففين', english: 'Al-Mutaffifin', type: 'مكية', versesCount: 36 },
    { number: 84, arabic: 'الانشقاق', english: 'Al-Inshiqaq', type: 'مكية', versesCount: 25 },
    { number: 85, arabic: 'البروج', english: 'Al-Buruj', type: 'مكية', versesCount: 22 },
    { number: 86, arabic: 'الطارق', english: 'At-Tariq', type: 'مكية', versesCount: 17 },
    { number: 87, arabic: 'الأعلى', english: 'Al-Ala', type: 'مكية', versesCount: 19 },
    { number: 88, arabic: 'الغاشية', english: 'Al-Ghashiyah', type: 'مكية', versesCount: 26 },
    { number: 89, arabic: 'الفجر', english: 'Al-Fajr', type: 'مكية', versesCount: 30 },
    { number: 90, arabic: 'البلد', english: 'Al-Balad', type: 'مكية', versesCount: 20 },
    { number: 91, arabic: 'الشمس', english: 'Ash-Shams', type: 'مكية', versesCount: 15 },
    { number: 92, arabic: 'الليل', english: 'Al-Layl', type: 'مكية', versesCount: 21 },
    { number: 93, arabic: 'الضحى', english: 'Ad-Duha', type: 'مكية', versesCount: 11 },
    { number: 94, arabic: 'الشرح', english: 'Ash-Sharh', type: 'مكية', versesCount: 8 },
    { number: 95, arabic: 'التين', english: 'At-Tin', type: 'مكية', versesCount: 8 },
    { number: 96, arabic: 'العلق', english: 'Al-Alaq', type: 'مكية', versesCount: 19 },
    { number: 97, arabic: 'القدر', english: 'Al-Qadr', type: 'مكية', versesCount: 5 },
    { number: 98, arabic: 'البينة', english: 'Al-Bayyinah', type: 'مدنية', versesCount: 8 },
    { number: 99, arabic: 'الزلزلة', english: 'Az-Zalzalah', type: 'مدنية', versesCount: 8 },
    { number: 100, arabic: 'العاديات', english: 'Al-Adiyat', type: 'مكية', versesCount: 11 },
    { number: 101, arabic: 'القارعة', english: 'Al-Qariah', type: 'مكية', versesCount: 11 },
    { number: 102, arabic: 'التكاثر', english: 'At-Takathur', type: 'مكية', versesCount: 8 },
    { number: 103, arabic: 'العصر', english: 'Al-Asr', type: 'مكية', versesCount: 3 },
    { number: 104, arabic: 'الهمزة', english: 'Al-Humazah', type: 'مكية', versesCount: 9 },
    { number: 105, arabic: 'الفيل', english: 'Al-Fil', type: 'مكية', versesCount: 5 },
    { number: 106, arabic: 'قريش', english: 'Quraysh', type: 'مكية', versesCount: 4 },
    { number: 107, arabic: 'الماعون', english: 'Al-Maun', type: 'مكية', versesCount: 7 },
    { number: 108, arabic: 'الكوثر', english: 'Al-Kawthar', type: 'مكية', versesCount: 3 },
    { number: 109, arabic: 'الكافرون', english: 'Al-Kafirun', type: 'مكية', versesCount: 6 },
    { number: 110, arabic: 'النصر', english: 'An-Nasr', type: 'مدنية', versesCount: 3 },
    { number: 111, arabic: 'المسد', english: 'Al-Masad', type: 'مكية', versesCount: 5 },
    { number: 112, arabic: 'الإخلاص', english: 'Al-Ikhlas', type: 'مكية', versesCount: 4 },
    { number: 113, arabic: 'الفلق', english: 'Al-Falaq', type: 'مكية', versesCount: 5 },
    { number: 114, arabic: 'الناس', english: 'An-Nas', type: 'مكية', versesCount: 6 },
];

// Quick lookup by surah number
export const surahsMap: Record<number, SurahInfo> = Object.fromEntries(
    surahsData.map(s => [s.number, s])
);

// Get surah type (Makki or Madani)
export function getSurahType(surahNumber: number): 'مكية' | 'مدنية' | null {
    return surahsMap[surahNumber]?.type || null;
}

// Filter surahs by type
export function getSurahsByType(type: 'مكية' | 'مدنية'): SurahInfo[] {
    return surahsData.filter(s => s.type === type);
}

// Count surahs
export const makkiCount = surahsData.filter(s => s.type === 'مكية').length;  // 86
export const madaniCount = surahsData.filter(s => s.type === 'مدنية').length; // 28
