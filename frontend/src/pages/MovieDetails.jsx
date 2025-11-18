import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import axios from "axios";

function MovieDetails() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [watched, setWatched] = useState(false);
  const userId = localStorage.getItem("userId");

  useEffect(() => {
    const getDetails = async () => {
      try {
        const res = await axios.get(`http://localhost:5000/api/movie/${id}`);
        setMovie(res.data);
      } catch (err) {
        console.error("Error fetching movie details:", err);
      } finally {
        setLoading(false);
      }
    };
    getDetails();
  }, [id]);

  const markAsWatched = async () => {
    if (!userId) {
      alert("Please log in to mark as watched.");
      return;
    }

    try {
      await axios.post("http://localhost:5000/api/activity/view", {
        userId,
        movieId: movie.id,
      });
      setWatched(true);
    } catch (err) {
      console.error("Error marking movie as watched:", err);
    }
  };

  if (loading) return <div className="text-white p-4">Loading...</div>;
  if (!movie) return <div className="text-white p-4">Movie not found.</div>;

  // Poster fallback
  const poster = movie.poster_path
    ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
    : "https://via.placeholder.com/500x750?text=No+Image";

  return (
    <div className="bg-gray-900 text-white min-h-screen p-4">
      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
        <img src={poster} alt={movie.title} className="rounded-lg shadow-lg w-full" />

        <div>
          <h1 className="text-3xl font-bold mb-2">{movie.title}</h1>
          <p className="text-gray-400 mb-2 text-sm">
            {movie.release_date?.split("-")[0]} • ⭐ {movie.vote_average?.toFixed(1)}
          </p>
          <p className="mb-4 leading-relaxed">{movie.overview}</p>

          {/* Genres: note your backend returns genre_ids, so if you want genre names,
              you might need to fetch or map them separately, unless movie.genres is present */}
          {movie.genres && (
            <div className="mb-4">
              <span className="font-semibold">Genres:</span>{" "}
              {movie.genres.map((g) => g.name).join(", ")}
            </div>
          )}

          {/* Trailer Embed */}
          {movie.trailerKey && (
            <div className="mt-6">
              <h2 className="text-xl font-semibold mb-2">Watch Trailer</h2>
              <iframe
                width="100%"
                height="250"
                src={`https://www.youtube.com/embed/${movie.trailerKey}`}
                frameBorder="0"
                allowFullScreen
                title="Trailer"
                className="rounded-md shadow-md"
              ></iframe>
            </div>
          )}

          {/* Watch Button */}
          {userId && (
            <button
              onClick={markAsWatched}
              disabled={watched}
              className={`mt-6 px-4 py-2 rounded ${
                watched ? "bg-gray-500 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"
              }`}
            >
              {watched ? "🎉 Watched" : "✅ Mark as Watched"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default MovieDetails;
