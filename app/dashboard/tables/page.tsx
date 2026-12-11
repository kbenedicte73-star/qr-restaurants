
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { supabase } from "@/lib/supabase";

type TableRestaurant = {
  id: string;
  table_number: number;
  qr_code: string | null;
  is_active: boolean;
};

export default function TablesPage() {
  const router = useRouter();

  const [restaurantId, setRestaurantId] = useState("");
  const [tables, setTables] = useState<TableRestaurant[]>([]);
  const [nombreTables, setNombreTables] = useState("0");
  const [chargement, setChargement] = useState(true);
  const [generation, setGeneration] = useState(false);
  const [message, setMessage] = useState("");
  const [origine, setOrigine] = useState("");

  useEffect(() => {
    setOrigine(window.location.origin);

    async function chargerTables() {
      const { data: { user }, error: erreurUtilisateur } =
        await supabase.auth.getUser();

      if (erreurUtilisateur || !user) {
        router.replace("/connexion");
        return;
      }

      const { data: restaurant, error: erreurRestaurant } =
        await supabase
          .from("restaurants")
          .select("id")
          .eq("owner_id", user.id)
          .single();

      if (erreurRestaurant || !restaurant) {
        setMessage("Impossible de retrouver votre restaurant.");
        setChargement(false);
        return;
      }

      setRestaurantId(restaurant.id);

      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("id, table_number, qr_code, is_active")
        .eq("restaurant_id", restaurant.id)
        .order("table_number", { ascending: true });

      if (error) {
        setMessage("Erreur : " + error.message);
      } else {
        const liste = (data || []) as TableRestaurant[];
        setTables(liste);

        const actives = liste.filter((table) => table.is_active);
        setNombreTables(String(actives.length));
      }

      setChargement(false);
    }

    chargerTables();
  }, [router]);

  async function genererTables() {
    setMessage("");

    const nombre = Number(nombreTables);

    if (!Number.isInteger(nombre) || nombre < 1 || nombre > 200) {
      setMessage("Choisis un nombre entre 1 et 200 tables.");
      return;
    }

    setGeneration(true);

    try {
      const actives = tables.filter((table) => table.is_active);
      const nombreActuel = actives.length;

      // Réactiver les anciennes tables si nécessaire.
      if (nombre > nombreActuel) {
        const inactives = tables
          .filter((table) => !table.is_active)
          .sort((a, b) => a.table_number - b.table_number);

        const aReactiver = inactives.slice(
          0,
          nombre - nombreActuel
        );

        for (const table of aReactiver) {
          const { error } = await supabase
            .from("restaurant_tables")
            .update({ is_active: true })
            .eq("id", table.id);

          if (error) throw error;
        }

        const manque = nombre - nombreActuel - aReactiver.length;

        if (manque > 0) {
          const numerosExistants = new Set(
            tables.map((table) => table.table_number)
          );

          const nouvelles = [];
          let numero = 1;

          while (nouvelles.length < manque) {
            if (!numerosExistants.has(numero)) {
              nouvelles.push({
                restaurant_id: restaurantId,
                table_number: numero,
                is_active: true,
              });
            }
            numero++;
          }

          const { error } = await supabase
            .from("restaurant_tables")
            .insert(nouvelles);

          if (error) throw error;
        }
      }

      // Désactiver les tables en trop sans les supprimer.
      if (nombre < nombreActuel) {
        const aDesactiver = actives
          .sort((a, b) => b.table_number - a.table_number)
          .slice(0, nombreActuel - nombre);

        for (const table of aDesactiver) {
          const { error } = await supabase
            .from("restaurant_tables")
            .update({ is_active: false })
            .eq("id", table.id);

          if (error) throw error;
        }
      }

      const { data, error } = await supabase
        .from("restaurant_tables")
        .select("id, table_number, qr_code, is_active")
        .eq("restaurant_id", restaurantId)
        .order("table_number", { ascending: true });

      if (error) throw error;

      setTables((data || []) as TableRestaurant[]);
      setNombreTables(
        String((data || []).filter((table: TableRestaurant) => table.is_active).length)
      );
      setMessage("Vos tables ont été mises à jour avec succès !");
    } catch (erreur: any) {
      setMessage(
        "Une erreur est survenue : " +
        (erreur?.message || "Impossible de mettre à jour les tables.")
      );
    } finally {
      setGeneration(false);
    }
  }

  function lienQRCode(table: TableRestaurant) {
    return `${origine}/menu/${restaurantId}?table=${table.id}`;
  }

  function telechargerQRCode(id: string, numero: number) {
    const canvas = document.querySelector(
      `#qr-table-${id} canvas`
    ) as HTMLCanvasElement | null;

    if (!canvas) {
      setMessage("QR Code indisponible.");
      return;
    }

    const lien = document.createElement("a");
    lien.download = `qr-code-table-${numero}.png`;
    lien.href = canvas.toDataURL("image/png");
    lien.click();
  }

  if (chargement) {
    return <p className="p-10 text-center">Chargement...</p>;
  }

  const tablesActives = tables.filter((table) => table.is_active);

  return (
    <main className="min-h-screen bg-orange-50 p-6">
      <div className="max-w-4xl mx-auto bg-white rounded-xl shadow p-8">
        <h1 className="text-3xl font-bold text-orange-600">
          Gestion des tables
        </h1>

        <p className="text-gray-600 mt-3">
          Configurez le nombre de tables de votre restaurant.
        </p>

        <div className="mt-8 bg-orange-50 rounded-xl p-5">
          <p className="font-semibold text-gray-800">
            Nombre actuel de tables actives
          </p>

          <p className="text-3xl font-bold text-orange-600 mt-2">
            {tablesActives.length}
          </p>

          <label className="block font-semibold mt-5 mb-2">
            Nombre de tables souhaité
          </label>

          <input
            type="number"
            min="1"
            max="200"
            value={nombreTables}
            onChange={(e) => setNombreTables(e.target.value)}
            className="w-full border rounded-lg p-3"
          />

          <button
            onClick={genererTables}
            disabled={generation}
            className="mt-4 w-full bg-orange-600 text-white px-6 py-3 rounded-lg font-semibold disabled:opacity-50"
          >
            {generation ? "Mise à jour..." : "Générer mes tables"}
          </button>
        </div>

        {message && (
          <p className="mt-4 text-orange-700">{message}</p>
        )}

        <h2 className="text-xl font-bold mt-10 text-gray-800">
          Mes QR Codes individuels
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
          {tablesActives.map((table) => (
            <div
              key={table.id}
              className="border rounded-xl p-5 text-center"
            >
              <h3 className="text-xl font-bold text-gray-800">
                Table {table.table_number}
              </h3>

              <div
                id={`qr-table-${table.id}`}
                className="flex justify-center p-4"
              >
                <QRCodeCanvas
                  value={lienQRCode(table)}
                  size={180}
                  level="H"
                  includeMargin
                />
              </div>

              <button
                onClick={() =>
                  telechargerQRCode(table.id, table.table_number)
                }
                className="bg-orange-600 text-white px-4 py-2 rounded-lg"
              >
                Télécharger le QR Code
              </button>
            </div>
          ))}
        </div>

        {tablesActives.length === 0 && (
          <p className="text-gray-500 text-center mt-8">
            Aucune table active pour le moment.
          </p>
        )}

        <button
          onClick={() => router.push("/dashboard")}
          className="mt-8 text-orange-600 font-semibold"
        >
          ← Retour au tableau de bord
        </button>
      </div>
    </main>
  );
}
