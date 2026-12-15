"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { navigation } from "@/lib/navigation";

export default function Dashboard() {
  const router = useRouter();

  const [nomRestaurant, setNomRestaurant] = useState("");
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function chargerDashboard() {
      const {
        data: { user },
        error: erreurUtilisateur,
      } = await supabase.auth.getUser();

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

  if (chargement) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-[#9277B0] font-semibold">
          Chargement de votre espace...
        </p>
      </div>
    );
  }

  return (
    <>
      {/* ACCUEIL */}
      <div className="bg-gradient-to-r from-[#E9DDF8]/95 to-[#F8E5F0]/95 backdrop-blur-md rounded-3xl p-7 md:p-10 mb-9 shadow-sm border border-white/60">
        <p className="text-[#806494] text-xs md:text-sm font-bold tracking-widest mb-3">
          VOTRE ESPACE DE GESTION
        </p>

        <h2 className="text-3xl md:text-4xl font-bold text-[#453653] mb-3">
          Bonjour et bienvenue !
        </h2>

        <p className="text-[#705D7D] text-lg font-medium">{nomRestaurant}</p>

        <p className="text-[#806F8A] text-sm mt-4 max-w-xl leading-relaxed">
          Retrouvez tous les outils nécessaires pour gérer votre restaurant
          simplement et offrir une meilleure expérience à vos clients.
        </p>
      </div>

      {message && (
        <p className="mb-6 bg-red-50 text-red-600 rounded-xl p-4 text-sm">
          {message}
        </p>
      )}

      {/* FONCTIONNALITÉS */}
      <div className="mb-6">
        <h3 className="text-2xl font-bold text-[#453653]">
          Votre espace de travail
        </h3>
        <p className="text-gray-600 mt-1 text-sm">
          Que souhaitez-vous faire aujourd&apos;hui ?
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {navigation.map((item, index) => (
          <button
            key={item.lien}
            onClick={() => router.push(item.lien)}
            className="group text-left bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 p-6 shadow-sm hover:shadow-xl hover:-translate-y-1 transition duration-200"
          >
            <div
              className={`w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-6 ${
                index % 2 === 0 ? "bg-[#F0E7F8]" : "bg-[#F8E5F0]"
              }`}
            >
              {item.icone}
            </div>

            <h4 className="text-lg font-bold mb-2 text-[#453653]">
              {item.nom}
            </h4>

            <p className="text-sm text-gray-600 leading-relaxed">
              {item.description}
            </p>

            <p className="text-[#9277B0] font-semibold text-sm mt-6 group-hover:text-[#805D9E]">
              Accéder →
            </p>
          </button>
        ))}
      </div>

      {/* PIED DE PAGE */}
      <div className="mt-10 bg-white/85 backdrop-blur-lg border border-white/80 rounded-3xl p-6 shadow-sm">
        <p className="text-sm font-semibold text-[#806494]">QR RESTO</p>
        <p className="text-gray-600 text-sm mt-2">
          Votre restaurant, une expérience digitale plus simple.
        </p>
      </div>
    </>
  );
}