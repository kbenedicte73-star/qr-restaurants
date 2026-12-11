
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function Connexion() {
  const [email, setEmail] = useState("");
  const [motDePasse, setMotDePasse] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);

  async function connecter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChargement(true);
    setMessage("");

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: motDePasse,
    });

    setChargement(false);

    if (error) {
      setMessage("Erreur : " + error.message);
      return;
    }

    window.location.href = "/dashboard";
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-orange-600 text-center mb-2">
          QR Restaurants
        </h1>

        <p className="text-gray-500 text-center mb-8">
          Connectez-vous à votre espace restaurateur
        </p>

        <form onSubmit={connecter} className="space-y-5">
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
              value={motDePasse}
              onChange={(e) => setMotDePasse(e.target.value)}
              className="w-full border border-gray-300 rounded-lg p-3"
              placeholder="Votre mot de passe"
            />
          </div>

          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3 disabled:opacity-50"
          >
            {chargement ? "Connexion en cours..." : "Se connecter"}
          </button>
   
        </form>

        {message && (
          <p className="mt-5 text-center text-sm text-red-600">
            {message}
          </p>
        )}

        <p className="text-right text-sm mt-4">
          <a
            href="/mot-de-passe-oublie"
            className="text-orange-600 font-semibold"
          >
            Mot de passe oublié ?
          </a>
        </p>

        <p className="text-center text-gray-500 text-sm mt-6">
          Vous n'avez pas de compte ?{" "}
          <a href="/inscription" className="text-orange-600 font-semibold">
            Inscrivez-vous
          </a>
        </p>
      </div>
    </main>
  );
}