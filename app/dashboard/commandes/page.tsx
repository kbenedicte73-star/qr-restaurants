
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Commande = {
  id: string;
  order_number: number | null;
  order_date: string | null;
  table_id: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  created_at: string;
  status: string;
  total: number;
};

type TableRestaurant = {
  id: string;
  table_number: number;
};

type ArticleCommande = {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  nom_plat: string;
};

export default function CommandesPage() {
  const router = useRouter();

  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [tables, setTables] = useState<TableRestaurant[]>([]);
  const [articles, setArticles] = useState<ArticleCommande[]>([]);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function chargerCommandes() {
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
          .maybeSingle();

      if (erreurRestaurant || !restaurant) {
        setMessage("Impossible de retrouver votre restaurant.");
        setChargement(false);
        return;
      }

      const { data, error } = await supabase
        .from("orders")
        .select(
          "id, order_number, order_date, table_id, customer_name, customer_phone, created_at, status, total"
        )
        .eq("restaurant_id", restaurant.id)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage("Erreur : " + error.message);
        setChargement(false);
        return;
      }

      const listeCommandes = (data || []) as Commande[];
      setCommandes(listeCommandes);

      const idsTables = [
        ...new Set(
          listeCommandes
            .map((commande) => commande.table_id)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      if (idsTables.length > 0) {
        const { data: donneesTables, error: erreurTables } =
          await supabase
            .from("restaurant_tables")
            .select("id, table_number")
            .in("id", idsTables);

        if (erreurTables) {
          setMessage("Erreur de lecture des tables : " + erreurTables.message);
          setChargement(false);
          return;
        }

        setTables(donneesTables || []);
      }

      const idsCommandes = listeCommandes.map((commande) => commande.id);

      if (idsCommandes.length > 0) {
        const { data: donneesArticles, error: erreurArticles } =
          await supabase
            .from("order_items")
            .select("id, order_id, menu_item_id, quantity, unit_price")
            .in("order_id", idsCommandes);

        if (erreurArticles) {
          setMessage("Erreur de lecture des plats : " + erreurArticles.message);
          setChargement(false);
          return;
        }

        const listeArticles = donneesArticles || [];
        const idsPlats = [
          ...new Set(listeArticles.map((article) => article.menu_item_id)),
        ];

        let plats: { id: string; name: string }[] = [];

        if (idsPlats.length > 0) {
          const { data: donneesPlats, error: erreurPlats } =
            await supabase
              .from("menu_items")
              .select("id, name")
              .in("id", idsPlats);

          if (erreurPlats) {
            setMessage("Erreur de lecture des noms des plats : " + erreurPlats.message);
            setChargement(false);
            return;
          }

          plats = donneesPlats || [];
        }

        setArticles(
          listeArticles.map((article) => ({
            ...article,
            nom_plat:
              plats.find((plat) => plat.id === article.menu_item_id)?.name ||
              "Plat inconnu",
          }))
        );
      }

      setChargement(false);
    }

    chargerCommandes();
  }, [router]);

  function nomStatut(statut: string) {
    const statuts: Record<string, string> = {
      pending: "En attente",
      preparing: "En préparation",
      ready: "Prête",
      completed: "Terminée",
      paid: "Payée",
      cancelled: "Annulée",
    };

    return statuts[statut] || statut;
  }

  function numeroTable(tableId: string | null) {
    if (!tableId) return "Sans numéro de table";

    const table = tables.find((element) => element.id === tableId);

    return table
      ? `Table ${String(table.table_number).padStart(2, "0")}`
      : "Table non identifiée";
  }

  return (
    <main className="min-h-screen bg-orange-50 p-6">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-orange-600">
          Mes commandes
        </h1>

        <p className="text-gray-600 mt-3">
          Retrouvez les commandes et les tables de vos clients.
        </p>

        {chargement ? (
          <p className="mt-8">Chargement des commandes...</p>
        ) : message ? (
          <p className="mt-8 text-red-600">{message}</p>
        ) : commandes.length === 0 ? (
          <div className="bg-white rounded-xl shadow p-6 mt-8">
            <p className="text-gray-500">
              Aucune commande pour le moment.
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-4">
            {commandes.map((commande) => (
              <div
                key={commande.id}
                className="bg-white rounded-xl shadow p-6"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <h2 className="text-xl font-bold text-gray-800">
                    Commande {commande.order_number ?? "Non numérotée"}
                  </h2>

                  <span className="bg-orange-100 text-orange-700 rounded-full px-3 py-1 text-sm font-semibold">
                    {nomStatut(commande.status)}
                  </span>
                </div>

                <p className="text-orange-600 font-bold text-lg mt-3">
                  {numeroTable(commande.table_id)}
                </p>

                <p className="text-gray-600 mt-2">
                  Date :{" "}
                  {new Date(commande.created_at).toLocaleString("fr-FR")}
                </p>

                {commande.customer_name && (
                  <p className="text-gray-600 mt-2">
                    Client : {commande.customer_name}
                  </p>
                )}

                {commande.customer_phone && (
                  <p className="text-gray-600">
                    Téléphone : {commande.customer_phone}
                  </p>
                )}

                <div className="border-t mt-4 pt-4">
                  <h3 className="font-bold text-gray-800 mb-2">
                    Détails de la commande
                  </h3>

                  {articles.filter(
                    (article) => article.order_id === commande.id
                  ).length === 0 ? (
                    <p className="text-gray-500">
                      Aucun détail disponible.
                    </p>
                  ) : (
                    articles
                      .filter((article) => article.order_id === commande.id)
                      .map((article) => (
                        <div
                          key={article.id}
                          className="flex justify-between gap-3 text-gray-700 py-1"
                        >
                          <span>
                            {article.nom_plat} × {article.quantity}
                          </span>
                          <span>
                            {(article.unit_price * article.quantity).toLocaleString("fr-FR")} FCFA
                          </span>
                        </div>
                      ))
                  )}
                </div>

                <p className="text-orange-600 font-bold text-lg mt-4">
                  Total : {Number(commande.total).toLocaleString("fr-FR")} FCFA
                </p>
              </div>
            ))}
          </div>
        )}

        <button
          onClick={() => router.push("/dashboard")}
          className="mt-6 text-orange-600 font-semibold"
        >
          ← Retour au tableau de bord
        </button>
      </div>
    </main>
  );
}
