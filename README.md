# Cinename — Your Personal Movie Rating & Recommendation Platform

A modern, full-stack web application to explore, search, rate, and get personalized movie recommendations. Built with Next.js 14, Supabase, TMDB API, and a custom **Content-Based Filtering** recommendation engine.

> **Primary Reference & Citation:**  
> This project's architecture, UI layout, Supabase integration, and client-side caching/throttling patterns are directly adapted and cited from the open-source repository **[sorai-app](https://github.com/erickdc7/sorai-app.git)** by [@erickdc7](https://github.com/erickdc7).

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Auth_%2B_DB-3FCF8E?logo=supabase&logoColor=white)
![Algorithm](https://img.shields.io/badge/Engine-Content--Based_Filtering-FF6F00?logo=python&logoColor=white)
![Reference](https://img.shields.io/badge/Based_on-erickdc7%2Fsorai--app-6e5494?logo=github)

![Cinename Preview](public/images/preview.png)

---

## 👥 Tim Pengembang (Kelompok 5)

**Program Studi S1 Pendidikan Teknologi Informasi**  
**Fakultas Teknik — Universitas Negeri Surabaya (UNESA)**

| No  | Nama Lengkap                  | NIM           |
| :-- | :---------------------------- | :------------ |
| 1   | **Devany Nadia Prasetyo**     | `23050974046` |
| 2   | **Mochamad Nazril Ilham**     | `23050974049` |
| 3   | **Amalia Zahrah Aabidah**     | `23050974053` |
| 4   | **Muhammad Ridho Ardiansyah** | `23050974059` |

---

## 📌 Core Innovations & Modifications from Reference

While inheriting the modular Next.js App Router architecture and Supabase authentication flow from [erickdc7/sorai-app](https://github.com/erickdc7/sorai-app.git), **Cinename** introduces two major domain-specific engines:

1. **Content-Based Filtering Recommendation Engine (`lib/recommender.ts`)** — Replaces static API recommendations with dynamic user-profile vector matching (TF-IDF & Cosine Similarity) driven by user movie ratings (1–10), genres, cast, directors, and plot keywords.
2. **Custom Movie Search Engine (`lib/search-engine.ts`)** — Implements multi-criteria query tokenization, relevance scoring, and weighted ranking across titles, cast/crew, and metadata.

---

## ✨ Features

### 🧠 Content-Based Recommendation Engine

- **Personalized Movie Matching** — Recommends films based on user rating history, favorite genres, cast, directors, and plot keywords.
- **TF-IDF & Cosine Similarity** — Computes metadata similarity scores between rated movies and candidate films to generate accurate _"Because You Rated..."_ suggestions.
- **Dynamic Weighting** — Gives higher relevance weight to movies rated 8–10 by the user, while penalizing attributes from low-rated films (1–4).

### 🔍 Advanced Movie Search Engine

- **Real-Time Multi-Criteria Search** — Search movies by title, actor, director, or keywords with instant debounced query execution.
- **Relevance Ranking & Filtering** — Sort results by relevance score, popularity, release year, or user rating, complete with pagination and result counts.
- **Query Normalization & Tokenization** — Handles partial matches, special character stripping, and multi-parameter filtering seamlessly.

### 🎬 Browse & Discover _(Adapted from `sorai-app`)_

- **Hero Carousel** — Rotating spotlight of trending and top-rated movies on the home page.
- **Browse Categories** — Popular, Now Playing, Upcoming, Top Rated, Box Office, and Indie Picks.
- **Release Year Archives** — Explore cinema history by decade and release year.
- **Genre Filtering** — Action, Romance, Sci-Fi, Thriller, Drama, Animation, Horror, and more.

### 📄 Movie Detail

- Full synopsis, official YouTube trailer, cast & crew credits, and production details.
- **Content-Based "Similar Movies"** carousel powered by metadata similarity.
- **Soundtrack & OST** — Quick lookup links for movie soundtracks.
- Add to watchlist, update watch status, and submit personal ratings (1–10) with optional text reviews.

### 📋 Personal Watchlist & Ratings _(Adapted from `sorai-app`)_

- **Grid View** and **List View** with status-based visual indicators.
- Filter and search within your personal movie collection.
- **Status Management**: Watching, Completed, On Hold, Dropped, Plan to Watch.
- Interactive score rating (1–10) that dynamically updates your recommendation profile.

### ⚙️ User Settings _(Adapted from `sorai-app`)_

- Profile management: avatar upload/remove, username, and email update.
- Password change & session management.
- Mature content filter toggle.
- **Data Export (JSON)** of your full movie ratings and watchlist.
- Account deactivation.

### ⚡ Performance & Reliability _(Adapted from `sorai-app`)_

- **Rate-Limited Fetch Queue** — Automatic request throttling prevents API rate-limit errors.
- **API Caching** — `sessionStorage` and server-side caching layer with 10-minute TTL.
- **Progressive Loading** — Skeleton states and incremental UI updates for recommendation carousels.
- **Deduplication** — Ensures unique movie cards across paginated feeds and recommendation lists.
- **Supabase Singleton** — Single client instance shared across the app via `AuthContext`.
- **Suspense Boundaries** — Proper wrapping for `useSearchParams()` to pass Next.js production build requirements.

### 🔒 Security _(Adapted from `sorai-app`)_

- **Row Level Security (RLS)** — Users can only read and modify their own watchlists and ratings.
- **Input Validation** — Client and server-side validation for search queries, ratings, auth forms, and file uploads.
- **XSS Protection** — Safe rendering for all user-generated reviews and profile inputs.
- **Session Validation** — Protected API routes verify user authentication.
- **Secure File Uploads** — Strict MIME type, file size, and extension checks for profile avatars.

---

## 🛠️ Tech Stack

| Technology                                       | Purpose                                                                 |
| :----------------------------------------------- | :---------------------------------------------------------------------- |
| [Next.js 14](https://nextjs.org/) (App Router)   | Full-stack React framework with hybrid rendering & API routes           |
| [TypeScript](https://www.typescriptlang.org/)    | Static type checking                                                    |
| [Tailwind CSS 3](https://tailwindcss.com/)       | Utility-first styling with CSS custom properties                        |
| [Supabase](https://supabase.com/)                | PostgreSQL database + Authentication + Storage                          |
| [TMDB API v3](https://developer.themoviedb.org/) | Comprehensive movie metadata, posters, trailers, and credits            |
| Content-Based Engine                             | Custom TF-IDF & Cosine Similarity scoring module (`lib/recommender.ts`) |
| [Lucide React](https://lucide.dev/)              | Icon library                                                            |
| [Sonner](https://sonner.emilkowal.dev/)          | Toast notifications                                                     |

---

## 📁 Project Structure

```text
src/
├── app/
│   ├── layout.tsx                   # Root layout (fonts, AuthProvider, Navbar, Footer, Toaster)
│   ├── page.tsx                     # Home — Hero carousel + Trending + Content-Based Picks
│   ├── globals.css                  # CSS custom properties + Tailwind config
│   ├── browse/page.tsx              # Browse by category, genre, or release year
│   ├── search/page.tsx              # Search engine page with filters & pagination
│   ├── movie/[id]/page.tsx          # Movie detail (synopsis, trailer, cast, similar movies)
│   ├── my-list/page.tsx             # Personal watchlist & ratings (private route)
│   ├── settings/page.tsx            # User settings & account management
│   └── api/
│       ├── recommendations/route.ts # Content-based recommendation endpoint
│       ├── search/route.ts          # Ranked search engine endpoint
│       └── update-email/route.ts    # Server-side email update endpoint
│
├── components/
│   ├── Navbar.tsx                   # Navigation bar with instant search & user menu
│   ├── Footer.tsx                   # Site footer with quick links & reference citation
│   ├── HeroCarousel.tsx             # Animated hero banner on home page
│   ├── MovieCard.tsx                # Reusable movie card (with React.memo)
│   ├── MovieCardSkeleton.tsx        # Skeleton loading placeholder
│   ├── MovieGridSkeleton.tsx        # Grid of skeleton cards
│   ├── MovieHorizontalCarousel.tsx  # Horizontal scrollable carousel
│   ├── Pagination.tsx               # Reusable pagination with ellipsis
│   ├── AuthModal.tsx                # Auth modal shell (delegates to forms)
│   ├── LoginForm.tsx                # Login form component
│   ├── RegisterForm.tsx             # Registration form component
│   ├── DeleteConfirmModal.tsx       # Deletion confirmation dialog
│   ├── movie-detail/                # Movie detail sub-components
│   │   ├── MovieHeroBanner.tsx      #   Hero section with poster, rating & actions
│   │   ├── MovieSynopsis.tsx        #   Synopsis & keywords section
│   │   ├── MovieTrailer.tsx         #   YouTube trailer embed
│   │   ├── MovieCast.tsx            #   Cast & crew grid
│   │   └── MovieInfoSidebar.tsx     #   Box office, runtime, genres & metadata
│   ├── my-list/                     # My-list sub-components
│   │   ├── GridCard.tsx             #   Card for grid view
│   │   └── ListCard.tsx             #   Card for list view with rating dropdowns
│   └── settings/                    # Settings sub-components
│       ├── ProfilePhotoSection.tsx  #   Avatar upload/remove
│       ├── AccountSection.tsx       #   Username & email management
│       ├── PasswordSection.tsx      #   Password change
│       ├── PreferencesSection.tsx   #   Content preferences toggle
│       └── DangerZoneSection.tsx    #   Export data & deactivation
│
├── hooks/
│   ├── useMovieDetail.ts            # Data fetching for movie detail page
│   ├── useRecommendations.ts        # Fetches personalized content-based recommendations
│   └── useMovieListActions.ts       # Add/update/rate/remove watchlist actions
│
├── constants/
│   ├── movie-status.ts              # Status labels, colors, and order
│   └── filters.ts                   # Genre, year, and sorting filters
│
├── context/
│   └── AuthContext.tsx              # Global auth provider (Supabase singleton)
│
├── lib/
│   ├── supabase.ts                  # Supabase client (lazy singleton)
│   ├── tmdb.ts                      # TMDB API wrapper with cache & rate limiting
│   ├── recommender.ts               # Content-based filtering engine (TF-IDF + Cosine Similarity)
│   ├── search-engine.ts             # Search query parser, tokenizer, and relevance scorer
│   ├── mappers.ts                   # Data transformation (mapToCardData, dedup)
│   ├── rate-limit.ts                # API rate limit middleware
│   ├── user-movie-list.ts           # CRUD operations for user ratings & watchlist
│   ├── user-profile.ts              # User profile management
│   └── validators.ts               # Input validation (search, auth, uploads)
│
├── types/
│   ├── movie.ts                     # App types (MovieStatus, UserMovieListItem, RecommendationScore)
│   └── tmdb.ts                      # TMDB API response types
│
└── middleware.ts                    # Next.js middleware (session refresh)
```
