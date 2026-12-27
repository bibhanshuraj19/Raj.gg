<div align="center">

# Raj.gg

**Bibhanshu Raj's portfolio — projects, interactive demos and an assistant that answers questions about my work.**

[![Live site](https://img.shields.io/badge/live-raj--gg.vercel.app-000000?logo=vercel&logoColor=white)](https://raj-gg.vercel.app)
![Next.js](https://img.shields.io/badge/Next.js-React-000000?logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![WebGL 2](https://img.shields.io/badge/WebGL_2-custom_renderer-990000?logo=webgl&logoColor=white)

[Live site](https://raj-gg.vercel.app) · [GitHub profile](https://github.com/bibhanshuraj19)

</div>

<!--
Add a current screenshot or short demo GIF here.
A portfolio README should show the site, not only describe it.
-->

## About

Raj.gg is my personal portfolio. It presents my work on real-time voice agents, LLM systems and research implementations through project pages and interactive demos, rather than treating the portfolio as a static résumé.

The site is built with Next.js, React and TypeScript, styled with Tailwind CSS, and deployed on Vercel.

## Highlights

- **Interactive project demos** — selected work can be explored in the browser instead of only described.
- **Portfolio assistant** — visitors can ask questions about my projects and experience.
- **Custom WebGL 2 renderer** — the 3D scenes are drawn by a small renderer written for this site in `src/lib/gl`, using maths and shape utilities from Three.js rather than a full scene-graph setup.
- **Responsive layout** — designed for desktop, tablet and mobile screens.
- **Accessible UI primitives** — interactive components use Headless UI where appropriate, with Lucide icons.
- **SEO metadata** — page metadata is managed with `next-seo`.
- **Server rendering and static generation** — Next.js rendering is used where it fits each page.

## Tech stack

| Area | Technology |
|---|---|
| Framework | Next.js with React |
| Language | TypeScript |
| Styling | Tailwind CSS and PostCSS |
| 3D | Custom WebGL 2 renderer in `src/lib/gl`; Three.js maths/shape utilities |
| UI components | Headless UI and custom React components |
| Icons | Lucide React |
| SEO | `next-seo` |
| Deployment | Vercel |
| Linting | ESLint |

## Getting started

### Prerequisites

- Node.js — use the version recorded in [`.node-version`](.node-version)
- npm

If you use `nvm`, select the recorded Node version with:

```bash
nvm use
```

### Install and run

```bash
git clone https://github.com/bibhanshuraj19/Raj.gg.git
cd Raj.gg
npm install
npm run dev
```

Open [http://localhost:3070](http://localhost:3070).

### Production build

```bash
npm run build
npm run start
```

The production server also runs on port `3070`.

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server on port 3070 |
| `npm run build` | Create a production build |
| `npm run start` | Start the production server on port 3070 |
| `npm run lint` | Run ESLint |

## Project structure

```text
Raj.gg/
├── public/                 # Static assets
├── src/
│   ├── components/
│   │   ├── sections/       # Hero, About, Projects and other page sections
│   │   └── ...             # Buttons, cards, modals and shared components
│   ├── lib/
│   │   ├── gl/             # Custom WebGL 2 renderer
│   │   └── ...             # Utilities and configuration
│   ├── pages/              # Next.js pages, including the home page
│   └── styles/             # Global styles
├── typings/                # TypeScript declarations
├── .node-version           # Recorded Node.js version
├── next.config.mjs         # Next.js configuration
├── tailwind.config.ts      # Tailwind configuration
└── tsconfig.json           # TypeScript configuration
```

## Engineering notes

The most unusual part of the codebase is `src/lib/gl`. Instead of building every visual effect as a conventional Three.js scene, the site uses a small purpose-built WebGL 2 renderer for its 3D scenes and CSS for the remaining animation. That keeps the rendering code close to the effects the portfolio actually needs and makes the graphics pipeline easier to inspect.

The rest of the site intentionally uses conventional tools — Next.js, TypeScript, Tailwind CSS and Headless UI — so the custom work is concentrated where it creates a visible difference.

## Deployment

The live site is deployed on Vercel:

**https://raj-gg.vercel.app**

## License

No license file is currently included in this repository. The code is public to read, but reuse rights are not granted by default.
