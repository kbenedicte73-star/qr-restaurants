"use client";

import { useCallback, useEffect, useState } from "react";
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

const etapeSuivante: Record<string, { statut: string; libelle: string }> = {
  pending: { statut: "preparing", libelle: "Passer en préparation" },
  preparing: { statut: "ready", libelle: "Marquer comme prête" },
  ready: { statut: "completed", libelle: "Marquer comme terminée" },
};

export default function CommandesPage() {
  const router = useRouter();

  const [commandes, setCommandes] = useState<Commande[]>([]);
  const [tables, setTables] = useState<TableRestaurant[]>([]);
  const [articles, setArticles] = useState<ArticleCommande[]>([]);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");
  const [messageAction, setMessageAction] = useState("");
  const [commandeEnCours, setCommandeEnCours] = useState<string | null>(null);

  const chargerCommandes = useCallback(
    async (premierChargement: boolean) => {
      function echec(texte: string) {
        if (premierChargement) {
          setMessage(texte);
          setChargement(false);
        }
      }

      const {
        data: { user },
        error: erreurUtilisateur,
      } = await supabase.auth.getUser();

      if (erreurUtilisateur || !user) {
        router.replace("/connexion");
        return;
      }

      const { data: restaurant, error: erreurRestaurant } = await supabase
        .from("restaurants")
        .select("id")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (erreurRestaurant || !restaurant) {
        echec("Impossible de retrouver votre restaurant.");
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
        echec("Erreur : " + error.message);
        return;
      }

      const listeCommandes = (data || []) as Commande[];

      const idsTables = [
        ...new Set(
          listeCommandes
            .map((commande) => commande.table_id)
            .filter((id): id is string => Boolean(id))
        ),
      ];

      let listeTables: TableRestaurant[] = [];

      if (idsTables.length > 0) {
        const { data: donneesTables, error: erreurTables } = await supabase
          .from("restaurant_tables")
          .select("id, table_number")
          .in("id", idsTables);

        if (erreurTables) {
          echec("Erreur de lecture des tables : " + erreurTables.message);
          return;
        }

        listeTables = donneesTables || [];
      }

      const idsCommandes = listeCommandes.map((commande) => commande.id);
      let listeArticlesComplets: ArticleCommande[] = [];

      if (idsCommandes.length > 0) {
        const { data: donneesArticles, error: erreurArticles } = await supabase
          .from("order_items")
          .select("id, order_id, menu_item_id, quantity, unit_price")
          .in("order_id", idsCommandes);

        if (erreurArticles) {
          echec("Erreur de lecture des plats : " + erreurArticles.message);
          return;
        }

        const listeArticles = donneesArticles || [];
        const idsPlats = [
          ...new Set(listeArticles.map((article) => article.menu_item_id)),
        ];

        let plats: { id: string; name: string }[] = [];

        if (idsPlats.length > 0) {
          const { data: donneesPlats, error: erreurPlats } = await supabase
            .from("menu_items")
            .select("id, name")
            .in("id", idsPlats);

          if (erreurPlats) {
            echec("Erreur de lecture des noms des plats : " + erreurPlats.message);
            return;
          }

          plats = donneesPlats || [];
        }

        listeArticlesComplets = listeArticles.map((article) => ({
          ...article,
          nom_plat:
            plats.find((plat) => plat.id === article.menu_item_id)?.name ||
            "Plat inconnu",
        }));
      }

      setCommandes(listeCommandes);
      setTables(listeTables);
      setArticles(listeArticlesComplets);
      setMessage("");
      setChargement(false);
    },
    [router]
  );

  useEffect(() => {
    chargerCommandes(true);

    const minuteur = setInterval(() => {
      chargerCommandes(false);
    }, 15000);

    return () => clearInterval(minuteur);
  }, [chargerCommandes]);

  async function changerStatut(commandeId: string, nouveauStatut: string) {
    setMessageAction("");
    setCommandeEnCours(commandeId);

    const { data, error } = await supabase
      .from("orders")
      .update({ status: nouveauStatut })
      .eq("id", commandeId)
      .select("id");

    setCommandeEnCours(null);

    if (error) {
      setMessageAction("Erreur : " + error.message);
      return;
    }

    if (!data || data.length === 0) {
      setMessageAction(
        "Modification refusée. Vérifie les droits de la table orders dans Supabase."
      );
      return;
    }

    setCommandes((anciennes) =>
      anciennes.map((commande) =>
        commande.id === commandeId
          ? { ...commande, status: nouveauStatut }
          : commande
      )
    );
  }

  function annulerCommande(commandeId: string) {
    if (window.confirm("Voulez-vous vraiment annuler cette commande ?")) {
      changerStatut(commandeId, "cancelled");
    }
  }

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
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#453653]">Mes commandes</h1>

        <p className="text-[#806F8A] mt-2 text-sm">
          Retrouvez les commandes et les tables de vos clients. La liste se
          met à jour toutes les 15 secondes.
        </p>
      </div>

      {messageAction && (
        <p className="mb-5 bg-red-50 text-red-600 rounded-xl p-4 text-sm">
          {messageAction}
        </p>
      )}

      {chargement ? (
        <p className="text-[#9277B0] font-semibold">
          Chargement des commandes...
        </p>
      ) : message ? (
        <p className="bg-red-50 text-red-600 rounded-xl p-4 text-sm">
          {message}
        </p>
      ) : commandes.length === 0 ? (
        <div className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6">
          <p className="text-gray-500">Aucune commande pour le moment.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {commandes.map((commande) => {
            const suite = etapeSuivante[commande.status];
            const peutAnnuler =
              commande.status === "pending" ||
              commande.status === "preparing";

            return (
              <div
                key={commande.id}
                className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6"
              >
                <div className="flex flex-wrap justify-between gap-3">
                  <h2 className="text-xl font-bold text-[#453653]">
                    Commande {commande.order_number ?? "Non numérotée"}
                  </h2>

                  <span
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      commande.status === "cancelled"
                        ? "bg-red-50 text-red-600"
                        : "bg-[#F0E7F8] text-[#805D9E]"
                    }`}
                  >
                    {nomStatut(commande.status)}
                  </span>
                </div>

                <p className="text-[#9277B0] font-bold text-lg mt-3">
                  {numeroTable(commande.table_id)}
                </p>

                <p className="text-gray-600 mt-2 text-sm">
                  Date :{" "}
                  {new Date(commande.created_at).toLocaleString("fr-FR")}
                </p>

                {commande.customer_name && (
                  <p className="text-gray-600 mt-2 text-sm">
                    Client : {commande.customer_name}
                  </p>
                )}

                {commande.customer_phone && (
                  <p className="text-gray-600 text-sm">
                    Téléphone : {commande.customer_phone}
                  </p>
                )}

                <div className="border-t border-[#EEE7F5] mt-4 pt-4">
                  <h3 className="font-bold text-[#453653] mb-2">
                    Détails de la commande
                  </h3>

                  {articles.filter(
                    (article) => article.order_id === commande.id
                  ).length === 0 ? (
                    <p className="text-gray-500 text-sm">
                      Aucun détail disponible.
                    </p>
                  ) : (
                    articles
                      .filter((article) => article.order_id === commande.id)
                      .map((article) => (
                        <div
                          key={article.id}
                          className="flex justify-between gap-3 text-gray-700 py-1 text-sm"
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

                <p className="text-[#805D9E] font-bold text-lg mt-4">
                  Total : {Number(commande.total).toLocaleString("fr-FR")} FCFA
                </p>

                {(suite || peutAnnuler) && (
                  <div className="flex flex-wrap gap-3 mt-5">
                    {suite && (
                      <button
                        onClick={() =>
                          changerStatut(commande.id, suite.statut)
                        }
                        disabled={commandeEnCours === commande.id}
                        className="bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-sm hover:opacity-90 transition disabled:opacity-50"
                      >
                        {commandeEnCours === commande.id
                          ? "Modification..."
                          : suite.libelle}
                      </button>
                    )}

                    {peutAnnuler && (
                      <button
                        onClick={() => annulerCommande(commande.id)}
                        disabled={commandeEnCours === commande.id}
                        className="bg-[#F8F1F7] hover:bg-[#F2DDE5] text-[#805D83] px-5 py-2.5 rounded-xl text-sm font-semibold transition disabled:opacity-50"
                      >
                        Annuler la commande
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}