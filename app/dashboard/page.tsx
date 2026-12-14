
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Dashboard() {
  const router = useRouter();
  const [nomRestaurant, setNomRestaurant] = useState("");
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function chargerDashboard() {
      const { data: { user }, error: erreurUtilisateur } =
        await supabase.auth.getUser();

      if (erreurUtilisateur || !user) {
        router.replace("/connexion");
        return;
      }

      const { data, error } = await supabase
        .from("restaurants")
        .select("name")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (error) {
        setMessage("Erreur : " + error.message);
      } else if (data) {
        setNomRestaurant(data.name);
      } else {
        setMessage("Aucun restaurant associé à ce compte.");
      }

      setChargement(false);
    }

    chargerDashboard();
  }, [router]);

  async function deconnecter() {
    await supabase.auth.signOut();
    router.replace("/connexion");
  }

  if (chargement) {
    return <p className="p-10 text-center">Chargement...</p>;
  }

  return (
    <main className="min-h-screen bg-orange-50 p-6">
      <header className="bg-white rounded-xl shadow-sm p-5 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-orange-600">
          QR Restaurants
        </h1>

        <button
          onClick={deconnecter}
          className="bg-red-500 text-white px-4 py-2 rounded-lg"
        >
          Déconnexion
        </button>
      </header>

      <section className="max-w-5xl mx-auto mt-10">
        <h2 className="text-3xl font-bold text-gray-800">
          Bienvenue dans votre espace !
        </h2>

        <p className="text-gray-600 mt-2">{nomRestaurant}</p>

        {message && (
          <p className="mt-4 text-red-600">{message}</p>
        )}

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">

          <button
            onClick={() => router.push("/dashboard/menu")}
            className="text-left bg-white rounded-xl shadow p-6 hover:shadow-lg hover:border-orange-500 border-2 border-transparent transition cursor-pointer"
          >
            <h3 className="font-bold text-gray-800">Mon menu</h3>
            <p className="text-gray-500 mt-2">
              Gérez vos plats et vos boissons.
            </p>
            <p className="text-orange-600 font-semibold mt-4">
              Ouvrir le menu →
            </p>
          </button>

          <button
            onClick={() => router.push("/dashboard/commandes")}
            className="text-left bg-white rounded-xl shadow p-6 hover:shadow-lg hover:border-orange-500 border-2 border-transparent transition cursor-pointer"
          >
            <h3 className="font-bold text-gray-800">Mes commandes</h3>
            <p className="text-gray-500 mt-2">
              Consultez les commandes de vos clients.
            </p>
            <p className="text-orange-600 font-semibold mt-4">
              Ouvrir les commandes →
            </p>
          </button>

          <button
            onClick={() => router.push("/dashboard/tables")}
            className="text-left bg-white rounded-xl shadow p-6 hover:shadow-lg hover:border-orange-500 border-2 border-transparent transition cursor-pointer"
          >
            <h3 className="font-bold text-gray-800">Mes tables</h3>
            <p className="text-gray-500 mt-2">
              Définissez le nombre de tables et gérez-les.
            </p>
            <p className="text-orange-600 font-semibold mt-4">
              Gérer mes tables →
            </p>
          </button>

          <button
            onClick={() => router.push("/dashboard/qr-code")}
            className="text-left bg-white rounded-xl shadow p-6 hover:shadow-lg hover:border-orange-500 border-2 border-transparent transition cursor-pointer"
          >
            <h3 className="font-bold text-gray-800">Mon QR Code</h3>
            <p className="text-gray-500 mt-2">
              Préparez le QR code de votre restaurant.
            </p>
            <p className="text-orange-600 font-semibold mt-4">
              Voir mon QR Code →
            </p>
          </button>

        </div>
      </section>
    </main>
  );
}
