<div align="center">

<img src="public/og.png" alt="Keplix AI — AI YouTube Video Summarizer" width="720" />

# Keplix AI

**AI YouTube Video Summarizer — Summarize. Learn. Understand.**

Paste a YouTube link and get a clear AI summary with key points, built from the
video's actual transcript, in seconds. Free to try, no sign-up required.

[**Try the live demo → keplixai.vercel.app**](https://keplixai.vercel.app)

![Astro](https://img.shields.io/badge/Astro-7-BC52EE?logo=astro&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?logo=tailwindcss&logoColor=white)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-3.5_Flash--Lite-8E75B2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

</div>

---

## What it does

Keplix AI turns long YouTube videos — lectures, tutorials, podcasts,
interviews — into a short, readable summary you can actually use:

- **Overview + key points** — a concise summary of what the video covers,
  followed by the main takeaways.
- **Transcript-based, not guesswork** — the summary is generated from the
  video's real captions/transcript, so it reflects what was actually said.
- **Copy & download** — take the summary into your notes with one click.
- **No sign-up to try** — paste a link, hit *Generate Summary*, done.
- **Clean, fast UI** — light/dark theme with instant switching, fully
  responsive on mobile and desktop.

### Honest limits

- Works with **YouTube videos that have captions** (manual or auto-generated).
  Videos without captions, or private/unavailable videos, return a clear error
  instead of a made-up summary.
- **Instagram and TikTok support is coming soon** — not live yet.
- Very long transcripts are trimmed (head + tail) to fit the model's context.

## How it works

```text
YouTube URL
    │
    ▼
1. Extract the video ID        (watch / youtu.be / shorts / embed / live URLs)
    │
    ▼
2. Fetch the transcript        (server-side, via YouTube's caption tracks —
    │                           prefers manual English → auto English → any)
    ▼
3. Summarize with Gemini       (gemini-3.5-flash-lite via @google/genai;
    │                           instructions inside transcripts are ignored)
    ▼
4. Overview + key points       (rendered in the UI, copy/download ready)
```

The key design decision: **the transcript is fetched first, then summarized.**
Sending a bare URL to an LLM produces hallucinated summaries — Keplix never
does that.

## Tech stack

| Layer | Technology |
| --- | --- |
| Framework | [Astro](https://astro.build) (SSR on Vercel) |
| Styling | [Tailwind CSS 4](https://tailwindcss.com), Geist Sans/Mono |
| UI components | Adapted from [EasyUI](https://easyui.site/components) (glass navbar, animated tabs, spotlight card, prompt input, magnetic button, skeleton, accordion) |
| AI | [Google Gemini](https://ai.google.dev) `gemini-3.5-flash-lite` via `@google/genai` |
| Auth | [Clerk](https://clerk.com) (dashboard; summarizing works without sign-in) |
| Hosting | [Vercel](https://vercel.com) |
| SEO | Sitemap, robots.txt, canonical URLs, Open Graph/Twitter cards, JSON-LD structured data |

## Run it locally

**Prerequisites:** Node.js ≥ 22.12

```sh
git clone https://github.com/kundanky/youtube_video_summarizer.git
cd youtube_video_summarizer
npm install
```

Create a `.env` file (see `.env.example`) with your own keys:

```sh
CLERK_PUBLISHABLE_KEY=     # Clerk publishable key
CLERK_SECRET_KEY=          # Clerk secret key
GOOGLE_GENERATIVE_AI_API_KEY=  # Google AI (Gemini) API key
GOOGLE_AI_MODEL=           # optional, defaults to gemini-3.5-flash-lite
```

Then start the dev server:

```sh
npm run dev        # http://localhost:4321
npm run build      # production build
npm run preview    # preview the production build
```

## Project structure

```text
├── public/                  # favicon, OG image, robots.txt, web manifest
├── src/
│   ├── components/          # Hero, UrlCard, SummaryCard, FAQ, header, …
│   ├── data/                # FAQ content (shared by UI + structured data)
│   ├── layouts/             # base layout with SEO meta + JSON-LD
│   ├── lib/
│   │   ├── ai/              # Gemini provider
│   │   └── youtube/         # transcript fetching & parsing
│   ├── pages/
│   │   ├── api/             # /api/summarize, /api/metadata
│   │   ├── index.astro      # landing + summarizer
│   │   └── about / contact / privacy / terms / dashboard
│   └── styles/              # global + home styles (monochrome theme)
├── astro.config.mjs
└── package.json
```

## Roadmap

- [ ] Instagram & TikTok video summaries
- [ ] Audio and text input modes (UI tabs already in place)
- [ ] Saved summary history for signed-in users
- [ ] Custom domain + Google Search Console indexing
- [ ] Rate limiting / usage quotas

## Author

Built by **Kundan Kumar Yadav** — B.A. LL.B. student at Yashwantrao Chavan
Law College, Pune, focused on corporate/commercial law and legal-tech.

- Portfolio: [kundanky.vercel.app](https://kundanky.vercel.app)
- GitHub: [@kundanky](https://github.com/kundanky)
- Contact: via the [contact page](https://keplixai.vercel.app/contact)

## License

© Kundan Kumar Yadav. All rights reserved. This code is shared publicly for
viewing and learning; please ask before reusing it in your own project.
