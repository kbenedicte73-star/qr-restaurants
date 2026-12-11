
"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";

export default function MotDePasseOublie() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);

  async function envoyerLien(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChargement(true);
    setMessage("");

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/nouveau-mot-de-passe`,
    });

    setChargement(false);

    if (error) {
      setMessage("Erreur : " + error.message);
    } else {
      setMessage("Un lien de réinitialisation vient de vous être envoyé par e-mail.");
    }
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-orange-600 text-center mb-3">
          QR Restaurants
        </h1>

        <h2 className="text-xl font-semibold text-gray-800 text-center mb-3">
          Mot de passe oublié ?
        </h2>

        <p className="text-gray-500 text-center mb-6">
          Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation.
        </p>

        <form onSubmit={envoyerLien} className="space-y-5">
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

          <button
            type="submit"
            disabled={chargement}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3 disabled:opacity-50"
          >
            {chargement ? "Envoi en cours..." : "Envoyer le lien"}
          </button>
        </form>

        {message && (
          <p className="mt-5 text-center text-sm text-gray-700">
            {message}
          </p>
        )}

        <p className="text-center mt-6">
          <a href="/connexion" className="text-orange-600 font-semibold">
            Retour à la connexion
          </a>
        </p>
      </div>
    </main>
  );
}
