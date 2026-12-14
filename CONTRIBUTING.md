# Contributing to Quran Mind Map (خريطة القرآن)

Thank you for your interest in contributing to **Quran Mind Map**! Whether you are fixing a bug, refining Arabic root mappings, improving RTL layouts, or proposing a new feature, your contributions are appreciated.

## How to Contribute

1. **Fork the repository** and create a feature branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   ```
2. **Install dependencies and run locally**:
   ```bash
   npm install
   npm run web
   ```
3. **Verify TypeScript types and web export** before committing:
   ```bash
   npx tsc --noEmit
   npx expo export
   ```
4. **Commit your changes** with clear, descriptive messages and open a Pull Request targeting `main`.

## Accuracy Guidelines for Quranic Text & Roots

- **Never alter Quranic verse text** (`src/data/versesData.ts`) manually without verifying against an authoritative Uthmani/Tanzil source.
- If you report or fix an Arabic root mapping issue, include the exact `surah:ayah` verse key (e.g., `2:255`), the Arabic word, the current root shown, and the expected trilateral root.
- When updating root index scripts in `scripts/`, verify that `scripts/debugRoots.js` and `scripts/debugVerse.js` produce expected outputs before regenerating `src/data/wordsDataIndex.ts`.

## Reporting Issues

- Use the **Bug Report** template for UI glitches, RTL rendering bugs, or incorrect root/verse matches.
- Use the **Feature Request** template for new exploration tools, filters, or accessibility improvements.
