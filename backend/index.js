const dotenv = require("dotenv");
dotenv.config(); // ⬅️ Move this to the top

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const getDailyMovie = require("./utils/getDailyMovie");
const db = require("./firebase");

const axios = require("axios");
const TMDB_API_KEY = process.env.TMDB_API_KEY;
const TMDB_BASE_URL = "https://api.themoviedb.org/3";

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;

// Cache folder and file for storing movie data
const CACHE_FILE = path.join(__dirname, "cache/movieCache.json");
const movieCache = new Map();

// Load movie cache from disk if available
if (fs.existsSync(CACHE_FILE)) {
  try {
    const raw = fs.readFileSync(CACHE_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    parsed.forEach(([key, value]) => movieCache.set(key, value));
    console.log("✅ Movie cache loaded from disk.");
  } catch (err) {
    console.warn("⚠️ Failed to load movie cache:", err.message);
  }
}

// Load mock data
const trending = JSON.parse(fs.readFileSync(path.join(__dirname, "mock/trending.json")));
const popular = JSON.parse(fs.readFileSync(path.join(__dirname, "mock/popular.json")));

// Combine trending and popular (for recommendations)
const combined = [...trending, ...popular];

// Routes

// Trending movies
app.get("/api/trending", async (req, res) => {
  try {
    const tmdbRes = await axios.get(`${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}`);
    return res.json({ results: tmdbRes.data.results });
  } catch (err) {
    console.warn("⚠️ TMDb trending fetch failed. Using fallback mock.");
    return res.json({ results: trending });
  }
});

app.get("/api/recommendations", async (req, res) => {
  const userId = req.query.userId;

  let all = [];
  try {
    const [trendingRes, popularRes] = await Promise.all([
      axios.get(`${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}`),
      axios.get(`${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}`)
    ]);
    const combined = [...trendingRes.data.results, ...popularRes.data.results];
    all = Array.from(new Map(combined.map(m => [m.id, m])).values()); // remove duplicates
  } catch (err) {
    console.warn("⚠️ TMDb fetch failed. Using fallback mock.");
    all = Array.from(new Map([...trending, ...popular].map(m => [m.id, m])).values());
  }

  // If not logged in, return top 10
  if (!userId) return res.json({ results: all.slice(0, 10) });

  try {
    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists) return res.json({ results: all.slice(0, 10) });

    const viewedIds = new Set(userDoc.data().views || []);
    const watched = all.filter(m => viewedIds.has(m.id));

    // Count genre frequency in watched
    const genreFreq = {};
    watched.forEach(movie => {
      (movie.genre_ids || []).forEach(id => {
        genreFreq[id] = (genreFreq[id] || 0) + 1;
      });
    });

    // Score remaining movies by genre match
    const scored = all.filter(m => !viewedIds.has(m.id)).map(movie => {
      const score = (movie.genre_ids || []).reduce((sum, id) => sum + (genreFreq[id] || 0), 0);
      return { ...movie, matchScore: score };
    });

    // Sort by genre score then rating
    scored.sort((a, b) => b.matchScore - a.matchScore || b.vote_average - a.vote_average);

    res.json({ results: scored.slice(0, 10) });

  } catch (err) {
    console.error("Recommendation error:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// View activity (save viewed movies)
app.post("/api/activity/view", async (req, res) => {
  const { userId, movieId } = req.body;

  if (!userId || !movieId) {
    return res.status(400).json({ error: "userId and movieId are required" });
  }

  try {
    const userRef = db.collection("users").doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      // First time: create new user
      await userRef.set({
        views: [movieId]
      });
    } else {
      // Update existing views
      const data = userDoc.data();
      const views = Array.from(new Set([...(data.views || []), movieId]));
      await userRef.update({ views });
    }

    res.status(200).json({ success: true });
  } catch (err) {
    console.error("Error logging view:", err);
    res.status(500).json({ error: "Internal error" });
  }
});

// Get movie details by ID
app.get("/api/movie/:id", async (req, res) => {
  const { id } = req.params;

  if (movieCache.has(id)) {
    return res.json(movieCache.get(id));
  }

  try {
    // Fetch movie details
    const movieRes = await axios.get(`${TMDB_BASE_URL}/movie/${id}?api_key=${TMDB_API_KEY}`);
    const movie = movieRes.data;

    // Fetch associated videos (trailers, teasers, etc.)
    const videosRes = await axios.get(`${TMDB_BASE_URL}/movie/${id}/videos?api_key=${TMDB_API_KEY}`);
    const videos = videosRes.data.results;

    // Find the first YouTube trailer
    const trailer = videos.find(
      (v) => v.site === "YouTube" && v.type === "Trailer"
    );

    // Add trailer key to the movie object
    const movieWithTrailer = {
      ...movie,
      trailerKey: trailer ? trailer.key : null
    };

    // Cache and return
    movieCache.set(id, movieWithTrailer);
    return res.json(movieWithTrailer);

  } catch (err) {
    console.warn(`TMDb fetch failed for movie ${id}, trying fallback mock.`);

    const fallbackMovie = combined.find((m) => m.id === parseInt(id));
    if (fallbackMovie) {
      movieCache.set(id, fallbackMovie);
      return res.json(fallbackMovie);
    }

    return res.status(404).json({ error: "Movie not found" });
  }
});

// Popular movies
app.get("/api/popular", async (req, res) => {
  try {
    const tmdbRes = await axios.get(`${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}`);
    return res.json({ results: tmdbRes.data.results });
  } catch (err) {
    console.warn("⚠️ TMDb popular fetch failed. Using fallback mock.");
    return res.json({ results: popular });
  }
});

// Recommendations (trending + popular without duplicates)
app.get("/api/recommendations", (req, res) => {
  const uniqueMovies = combined.filter((value, index, self) => 
    index === self.findIndex((t) => (
      t.id === value.id
    ))
  );
  res.json({ results: uniqueMovies });
});

// For You (1 movie per day based on date)
app.get("/api/for-you", async (req, res) => {
  const userId = req.query.userId;

  let all = [];
  try {
    const [trendingRes, popularRes] = await Promise.all([
      axios.get(`${TMDB_BASE_URL}/trending/movie/week?api_key=${TMDB_API_KEY}`),
      axios.get(`${TMDB_BASE_URL}/movie/popular?api_key=${TMDB_API_KEY}`)
    ]);
    const combined = [...trendingRes.data.results, ...popularRes.data.results];
    all = Array.from(new Map(combined.map(m => [m.id, m])).values());
  } catch {
    all = Array.from(new Map([...trending, ...popular].map(m => [m.id, m])).values());
  }

  if (!userId) {
    return res.json({ result: getDailyMovie(all) });
  }

  try {
    const userDoc = await db.collection("users").doc(userId).get();
    const views = userDoc.exists ? userDoc.data().views || [] : [];

    const watchedMovies = all.filter(m => views.includes(m.id));
    const genreFreq = {};

    watchedMovies.forEach(m => {
      (m.genre_ids || []).forEach(id => {
        genreFreq[id] = (genreFreq[id] || 0) + 1;
      });
    });

    const result = getDailyMovie(all, genreFreq);
    res.json({ result });
  } catch {
    const fallback = getDailyMovie(all);
    res.json({ result: fallback });
  }
});

// Save cache on shutdown
function saveMovieCacheToDisk() {
  try {
    const data = JSON.stringify([...movieCache.entries()], null, 2);
    fs.writeFileSync(CACHE_FILE, data);
    console.log("✅ Movie cache saved to disk.");
  } catch (err) {
    console.warn("⚠️ Failed to save movie cache:", err.message);
  }
}

process.on("SIGINT", () => {
  saveMovieCacheToDisk();
  process.exit();
});

// Start server
app.listen(PORT, () => {
  console.log(`✅ Backend running on http://localhost:${PORT}`);
});
