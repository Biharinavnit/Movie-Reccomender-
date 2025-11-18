import { Link, useNavigate, useLocation } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { FiUser } from "react-icons/fi";
import axios from "axios";

function Navbar() {
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [userId, setUserId] = useState(localStorage.getItem("userId"));
  const [showMenu, setShowMenu] = useState(false);
  const dropdownRef = useRef();

  // Keep userId in sync with localStorage
  useEffect(() => {
    const stored = localStorage.getItem("userId");
    if (stored && stored !== userId) {
      setUserId(stored);
    }
  }, [userId]);

  // Close profile menu on outside click
  useEffect(() => {
    const closeMenu = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowMenu(false);
      }
    };
    document.addEventListener("mousedown", closeMenu);
    return () => document.removeEventListener("mousedown", closeMenu);
  }, []);

  // Fetch search suggestions
  useEffect(() => {
  const fetchSuggestions = async () => {
    if (query.trim().length < 2) {
      setSuggestions([]);
      return;
    }

    try {
      const res1 = await axios.get("http://localhost:5000/api/trending");
      const res2 = await axios.get("http://localhost:5000/api/popular");

      // Merge and remove duplicates
      const combined = [...res1.data.results, ...res2.data.results];
      const allMovies = Array.from(new Map(combined.map(m => [m.id, m])).values());

      const input = query.toLowerCase();
      const filtered = allMovies
        .filter((movie) => movie.title.toLowerCase().includes(input))
        .sort((a, b) => {
          const aMatch = a.title.toLowerCase().startsWith(input);
          const bMatch = b.title.toLowerCase().startsWith(input);
          return bMatch - aMatch; // startsWith gets higher priority
        });

      setSuggestions(filtered.slice(0, 5));
    } catch (err) {
      console.error("Search suggestion error:", err);
    }
  };

  const delay = setTimeout(fetchSuggestions, 300);
  return () => clearTimeout(delay);
}, [query]);


  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query)}`);
      setQuery("");
      setSuggestions([]);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("userId");
    localStorage.removeItem("userName");
    setUserId(null);
    navigate("/");
  };

  const handleProfileClick = () => {
    if (userId) {
      navigate("/profile");
    } else {
      navigate("/login");
    }
    setShowMenu(false);
  };

  return (
    <nav className="bg-black text-white px-4 py-3 shadow-md sticky top-0 z-50">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        {/* Left: Logo & Home */}
        <div className="flex items-center gap-6">
          <Link to="/" className="text-2xl font-extrabold hover:text-red-500">
            MOVIE RECOMMENDER
          </Link>
          <Link to="/" className="hover:text-red-400 text-sm sm:text-base">Home</Link>
        </div>

        {/* Center: Search */}
        <div className="relative w-full max-w-md">
          <form onSubmit={handleSearch}>
            <input
              type="text"
              placeholder="Search movies..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-gray-800 text-white px-4 py-2 rounded-md outline-none focus:ring-2 focus:ring-red-500 placeholder-gray-400"
            />
          </form>
          {suggestions.length > 0 && (
            <div className="absolute top-full mt-1 bg-gray-800 rounded shadow-lg w-full z-50 max-h-64 overflow-y-auto">
              {suggestions.map((movie) => (
                <div
                  key={movie.id}
                  className="px-4 py-2 hover:bg-gray-700 cursor-pointer text-sm"
                  onClick={() => {
                    navigate(`/movie/${movie.id}`);
                    setQuery("");
                    setSuggestions([]);
                  }}
                >
                  {movie.title}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Right: Profile Icon and Menu */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 rounded-full bg-gray-800 hover:bg-gray-700"
          >
            <FiUser size={20} />
          </button>

          {showMenu && (
            <div className="absolute right-0 mt-2 bg-gray-800 border border-gray-700 rounded-md shadow-lg z-50 w-40">
              {userId ? (
                <>
                  <div className="px-4 py-2 text-sm text-gray-300">
                    Hello, {localStorage.getItem("userName") || "User"}
                  </div>
                  <button onClick={handleProfileClick} className="w-full text-left px-4 py-2 hover:bg-gray-700">
                    Profile
                  </button>
                  <button onClick={handleLogout} className="w-full text-left px-4 py-2 hover:bg-gray-700">
                    Logout
                  </button>
                </>
              ) : (
                <button onClick={handleProfileClick} className="w-full text-left px-4 py-2 hover:bg-gray-700">
                  Login
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
