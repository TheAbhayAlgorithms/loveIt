# loveIt

Interactive 3D blooming rose experience built with Next.js, React, Three.js, and Motion.

## Key Features

- **3D Rose Canvas (`RoseCanvas`)**: Real-time Three.js 3D rose with interactive bloom progress control.
- **Multilingual Picker (`LanguagePicker`)**: Select and preview messages across languages (`src/data/languages.ts`).
- **Playback & Motion Controls**: Manual bloom slider, auto-rotate toggle, replay trigger, and `useReducedMotion` support.

## Tech Stack

- **Framework**: Next.js 16.5 (App Router), React 19, TypeScript
- **3D & Animation**: Three.js (`three`), Motion (`motion`), `@radix-ui/react-tabs`, `lucide-react`

## Prerequisites

- Node.js 20+ and npm

## Installation & Running

```bash
git clone https://github.com/TheAbhayAlgorithms/loveIt.git
cd loveIt
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Available scripts in `package.json`:

- `npm run dev` — Start development server
- `npm run build` — Build for production
- `npm run start` — Start production server

## Folder Structure

```text
.
├── src/
│   ├── app/          # Next.js App Router layout, styles, and HomePage
│   ├── components/   # RoseCanvas and LanguagePicker components
│   ├── data/         # Multilingual phrases (languages.ts)
│   └── lib/          # Motion tokens
├── rose.html         # Standalone HTML reference
└── package.json      # Scripts and dependencies
```

## Design Decisions & Known Limitations

- **No lint or test scripts**: `package.json` only defines `dev`, `build`, and `start`.
- **Static client experience**: No backend or environment variables required.

## Contributing

1. Fork the repository and create a feature branch.
2. Run `npm run build` before opening a pull request.
