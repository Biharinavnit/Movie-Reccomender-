import { Navigate } from "react-router-dom";

function Profile() {
  const userId = localStorage.getItem("userId");
  const userName = localStorage.getItem("userName");

  if (!userId) return <Navigate to="/login" replace />;

  return (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-gray-800 rounded-lg p-6 shadow-lg text-center">
        <h2 className="text-2xl font-bold mb-4">Welcome, {userName || "User"}!</h2>
        <p className="text-sm text-gray-400">You are now logged in.</p>
      </div>
    </div>
  );
}

export default Profile;
