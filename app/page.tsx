
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const [restaurant, setRestaurant] = useState("Mon Restaurant");
  const router = useRouter();

  function decouvrirPlateforme() {
    router.push("/connexion");
  }

  return (
    <main className="min-h-screen bg-orange-50">
      <header className="bg-white shadow-sm px-6 py-5 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-orange-600">
          QR Restaurants
        </h1>
        <span className="text-sm text-gray-500">Espace restaurant</span>
      </header>

      <section className="max-w-4xl mx-auto px-6 py-20 text-center">
        <p className="text-orange-600 font-semibold mb-4">
          BIENVENUE SUR QR RESTAURANTS
        </p>

        <h2 className="text-4xl md:text-5xl font-bold text-gray-900 mb-6">
          Votre restaurant, <br />
          directement sur le téléphone de vos clients.
        </h2>

        <p className="text-gray-600 text-lg mb-10">
          Créez votre menu numérique, partagez-le avec un QR code
          et recevez les commandes de vos clients simplement.
        </p>

        <div className="bg-white rounded-2xl shadow-lg p-8 max-w-md mx-auto">
          <label className="block text-left font-semibold text-gray-700 mb-2">
            Nom de votre restaurant
          </label>

          <input
            value={restaurant}
            onChange={(e) => setRestaurant(e.target.value)}
            className="w-full border border-gray-300 rounded-lg p-3 mb-5 outline-none focus:border-orange-500"
            placeholder="Entrez le nom du restaurant"
          />

          <button
            onClick={decouvrirPlateforme}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3"
          >
            Découvrir la plateforme
          </button>
        </div>
      </section>

      <footer className="text-center text-gray-500 text-sm py-8">
        © 2026 QR Restaurants - Tous droits réservés
      </footer>
    </main>
  );
}
