# Quran Mind Map — خريطة القرآن

> **استكشف القرآن الكريم بطريقة جديدة عبر البحث بالجذور العربية، وأسماء الله الحسنى، والأوامر والنواهي، وفهرس السور التفاعلي.**
>
> An offline-first, cross-platform **React Native & Expo** application (Web, Android, iOS) for exploring the Holy Quran through Arabic trilateral roots, morphological derivatives, Divine Names & Attributes, Quranic Commands & Prohibitions, and an interactive Surah reader.

---

## Key Features

- **Arabic Root & Multi-Word Search (`HomeScreen`)**
  - Enter a single Arabic word or **multiple comma-separated words** (supporting both Latin `,` and Arabic `،`) to automatically resolve their Arabic roots and surface every derived form across the Quran.
  - Built-in Arabic normalization (diacritics/tashkeel removal, Alef/Hamza/Taa Marbuta/Alef Maksura normalization, and prefix/suffix stripping) with fallback to direct full-text search.
  - **Smart Filtering**: Filter results by **Makki / Madani** revelation type and multi-select specific morphological derivatives.
  - **Inline Context Expansion**: Expand previous (`▶`) and next (`◀`) verses directly inside any verse card to read the surrounding passage without leaving the results.
  - **Interactive Clickable Words**: Tap any word in any verse to open a nested root-lookup popup with a **navigation history stack** for deep word-by-word exploration.
- **Names of Allah Explorer (أسماء الله الحسنى)**
  - Dedicated view grouping verses across **178** unique Names of Allah and compound Divine Attributes (highlighting **12** primary names and organized into **17** thematic categories).
- **Commands & Prohibitions Explorer (الأوامر والنواهي)**
  - Curated thematic index of **78** Quranic command patterns and **71** prohibition patterns spanning creed, worship, ethics, financial transactions, family & society, da'wah, and sanctity of life.
- **Surah Index & Interactive Quran Reader (`SurahListScreen` & `QuranReaderScreen`)**
  - Searchable RTL grid of all **114 Surahs** (by Arabic name, English transliteration, or Surah number), color-coded by **Makki (86)** and **Madani (28)**.
  - Full Surah reading experience where every word is tappable, launching stacked root-search modals with expandable adjacent verses.
- **Mind Map Tree Visualization (`src/components/MindMap/`)**
  - Reusable interactive SVG tree layout engine (`MindMapView`, `MindMapNode`, `TreeLayout`, `VerseCard`, `VerseModal`) with pan, pinch-to-zoom, and stepped zoom controls.
- **100% Offline-First & RTL Native**
  - All Quran text, root indices, surah metadata, and thematic collections are bundled locally—no external API keys or internet connection required at runtime.
  - Styled with an Islamic emerald-and-gold palette (`#0D6B4B` / `#D4AF37`) and **Amiri** Arabic typography (`@expo-google-fonts/amiri`).

---

## Dataset & Index Statistics

| Metric | Count | Source |
| :--- | ---: | :--- |
| Quranic Verses (Ayat) | **6,236** | `src/data/versesData.ts` |
| Surahs (Makki / Madani) | **114** (86 / 28) | `src/data/surahsData.ts` |
| Indexed Arabic Roots | **1,922** | `src/data/quranRoots.json` |
| Unique Quranic Words | **14,807** | `src/data/rootDerivationsMap.json` |
| Root-Mapped Words | **13,340** | `src/data/wordsDataIndex.ts` |
| Total Indexed Word Occurrences | **94,259** | `src/data/rootDerivationsMap.json` |
| Names of Allah & Divine Attributes | **178** unique (12 primary) | `src/data/namesOfAllah.ts` |
| Commands & Prohibitions Patterns | **149** (78 commands / 71 prohibitions) | `src/data/commandsAndProhibitions.ts` |

---

## Tech Stack

- **Framework:** [Expo SDK 54](https://expo.dev/) + [React Native 0.81](https://reactnative.dev/) + [React 19](https://react.dev/)
- **Language:** [TypeScript 5.9](https://www.typescriptlang.org/) (strict mode)
- **Navigation:** [React Navigation v7](https://reactnavigation.org/) (`@react-navigation/native-stack`)
- **UI, Gestures & Graphics:** `react-native-gesture-handler`, `react-native-reanimated`, `react-native-svg`, `react-native-safe-area-context`, `react-native-web`
- **Typography:** `@expo-google-fonts/amiri` via `expo-font`
- **Web Hosting:** Configured for [Netlify](https://www.netlify.com/) via `netlify.toml`

---

## Architecture Overview

```mermaid
flowchart TD
    App["App.tsx (Navigation + Amiri Fonts)"] --> Home["HomeScreen (Root & Multi-Word Search)"]
    App --> RootSearch["RootSearchScreen (Grouped Derivatives / Thematic Lists)"]
    App --> SurahList["SurahListScreen (114 Surahs Grid)"]
    App --> Reader["QuranReaderScreen (Interactive Surah Reader)"]

    Home --> QuranSvc["src/services/quranService.ts"]
    Home --> RootSvc["src/services/rootService.ts"]
    Reader --> QuranSvc
    Reader --> RootSvc
    SurahList --> QuranSvc

    QuranSvc --> Verses["versesData.ts (6,236 Ayat)"]
    QuranSvc --> Surahs["surahsData.ts (114 Surahs)"]
    QuranSvc --> Index["wordsDataIndex.ts (Roots & Derivatives)"]
    RootSvc --> Index
    Home --> Names["namesOfAllah.ts"]
    Home --> Commands["commandsAndProhibitions.ts"]
```

### Project Structure

```text
quran-fadi/
├── App.tsx                         # Entry point, Amiri font loading, Navigation stack
├── index.ts                        # Expo root component registration
├── app.json                        # Expo & RTL Arabic PWA web metadata
├── netlify.toml                    # Netlify static web build & SPA redirect rules
├── assets/                         # App icons, splash screen, and Divine Names PDF reference
├── scripts/                        # Node.js utilities for building & verifying root indices
│   ├── buildRootMap.js             # Generates rootDerivationsMap.json & wordsDataIndex.ts
│   ├── generateRootWords.js        # Morphological root-derivative matching ("سألتمونيها" rules)
│   ├── buildIndex.js               # Word-root-verse index builder
│   ├── cleanIndex.js               # Heuristic cleanup for root-word mappings
│   ├── debugRoots.js               # Root lookup verification utility
│   └── debugVerse.js               # Single verse inspection utility
└── src/
    ├── components/
    │   ├── SearchInput.tsx         # RTL Arabic search input component
    │   ├── VerseModal.tsx          # Modal displaying full verse details & navigation
    │   └── MindMap/                # Interactive SVG mind map engine
    │       ├── MindMapView.tsx     # Pan/pinch/zoom canvas & connections
    │       ├── MindMapNode.tsx     # Root, derivative, and verse nodes
    │       ├── TreeLayout.ts       # Hierarchical & radial tree layout calculator
    │       └── VerseCard.tsx       # Compact verse card for tree nodes
    ├── data/
    │   ├── versesData.ts           # Complete Quran text (6,236 verses)
    │   ├── surahsData.ts           # 114 Surahs with Makki/Madani classification
    │   ├── wordsDataIndex.ts       # Precompiled rootDerivatives & wordToRoot index
    │   ├── quranRoots.json         # Source root occurrences (1,922 roots)
    │   ├── rootDerivationsMap.json # Full JSON map of roots to derivatives
    │   ├── rootWordsMap.json       # Root-to-words lookup table
    │   ├── namesOfAllah.ts         # Single & compound Names of Allah
    │   ├── namesHierarchy.ts       # 17 thematic categories of Divine Names
    │   └── commandsAndProhibitions.ts # Curated Quranic Commands & Prohibitions
    ├── screens/
    │   ├── HomeScreen.tsx          # Search, filters, inline context & word popup
    │   ├── RootSearchScreen.tsx    # Derivative chips & filtered verse results
    │   ├── SurahListScreen.tsx     # Searchable 114-Surah index grid
    │   ├── QuranReaderScreen.tsx   # Full Surah reader with stacked word modals
    │   └── MindMapScreen.tsx       # Tree visualization screen
    ├── services/
    │   ├── rootService.ts          # Arabic normalization, stemming & root lookup
    │   └── quranService.ts         # Verse retrieval, adjacency, highlighting & keyword search
    └── styles/
        └── theme.ts                # Colors, typography, spacing & shadow tokens
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- npm (included with Node.js)
- Optional for mobile testing: [Expo Go](https://expo.dev/go) app on Android/iOS, Android Studio, or Xcode

### Installation

```bash
git clone https://github.com/1stepcv/quran-fadi.git
cd quran-fadi
npm install
```

### Running the App

```bash
# Start Expo development server
npm start

# Run in web browser
npm run web

# Run on Android emulator / device
npm run android

# Run on iOS simulator / device (macOS)
npm run ios
```

### Production Web Build & Deployment (Netlify)

The repository includes `netlify.toml`, configured to export the static Expo Web bundle into `dist/` with SPA fallback routing:

```bash
npx expo export
```

Deploy directly by connecting this repository to Netlify—it will automatically run `npx expo export` and publish `dist/`.

---

## Data Indexing Scripts

The precompiled indices in `src/data/` are already committed so the app works immediately out of the box. If you modify the underlying root mappings or want to regenerate/inspect the indices:

```bash
# Rebuild rootDerivationsMap.json and wordsDataIndex.ts from versesData.ts & quranRoots.json
node scripts/buildRootMap.js

# Clean noisy root-derivative associations using consonant heuristics
node scripts/cleanIndex.js

# Inspect root mappings or a specific verse
node scripts/debugRoots.js
node scripts/debugVerse.js
```

---

## Contributing

Contributions, linguistic corrections, bug reports, and feature ideas are welcome! Please read [CONTRIBUTING.md](./CONTRIBUTING.md) before opening a pull request.

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
