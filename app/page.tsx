
"use client";

import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-[#FCF8FF] text-gray-900">
      <header className="flex items-center justify-between px-6 md:px-16 py-6">
        <div className="flex items-center gap-2">
          <div className="bg-[#A987C9] text-white font-black text-xl rounded-xl px-3 py-2">
            QR
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            Resto<span className="text-[#A987C9]">.</span>
          </span>
        </div>

        <button
          onClick={() => router.push("/connexion")}
          className="rounded-full border border-[#E9DDF8] px-5 py-2.5 font-semibold hover:bg-[#F8E5F0] transition"
        >
          Se connecter
        </button>
      </header>

      <section className="max-w-7xl mx-auto px-6 md:px-16 pt-14 md:pt-24 pb-20">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-[#E9DDF8] text-[#765494] rounded-full px-4 py-2 text-sm font-semibold mb-7">
            <span>✦</span>
            La gestion du restaurant devient simple
          </div>

          <h1 className="text-5xl md:text-7xl font-black leading-tight tracking-tight mb-7">
            Votre restaurant,
            <span className="block text-[#A987C9]">
              en version digitale.
            </span>
          </h1>

          <p className="text-lg md:text-xl text-gray-600 leading-relaxed max-w-2xl mb-10">
            Créez votre menu numérique, partagez-le avec un QR Code
            et recevez les commandes de vos clients directement.
            Tout simplement.
          </p>

          <button
            onClick={() => router.push("/connexion")}
            className="bg-[#A987C9] hover:bg-[#9270B5] text-white font-bold text-lg rounded-2xl px-8 py-4 shadow-lg shadow-purple-100 transition"
          >
            Découvrir QR Resto →
          </button>

          <p className="text-sm text-gray-500 mt-5">
            Une solution simple pour les restaurateurs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-20">
          <div className="bg-white rounded-3xl p-7 shadow-sm border border-[#E9DDF8]">
            <div className="text-3xl mb-4">📱</div>
            <h3 className="font-bold text-lg mb-2">Menu numérique</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              Présentez vos plats sur le téléphone de vos clients.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-7 shadow-sm border border-[#E9DDF8]">
            <div className="text-3xl mb-4">🔳</div>
            <h3 className="font-bold text-lg mb-2">QR Code par table</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              Permettez à vos clients de commander depuis leur table.
            </p>
          </div>

          <div className="bg-white rounded-3xl p-7 shadow-sm border border-[#E9DDF8]">
            <div className="text-3xl mb-4">🧾</div>
            <h3 className="font-bold text-lg mb-2">Suivi des commandes</h3>
            <p className="text-gray-500 text-sm leading-relaxed">
              Retrouvez facilement les commandes de votre restaurant.
            </p>
          </div>
        </div>
      </section>

      <footer className="border-t border-[#E9DDF8] text-center text-gray-500 text-sm py-7 px-4">
        © 2026 QR Resto — Tous droits réservés.
      </footer>
    </main>
  );
}
