"use client";

import { useLanguage } from "@/context/LanguageContext";

export default function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="flex gap-2">
      <button
        onClick={() => setLanguage("en")}
        className={`px-3 py-1 rounded-lg text-sm font-medium transition ${
          language === "en"
            ? "bg-green-700 text-white"
            : "bg-gray-200 text-gray-700 hover:bg-gray-300"
        }`}
      >
        🇬🇧 EN
      </button>
      <button
        onClick={() => setLanguage("ar")}
        className={`px-3 py-1 rounded-lg text-sm font-medium transition ${
          language === "ar"
            ? "bg-green-700 text-white"
            : "bg-gray-200 text-gray-700 hover:bg-gray-300"
        }`}
      >
        🇸🇦 AR
      </button>
    </div>
  );
}