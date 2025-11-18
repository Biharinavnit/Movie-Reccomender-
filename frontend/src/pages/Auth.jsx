import { auth } from "../firebase/firebaseConfig";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { useNavigate } from "react-router-dom";
import { useState } from "react";

function Auth() {
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    setError("");
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Now logging inside the function after user is available
      console.log("Logged in as", user.uid);
      
      localStorage.setItem("userId", user.uid); // Store user ID
      localStorage.setItem("userName", user.displayName);
      navigate("/"); // Redirect to homepage
      window.location.reload();

    } catch (err) {
      console.error("Google login failed:", err);
      setError(err.message);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gray-800 rounded-lg p-6 shadow-lg text-center">
        <h2 className="text-2xl font-bold mb-4">Login to Continue</h2>

        <button
          onClick={handleGoogleLogin}
          className="flex items-center gap-3 bg-white text-black px-4 py-2 rounded shadow hover:bg-gray-200 transition mx-auto"
        >
          <img src="https://img.icons8.com/color/24/google-logo.png" alt="Google" />
          Continue with Google
        </button>

        {error && <p className="text-red-400 mt-4 text-sm">{error}</p>}
      </div>
    </div>
  );
}

export default Auth;
