
"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { supabase } from "@/lib/supabase";

type MenuItem = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category_id: string | null;
  available: boolean;
};

type Category = {
  id: string;
  name: string;
};

type RestaurantTable = {
  id: string;
  table_number: string;
  is_active: boolean;
};

type CartItem = MenuItem & {
  quantity: number;
};

function PublicMenuContent() {
  const params = useParams();
  const searchParams = useSearchParams();

  const restaurantId = params.restaurantId as string;
  const tableIdFromQR = searchParams.get("table");

  const [restaurantName, setRestaurantName] = useState("Restaurant");
  const [articles, setArticles] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [panier, setPanier] = useState<CartItem[]>([]);
  const [numeroTable, setNumeroTable] = useState("");
  const [chargement, setChargement] = useState(true);
  const [validationEnCours, setValidationEnCours] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (restaurantId) {
      chargerMenu();
    }
  }, [restaurantId]);

  async function chargerMenu() {
    setChargement(true);
    setMessage("");

    const { data: restaurant, error: erreurRestaurant } = await supabase
      .from("restaurants")
      .select("name")
      .eq("id", restaurantId)
      .single();

    if (erreurRestaurant) {
      setMessage("Impossible de charger le restaurant.");
      setChargement(false);
      return;
    }

    if (restaurant?.name) {
      setRestaurantName(restaurant.name);
    }

    const { data: categoriesData, error: erreurCategories } = await supabase
      .from("categories")
      .select("id, name")
      .eq("restaurant_id", restaurantId)
      .order("name");

    if (erreurCategories) {
      setMessage("Impossible de charger les catégories.");
      setChargement(false);
      return;
    }

    setCategories(categoriesData || []);

    const { data: articlesData, error: erreurArticles } = await supabase
      .from("menu_items")
      .select("id, name, description, price, category_id, available")
      .eq("restaurant_id", restaurantId)
      .eq("available", true)
      .order("name");

    if (erreurArticles) {
      setMessage("Impossible de charger les articles du menu.");
      setChargement(false);
      return;
    }

    setArticles(articlesData || []);

    if (tableIdFromQR) {
      const { data: tableQR } = await supabase
        .from("restaurant_tables")
        .select("id, table_number, is_active")
        .eq("id", tableIdFromQR)
        .eq("restaurant_id", restaurantId)
        .eq("is_active", true)
        .maybeSingle();

      if (tableQR) {
        setNumeroTable(String(tableQR.table_number));
      }
    }

    setChargement(false);
  }

  function ajouterAuPanier(article: MenuItem) {
    setMessage("");

    setPanier((ancienPanier) => {
      const articleExiste = ancienPanier.find(
        (item) => item.id === article.id
      );

      if (articleExiste) {
        return ancienPanier.map((item) =>
          item.id === article.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...ancienPanier, { ...article, quantity: 1 }];
    });
  }

  function diminuerQuantite(articleId: string) {
    setPanier((ancienPanier) =>
      ancienPanier
        .map((item) =>
          item.id === articleId
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function calculerTotal() {
    return panier.reduce(
      (total, item) => total + Number(item.price) * item.quantity,
      0
    );
  }

  async function validerCommande() {
    if (panier.length === 0) {
      setMessage("Votre panier est vide.");
      return;
    }

    if (!numeroTable.trim()) {
      setMessage("Veuillez renseigner votre numéro de table.");
      return;
    }

    setValidationEnCours(true);
    setMessage("");

    try {
      let tableValide: RestaurantTable | null = null;

      if (tableIdFromQR) {
        const { data: tableQR, error: erreurQR } = await supabase
          .from("restaurant_tables")
          .select("id, table_number, is_active")
          .eq("id", tableIdFromQR)
          .eq("restaurant_id", restaurantId)
          .eq("is_active", true)
          .maybeSingle();

        if (erreurQR) throw erreurQR;

        if (
          !tableQR ||
          String(tableQR.table_number) !== numeroTable.trim()
        ) {
          throw new Error(
            "Le numéro de table ne correspond pas au QR code."
          );
        }

        tableValide = tableQR;
      } else {
        const { data: tables, error: erreurTables } = await supabase
          .from("restaurant_tables")
          .select("id, table_number, is_active")
          .eq("restaurant_id", restaurantId)
          .eq("is_active", true);

        if (erreurTables) throw erreurTables;

        tableValide =
          tables?.find(
            (table) =>
              String(table.table_number) === numeroTable.trim()
          ) || null;

        if (!tableValide) {
          throw new Error(
            "Cette table n'existe pas ou n'est pas active."
          );
        }
      }

      if (!tableValide) {
        throw new Error("Impossible de retrouver cette table.");
      }

      // Enregistrer la commande et ses articles de manière sécurisée.
      const { data: commande, error: erreurCommande } =
        await supabase.rpc("creer_commande", {
          p_restaurant_id: restaurantId,
          p_table_id: tableValide.id,
          p_items: panier.map((item) => ({
            menu_item_id: item.id,
            quantity: item.quantity,
          })),
        });

      if (erreurCommande) throw erreurCommande;

      if (!commande) {
        throw new Error("La commande n'a pas pu être enregistrée.");
      }

      setPanier([]);
      setMessage("Votre commande a été envoyée avec succès !");
      setNumeroTable(String(tableValide.table_number));
    } catch (erreur: any) {
      console.error("Erreur commande :", erreur);
      setMessage(
        erreur.message || "Une erreur est survenue lors de la commande."
      );
    } finally {
      setValidationEnCours(false);
    }
  }

  if (chargement) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-purple-50">
        <p className="text-purple-700 font-semibold">
          Chargement du menu...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-purple-50 px-4 py-8">
      <div className="max-w-3xl mx-auto">
        <header className="text-center mb-8">
          <h1 className="text-3xl font-bold text-purple-800">
            {restaurantName}
          </h1>
          <p className="text-gray-600 mt-2">
            Bienvenue ! Découvrez notre menu et passez votre commande.
          </p>
        </header>

        <section className="bg-white rounded-2xl shadow-sm p-5 mb-6">
          <h2 className="text-xl font-bold text-purple-800 mb-4">
            Notre menu
          </h2>

          {articles.length === 0 ? (
            <p className="text-gray-500">
              Aucun article disponible pour le moment.
            </p>
          ) : (
            categories.map((categorie) => {
              const articlesCategorie = articles.filter(
                (article) => article.category_id === categorie.id
              );

              if (articlesCategorie.length === 0) return null;

              return (
                <div key={categorie.id} className="mb-6">
                  <h3 className="text-lg font-bold text-gray-800 mb-3">
                    {categorie.name}
                  </h3>

                  <div className="space-y-3">
                    {articlesCategorie.map((article) => (
                      <div
                        key={article.id}
                        className="border border-gray-200 rounded-xl p-4 flex items-center justify-between gap-4"
                      >
                        <div>
                          <h4 className="font-semibold text-gray-900">
                            {article.name}
                          </h4>

                          {article.description && (
                            <p className="text-sm text-gray-500 mt-1">
                              {article.description}
                            </p>
                          )}

                          <p className="font-bold text-purple-700 mt-2">
                            {Number(article.price).toLocaleString("fr-FR")} FCFA
                          </p>
                        </div>

                        <button
                          onClick={() => ajouterAuPanier(article)}
                          className="bg-purple-700 hover:bg-purple-800 text-white rounded-lg px-4 py-2 font-semibold"
                        >
                          Ajouter
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </section>

        <section className="bg-white rounded-2xl shadow-sm p-5">
          <h2 className="text-xl font-bold text-purple-800 mb-4">
            Mon panier
          </h2>

          {panier.length === 0 ? (
            <p className="text-gray-500">
              Votre panier est vide.
            </p>
          ) : (
            <div className="space-y-4">
              {panier.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-b pb-3"
                >
                  <div>
                    <p className="font-semibold text-gray-800">
                      {item.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {Number(item.price).toLocaleString("fr-FR")} FCFA
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => diminuerQuantite(item.id)}
                      className="bg-gray-200 rounded-full w-8 h-8 font-bold"
                    >
                      -
                    </button>

                    <span className="font-semibold">
                      {item.quantity}
                    </span>

                    <button
                      onClick={() => ajouterAuPanier(item)}
                      className="bg-purple-100 text-purple-800 rounded-full w-8 h-8 font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t mt-5 pt-4 flex justify-between items-center">
            <span className="font-bold text-gray-800">
              Total
            </span>
            <span className="text-xl font-bold text-purple-800">
              {calculerTotal().toLocaleString("fr-FR")} FCFA
            </span>
          </div>

          <div className="mt-5">
            <label className="block font-semibold text-gray-700 mb-2">
              Numéro de table
            </label>

            <input
              type="text"
              value={numeroTable}
              onChange={(e) => setNumeroTable(e.target.value)}
              placeholder="Exemple : 1"
              className="w-full border border-gray-300 rounded-xl px-4 py-3 outline-none focus:border-purple-600"
            />
          </div>

          {message && (
            <p className="mt-4 text-sm font-semibold text-purple-800">
              {message}
            </p>
          )}

          <button
            onClick={validerCommande}
            disabled={validationEnCours || panier.length === 0}
            className="w-full mt-5 bg-purple-700 hover:bg-purple-800 disabled:bg-gray-400 text-white font-bold rounded-xl py-3"
          >
            {validationEnCours
              ? "Envoi en cours..."
              : "Valider ma commande"}
          </button>
        </section>
      </div>
    </main>
  );
}

export default function PublicMenuPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-purple-50">
          <p className="text-purple-700 font-semibold">
            Chargement du menu...
          </p>
        </main>
      }
    >
      <PublicMenuContent />
    </Suspense>
  );
}
