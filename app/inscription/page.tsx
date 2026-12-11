
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Inscription() {
  const [nom, setNom] = useState("");
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);

  async function inscrire(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChargement(true);
    setMessage("");

    const { error } = await supabase.auth.signUp({
      email,
      password: motDePasse,
      options: {
        data: {
          restaurant_name: nom,
        },
      },
    });

    setChargement(false);

    if (error) {
      setMessage("Erreur : " + error.message);
    } else {
      setMessage("Inscription réussie ! Vérifiez votre adresse e-mail.");
    }
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-orange-600 text-center mb-2">
          QR Restaurants
        </h1>

        <p className="text-gray-500 text-center mb-8">
          Créez votre espace restaurateur
        </p>

        <form onSubmit={inscrire} className="space-y-5">
          <div>
            <label className="block text-gray-700 font-semibold mb-2">
              Nom du restaurant
            </label>
            <input
              type="text"
              required
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3"
              placeholder="Exemple : Restaurant Chez Awa"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-2">
              Adresse e-mail
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3"
              placeholder="vous@exemple.com"
            />
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-2">
              Mot de passe
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3"
              placeholder="Au moins 6 caractères"
            />
          </div>

          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3 disabled:opacity-50"
          >
            {chargement ? "Inscription en cours..." : "Créer mon compte"}
          </button>
        </form>

        {message && (
          <p className="mt-5 text-center text-sm text-gray-700">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
