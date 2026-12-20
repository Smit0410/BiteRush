import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Home, Utensils } from 'lucide-react';

const NotFoundPage = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#FBF5E9] flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full space-y-6">
        {/* 404 Illustration text */}
        <div className="relative">
          <span className="text-8xl sm:text-9xl font-black text-[#B4691F] tracking-tight block select-none drop-shadow-md">
            404
          </span>
          <div className="absolute inset-0 flex items-center justify-center opacity-10 pointer-events-none">
            <Utensils className="w-36 h-36 text-[#4B1416]" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#4B1416]">
            Oops! Page not found
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 leading-relaxed max-w-sm mx-auto">
            The plate you're looking for seems to have vanished or never existed on our menu. Let's get you back to fresh food!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-4">
          <button
            onClick={() => navigate(-1)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl border border-gray-300 font-bold text-xs text-gray-700 hover:bg-slate-50 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Go Back
          </button>

          <Link
            to="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#4B1416] hover:bg-[#6B1D1D] text-white font-bold text-xs shadow-lg transition"
          >
            <Home className="w-4 h-4 text-[#B4691F]" /> Go Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;
