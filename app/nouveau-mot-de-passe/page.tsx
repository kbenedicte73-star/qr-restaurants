

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function NouveauMotDePasse() {
  const router = useRouter();

  const [motDePasse, setMotDePasse] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(false);
  const [sessionDisponible, setSessionDisponible] = useState(false);
  const [verificationTerminee, setVerificationTerminee] = useState(false);

  useEffect(() => {
    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((_event, session) => {
        setSessionDisponible(!!session);
        setVerificationTerminee(true);
      });

    async function verifierSession() {
      const { data, error } = await supabase.auth.getSession();

      if (error) {
        setMessage("Impossible de vérifier la session. Réessayez avec un nouveau lien.");
      }

      setSessionDisponible(!!data.session);
      setVerificationTerminee(true);
    }

    verifierSession();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  async function changerMotDePasse(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!sessionDisponible) {
      setMessage("Votre lien de récupération est invalide ou expiré. Demandez un nouveau lien.");
      return;
    }

    if (motDePasse.length < 6) {
      setMessage("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }

    if (motDePasse !== confirmation) {
      setMessage("Les deux mots de passe ne correspondent pas.");
      return;
    }

    setChargement(true);

    const { error } = await supabase.auth.updateUser({
      password: motDePasse,
    });

    setChargement(false);

    if (error) {
      setMessage("Erreur : " + error.message);
    } else {
      setMessage("Mot de passe modifié avec succès ! Vous pouvez vous connecter.");
      setMotDePasse("");
      setConfirmation("");
      setSessionDisponible(false);
    }
  }

  return (
    <main className="min-h-screen bg-orange-50 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-lg p-8">
        <h1 className="text-3xl font-bold text-orange-600 text-center mb-3">
          QR Restaurants
        </h1>

        <h2 className="text-xl font-semibold text-gray-800 text-center mb-6">
          Nouveau mot de passe
        </h2>

        {!verificationTerminee ? (
          <p className="text-center text-gray-600">
            Vérification du lien en cours...
          </p>
        ) : !sessionDisponible ? (
          <div className="text-center">
            <p className="text-red-600 mb-5">
              {message || "Aucune session de récupération valide. Votre lien est peut-être expiré."}
            </p>
            <button
              onClick={() => router.push("/mot-de-passe-oublie")}
              className="w-full bg-orange-600 text-white rounded-lg py-3 font-semibold"
            >
              Demander un nouveau lien
            </button>
          </div>
        ) : (
          <form onSubmit={changerMotDePasse} className="space-y-5">
            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Nouveau mot de passe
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

            <div>
              <label className="block text-gray-700 font-semibold mb-2">
                Confirmer le mot de passe
              </label>
              <input
                type="password"
                required
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                className="w-full border border-gray-300 rounded-lg p-3"
                placeholder="Répétez le mot de passe"
              />
            </div>

            <button
              type="submit"
              disabled={chargement}
              className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3 disabled:opacity-50"
            >
              {chargement ? "Modification en cours..." : "Modifier mon mot de passe"}
            </button>
          </form>
        )}

        {message && sessionDisponible && (
          <p className="mt-5 text-center text-sm text-gray-700">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
