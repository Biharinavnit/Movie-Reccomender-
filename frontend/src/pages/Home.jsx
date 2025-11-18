import { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
const userId = localStorage.getItem("userId");


function Home() {
  const [forYou, setForYou] = useState(null);
  const [recommendations, setRecommendations] = useState([]);
  const [trending, setTrending] = useState([]);
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMovie, setSelectedMovie] = useState(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const [f, r, t, p] = await Promise.all([
        axios.get("http://localhost:5000/api/for-you"),
        axios.get(`http://localhost:5000/api/recommendations${userId ? `?userId=${userId}` : ""}`),
        axios.get("http://localhost:5000/api/trending"),
        axios.get("http://localhost:5000/api/popular"),
      ]);

        setForYou(f.data.result);
        setRecommendations(r.data.results);
        setTrending(t.data.results);
        setPopular(p.data.results);
        setLoading(false);
      } catch (err) {
        console.error("Error loading data", err);
      }
    };

    loadData();
  }, []);

  const renderSkeletons = (count = 5) => (
    <div className="flex gap-6 overflow-x-auto px-6 scrollbar-hide">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="w-[140px] sm:w-[180px] h-[270px] bg-[#2a2a2a] rounded-xl animate-pulse"
        />
      ))}
    </div>
  );

  const renderScrollSection = (title, movies) => (
    <div className="pb-10">
      <h2 className="text-2xl font-semibold text-white mb-4 px-6">{title}</h2>
      {loading ? (
        renderSkeletons(6)
      ) : (
        <div className="flex gap-6 overflow-x-auto px-6 scrollbar-hide">
          {movies.map((movie) => (
            <Link
              key={movie.id}
              to={`/movie/${movie.id}`}
              className="min-w-[140px] sm:min-w-[180px] bg-[#1a1a1a] rounded-xl p-2 shadow-md shadow-purple-900 hover:scale-[1.05] transition-transform duration-300"
            >

              <div className="relative">
                <img
                  src={`https://image.tmdb.org/t/p/w300${movie.poster_path}`}
                  alt={movie.title}
                  className="rounded-lg w-full h-auto"
                />
                <div className="absolute top-2 right-2 bg-purple-600 text-white text-[0.7rem] font-bold px-2 py-1 rounded-full shadow-md">
                  {movie.vote_average?.toFixed(1)}
                </div>
              </div>
              <div className="mt-2 px-1">
                <h3 className="text-white font-medium text-sm truncate">{movie.title}</h3>
                <p className="text-xs text-gray-400">{movie.release_date?.split("-")[0]}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090b1f] text-white">
      {/* Hero Banner */}
      {forYou && !loading && (
        <div className="relative w-full h-[80vh]">
          <img
            src={`https://image.tmdb.org/t/p/original${forYou.backdrop_path || forYou.poster_path}`}
            alt={forYou.title}
            className="w-full h-full object-cover brightness-50"
          />
          <div className="absolute inset-0 flex flex-col justify-end px-8 py-12 bg-gradient-to-t from-black via-transparent to-transparent">
            <h2 className="text-5xl font-bold mb-4">{forYou.title}</h2>
            <p className="max-w-2xl text-gray-300 text-sm">{forYou.overview}</p>
          </div>
        </div>
      )}

      {/* Sections */}
      {renderScrollSection("Recommended", recommendations)}
      {renderScrollSection("Trending", trending)}
      {renderScrollSection("Popular", popular)}

      {/* Modal */}
      {selectedMovie && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center"
          onClick={() => setSelectedMovie(null)}
        >
          <div
            className="bg-[#1f1f1f] p-6 rounded-xl w-full max-w-xl mx-4 relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="absolute top-3 right-3 text-white text-xl"
              onClick={() => setSelectedMovie(null)}
            >
              ×
            </button>
            <img
              src={`https://image.tmdb.org/t/p/w500${selectedMovie.backdrop_path || selectedMovie.poster_path}`}
              alt={selectedMovie.title}
              className="w-full rounded-lg mb-4"
            />
            <h2 className="text-2xl font-bold mb-2">{selectedMovie.title}</h2>
            <p className="text-sm text-gray-300 mb-1">
              <span className="font-semibold">Rating:</span> {selectedMovie.vote_average}/10
            </p>
            <p className="text-sm text-gray-400">{selectedMovie.overview}</p>
          </div>
        </div>
      )}
    </div>
  );
}

export default Home;
