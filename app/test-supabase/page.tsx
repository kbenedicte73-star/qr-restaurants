
"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export default function TestSupabase() {
  const [message, setMessage] = useState("Vérification en cours...");

  useEffect(() => {
    async function testerConnexion() {
      const { error } = await supabase
        .from("restaurants")
        .select("id")
        .limit(1);

      if (error) {
        setMessage("Erreur de connexion : " + error.message);
      } else {
        setMessage("Connexion à Supabase réussie !");
      }
    }

    testerConnexion();
  }, []);

  return (
    <main className="min-h-screen flex items-center justify-center bg-orange-50 p-6">
      <div className="bg-white rounded-xl shadow-lg p-8 text-center">
        <h1 className="text-2xl font-bold text-orange-600 mb-4">
          Test QR Restaurants
        </h1>
        <p>{message}</p>
      </div>
    </main>
  );
}
