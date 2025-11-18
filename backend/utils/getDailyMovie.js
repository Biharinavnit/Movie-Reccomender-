const getDailyMovie = (movies, userGenres = null) => {
  if (!userGenres || Object.keys(userGenres).length === 0) {
    // Fallback: deterministic 1 movie per day
    const today = new Date();
    const index = today.getDate() % movies.length;
    return movies[index];
  }

  // Score each movie based on user genre frequency
  const scored = movies.map(movie => {
    const score = (movie.genre_ids || []).reduce(
      (sum, id) => sum + (userGenres[id] || 0),
      0
    );
    return { ...movie, matchScore: score };
  });

  // Pick the top one (highest matchScore, then vote_average)
  scored.sort(
    (a, b) => b.matchScore - a.matchScore || b.vote_average - a.vote_average
  );

  return scored[0];
};

module.exports = getDailyMovie;
