# TravelingOut

TravelingOut is an editorial-style travel planning web app for exploring Chinese destinations, customizing city cards, generating AI travel guides, and creating shareable poster-style travel content.

The project is built with Vue 3, Vite, TypeScript, Pinia, Tailwind CSS, and html2canvas.

## Features

- **City Explorer**: Browse destination data across Chinese cities and provinces.
- **Interactive China Map**: Search, filter by province, zoom, reset, and select cities.
- **Editorial Home Experience**: Featured cities, food inspiration, and travel guide entry points.
- **Custom City Cards**: Edit city name, landmarks, local foods, and visual themes.
- **Card Export**: Download customized city cards as PNG images.
- **Favorites**: Save and manage favorite city cards locally.
- **AI Travel Guides**: Fill in departure, destination, dates, attractions, transportation, budget, and preferences to generate a structured itinerary.
- **AI Configuration Panel**: Configure text-generation and image-generation providers from the browser.
- **Poster Generator**: Use generated travel-guide content and poster templates to create shareable vertical travel posters.
- **Responsive Layout**: Works on desktop and mobile viewports.

## Tech Stack

- Vue 3
- Vue Router
- Pinia
- TypeScript
- Vite
- Tailwind CSS
- Day.js
- html2canvas
- UUID

## Requirements

Install these before running the project:

- Node.js 18 or newer
- npm 9 or newer
- Git

Check your versions:

```bash
node --version
npm --version
git --version
```

## Installation

Clone the repository:

```bash
git clone https://github.com/1L426/travelingout.git
```

Enter the project directory:

```bash
cd travelingout
```

Install dependencies:

```bash
npm install
```

Start the local development server:

```bash
npm run dev
```

Open the local URL printed by Vite, usually:

```bash
http://localhost:5173
```

## Available Scripts

Run the development server:

```bash
npm run dev
```

Create a production build:

```bash
npm run build
```

Run TypeScript checks and build:

```bash
npm run build:check
```

Preview the production build locally:

```bash
npm run preview
```

## AI Configuration

TravelingOut does not include API keys in the repository.

Users can configure AI providers from the in-app settings panel:

1. Open the app.
2. Click the settings icon in the top navigation.
3. Configure the text model API URL, API key, and model name.
4. Optionally configure the image generation API URL, API key, model name, image size, and quality.
5. Save the configuration.

The app stores user-provided configuration in browser localStorage. Do not commit real API keys or local config files to the repository.

## Backend Proxy

The frontend expects an AI/search proxy endpoint for default AI configuration and search features:

- Development AI proxy: `http://localhost:8787/api/ai`
- Development search proxy: `http://localhost:8787/api/search`
- Production AI proxy: `https://api.hyhljf.uno/api/ai`
- Production search proxy: `https://api.hyhljf.uno/api/search`

If the proxy is not available, the app falls back gracefully and allows users to configure their own AI provider in the browser.

## Project Structure

```text
travelingout/
├── public/                 # Static assets and city/province data
├── src/
│   ├── components/         # UI components
│   ├── composables/        # Reusable Vue composition utilities
│   ├── data/               # Local city and homepage data
│   ├── router/             # Vue Router setup
│   ├── services/           # AI, search, and poster clients
│   ├── stores/             # Pinia stores
│   ├── types/              # TypeScript types
│   ├── views/              # Page-level views
│   ├── App.vue
│   └── main.ts
├── index.html
├── package.json
├── package-lock.json
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

## Build Verification

Before opening a pull request or deploying, run:

```bash
npm run build:check
```

This command runs TypeScript checking and creates a production build.

## Deployment

Build the production files:

```bash
npm run build
```

The generated static files are written to:

```bash
dist/
```

Deploy the contents of `dist/` to any static hosting service such as GitHub Pages, Vercel, Netlify, or an Nginx static site.

## Privacy Notes

- API keys are not stored in source files.
- Browser configuration is stored locally in the user's browser.
- `node_modules/`, `dist/`, logs, local scripts, temporary files, and environment files are ignored by Git.

## Maintainer

Maintained by [1L426](https://github.com/1L426).

## License

No license has been specified yet.
