
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { supabase } from "@/lib/supabase";

type TableRestaurant = {
  id: string;
  table_number: string;
  qr_code: string | null;
  is_active: boolean;
};

export default function TablesPage() {
  const router = useRouter();

  const [restaurantId, setRestaurantId] = useState("");
  const [tables, setTables] = useState<TableRestaurant[]>([]);
  const [nouveauNumero, setNouveauNumero] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [message, setMessage] = useState("");
  const [origine, setOrigine] = useState("");

  function trierTables(liste: TableRestaurant[]) {
    return [...liste].sort(
      (a, b) => Number(a.table_number) - Number(b.table_number)
    );
  }

  useEffect(() => {
    setOrigine(window.location.origin);

    async function chargerTables() {
      const {
        data: { user },
        error: erreurUtilisateur,
      } = await supabase.auth.getUser();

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
        .eq("restaurant_id", restaurant.id);

      if (error) {
        setMessage("Erreur : " + error.message);
      } else {
        setTables(trierTables((data || []) as TableRestaurant[]));
      }

      setChargement(false);
    }

    chargerTables();
  }, [router]);

  async function actualiserTables() {
    const { data, error } = await supabase
      .from("restaurant_tables")
      .select("id, table_number, qr_code, is_active")
      .eq("restaurant_id", restaurantId);

    if (error) throw error;

    setTables(trierTables((data || []) as TableRestaurant[]));
  }

  async function ajouterTable() {
    setMessage("");

    const numero = nouveauNumero.trim();

    if (!numero) {
      setMessage("Entre le numéro de la nouvelle table.");
      return;
    }

    if (!/^\d+$/.test(numero) || Number(numero) < 1) {
      setMessage("Entre un numéro de table valide.");
      return;
    }

    const numeroNormalise = String(Number(numero));

    const existe = tables.some(
      (table) =>
        table.is_active &&
        String(Number(table.table_number)) === numeroNormalise
    );

    if (existe) {
      setMessage("Ce numéro est déjà utilisé par une table active.");
      return;
    }

    setEnregistrement(true);

    try {
      const ancienneTable = tables.find(
        (table) =>
          !table.is_active &&
          String(Number(table.table_number)) === numeroNormalise
      );

      if (ancienneTable) {
        const { error } = await supabase
          .from("restaurant_tables")
          .update({ is_active: true })
          .eq("id", ancienneTable.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("restaurant_tables")
          .insert({
            restaurant_id: restaurantId,
            table_number: numeroNormalise,
            is_active: true,
          });

        if (error) throw error;
      }

      await actualiserTables();
      setNouveauNumero("");
      setMessage("La table a été ajoutée avec succès !");
    } catch (erreur: any) {
      setMessage(
        "Erreur : " + (erreur?.message || "Impossible d'ajouter la table.")
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function changerStatut(table: TableRestaurant) {
    setMessage("");
    setEnregistrement(true);

    try {
      const nouveauStatut = !table.is_active;

      if (nouveauStatut) {
        const doublon = tables.some(
          (autre) =>
            autre.id !== table.id &&
            autre.is_active &&
            String(Number(autre.table_number)) ===
              String(Number(table.table_number))
        );

        if (doublon) {
          setMessage("Une autre table utilise déjà ce numéro.");
          return;
        }
      }

      const { error } = await supabase
        .from("restaurant_tables")
        .update({ is_active: nouveauStatut })
        .eq("id", table.id);

      if (error) throw error;

      await actualiserTables();

      setMessage(
        nouveauStatut
          ? "La table a été réactivée."
          : "La table a été désactivée."
      );
    } catch (erreur: any) {
      setMessage(
        "Erreur : " + (erreur?.message || "Modification impossible.")
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function modifierNumero(table: TableRestaurant) {
    const nouveau = window.prompt(
      "Nouveau numéro de table :",
      table.table_number
    );

    if (nouveau === null) return;

    const numero = nouveau.trim();

    if (!/^\d+$/.test(numero) || Number(numero) < 1) {
      setMessage("Numéro invalide.");
      return;
    }

    const numeroNormalise = String(Number(numero));

    const doublon = tables.some(
      (autre) =>
        autre.id !== table.id &&
        autre.is_active &&
        String(Number(autre.table_number)) === numeroNormalise
    );

    if (table.is_active && doublon) {
      setMessage("Ce numéro est déjà utilisé par une autre table active.");
      return;
    }

    setEnregistrement(true);
    setMessage("");

    try {
      const { error } = await supabase
        .from("restaurant_tables")
        .update({ table_number: numeroNormalise })
        .eq("id", table.id);

      if (error) throw error;

      await actualiserTables();
      setMessage("Le numéro de table a été modifié.");
    } catch (erreur: any) {
      setMessage(
        "Erreur : " + (erreur?.message || "Modification impossible.")
      );
    } finally {
      setEnregistrement(false);
    }
  }

  function lienQRCode(table: TableRestaurant) {
    return `${origine}/menu/${restaurantId}?table=${table.id}`;
  }

  function telechargerQRCode(table: TableRestaurant) {
    const canvas = document.querySelector(
      `#qr-table-${table.id} canvas`
    ) as HTMLCanvasElement | null;

    if (!canvas) {
      setMessage("QR Code indisponible.");
      return;
    }

    const lien = document.createElement("a");
    lien.download = `qr-code-table-${table.table_number}.png`;
    lien.href = canvas.toDataURL("image/png");
    lien.click();
  }

  if (chargement) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-[#9277B0] font-semibold">
          Chargement des tables...
        </p>
      </div>
    );
  }

  const tablesActives = trierTables(
    tables.filter((table) => table.is_active)
  );

  const tablesInactives = trierTables(
    tables.filter((table) => !table.is_active)
  );

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#453653]">
          Gestion des tables
        </h1>

        <p className="text-[#806F8A] mt-2 text-sm">
          Ajoutez, modifiez ou désactivez les tables de votre restaurant.
        </p>
      </div>

      <div className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6 md:p-8">
        <div className="bg-gradient-to-r from-[#F0E7F8] to-[#F8E5F0] rounded-2xl p-5">
          <p className="font-semibold text-[#705D7D]">
            Nombre de tables actives
          </p>

          <p className="text-3xl font-bold text-[#805D9E] mt-2">
            {tablesActives.length}
          </p>

          <label className="block font-semibold text-[#453653] mt-5 mb-2">
            Numéro de la nouvelle table
          </label>

          <input
            type="number"
            min="1"
            step="1"
            value={nouveauNumero}
            onChange={(e) => setNouveauNumero(e.target.value)}
            placeholder="Exemple : 33"
            className="w-full border border-[#E3D8EE] bg-white rounded-xl p-3 outline-none focus:border-[#B69ACD]"
          />

          <button
            onClick={ajouterTable}
            disabled={enregistrement}
            className="mt-4 w-full bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white px-6 py-3 rounded-xl font-semibold shadow-sm hover:opacity-90 transition disabled:opacity-50"
          >
            {enregistrement ? "Enregistrement..." : "Ajouter cette table"}
          </button>
        </div>

        {message && (
          <p className="mt-4 bg-[#F7F0FA] text-[#805D9E] rounded-xl p-4 text-sm">
            {message}
          </p>
        )}

        <h2 className="text-xl font-bold mt-10 text-[#453653]">
          Mes QR Codes individuels
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6">
          {tablesActives.map((table) => (
            <div
              key={table.id}
              className="border border-[#EEE7F5] bg-white rounded-2xl p-5 text-center"
            >
              <h3 className="text-xl font-bold text-[#453653]">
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

              <div className="flex flex-wrap justify-center gap-2">
                <button
                  onClick={() => telechargerQRCode(table)}
                  className="bg-[#F0E7F8] hover:bg-[#E9DDF8] text-[#805D9E] px-4 py-2 rounded-xl text-sm font-semibold"
                >
                  Télécharger le QR Code
                </button>

                <button
                  onClick={() => modifierNumero(table)}
                  disabled={enregistrement}
                  className="bg-[#F8E5F0] hover:bg-[#F3D7E7] text-[#94617F] px-4 py-2 rounded-xl text-sm font-semibold"
                >
                  Modifier le numéro
                </button>

                <button
                  onClick={() => changerStatut(table)}
                  disabled={enregistrement}
                  className="bg-red-50 hover:bg-red-100 text-red-600 px-4 py-2 rounded-xl text-sm font-semibold"
                >
                  Désactiver
                </button>
              </div>
            </div>
          ))}
        </div>

        {tablesActives.length === 0 && (
          <p className="text-gray-500 text-center mt-8">
            Aucune table active pour le moment.
          </p>
        )}

        {tablesInactives.length > 0 && (
          <>
            <h2 className="text-xl font-bold mt-12 text-[#453653]">
              Tables désactivées
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
              {tablesInactives.map((table) => (
                <div
                  key={table.id}
                  className="border border-[#EEE7F5] bg-gray-50 rounded-2xl p-5 flex items-center justify-between gap-3"
                >
                  <div>
                    <h3 className="font-bold text-[#453653]">
                      Table {table.table_number}
                    </h3>

                    <p className="text-xs text-gray-500">
                      Désactivée
                    </p>
                  </div>

                  <button
                    onClick={() => changerStatut(table)}
                    disabled={enregistrement}
                    className="bg-[#F0E7F8] hover:bg-[#E9DDF8] text-[#805D9E] px-4 py-2 rounded-xl text-sm font-semibold"
                  >
                    Réactiver
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </>
  );
}
