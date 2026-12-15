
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
  image_url: string | null;
};

type Category = {
  id: string;
  name: string;
};

type CartItem = MenuItem & {
  quantity: number;
};

type RestaurantTable = {
  id: string;
  table_number: string;
};

function MenuPublicContent() {
  const params = useParams();
  const searchParams = useSearchParams();

  const restaurantId = params.restaurantId as string;
  const tableId = searchParams.get("table");

  const [restaurant, setRestaurant] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [articles, setArticles] = useState<MenuItem[]>([]);
  const [panier, setPanier] = useState<CartItem[]>([]);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");
  const [numeroTable, setNumeroTable] = useState("");
  const [envoi, setEnvoi] = useState(false);

  useEffect(() => {
    async function chargerMenu() {
      try {
        const { data: resto, error: erreurResto } = await supabase
          .from("restaurants")
          .select("name")
          .eq("id", restaurantId)
          .single();

        if (erreurResto || !resto) {
          setMessage("Restaurant introuvable.");
          return;
        }

        setRestaurant(resto.name);

        const { data: cats, error: erreurCats } = await supabase
          .from("categories")
          .select("id, name")
          .eq("restaurant_id", restaurantId)
          .order("name");

        if (erreurCats) throw erreurCats;

        const { data: items, error: erreurItems } = await supabase
          .from("menu_items")
          .select("id, name, description, price, category_id, image_url")
          .eq("restaurant_id", restaurantId)
          .eq("available", true)
          .order("name");

        if (erreurItems) throw erreurItems;

        setCategories(
          (cats || []).filter((cat) =>
            (items || []).some((item) => item.category_id === cat.id)
          )
        );

        setArticles(items || []);
      } catch (erreur) {
        console.error(erreur);
        setMessage("Impossible de charger le menu.");
      } finally {
        setChargement(false);
      }
    }

    if (restaurantId) chargerMenu();
  }, [restaurantId]);

  function ajouterAuPanier(article: MenuItem) {
    setPanier((anciens) => {
      const existe = anciens.find((item) => item.id === article.id);

      if (existe) {
        return anciens.map((item) =>
          item.id === article.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...anciens, { ...article, quantity: 1 }];
    });
  }

  function changerQuantite(id: string, variation: number) {
    setPanier((anciens) =>
      anciens
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + variation }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function retirerDuPanier(id: string) {
    setPanier((anciens) => anciens.filter((item) => item.id !== id));
  }

  const nombreArticles = panier.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const total = panier.reduce(
    (somme, item) => somme + Number(item.price) * item.quantity,
    0
  );

  async function validerCommande(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (panier.length === 0) {
      setMessage("Votre panier est vide.");
      return;
    }

    if (!numeroTable.trim()) {
      setMessage("Veuillez renseigner votre numéro de table.");
      return;
    }

    setEnvoi(true);
    setMessage("");

    try {
      let tableValide: RestaurantTable | null = null;

      // CAS 1 : Le client arrive avec un QR Code.
      if (tableId) {
        const { data: table, error: erreurTable } = await supabase
          .from("restaurant_tables")
          .select("id, table_number")
          .eq("id", tableId)
          .eq("restaurant_id", restaurantId)
          .eq("is_active", true)
          .maybeSingle();

        if (erreurTable) throw erreurTable;

        if (!table) {
          throw new Error(
            "Cette table est introuvable ou n'est plus active."
          );
        }

        if (String(table.table_number) !== numeroTable.trim()) {
          throw new Error(
            "Le numéro saisi ne correspond pas à votre QR Code."
          );
        }

        tableValide = table;
      } else {
        // CAS 2 : Le client saisit son numéro de table.
        const { data: tables, error: erreurTable } = await supabase
          .from("restaurant_tables")
          .select("id, table_number")
          .eq("restaurant_id", restaurantId)
          .eq("table_number", numeroTable.trim())
          .eq("is_active", true)
          .limit(1);

        if (erreurTable) throw erreurTable;

        if (!tables || tables.length === 0) {
          throw new Error(
            "Ce numéro de table n'existe pas. Vérifiez auprès du personnel."
          );
        }

        tableValide = tables[0];
      }

      // Enregistrer la commande.
      const { data: commande, error: erreurCommande } = await supabase
        .from("orders")
        .insert({
          restaurant_id: restaurantId,
          table_id: tableValide.id,
          customer_name: null,
          customer_phone: null,
          total: total,
          status: "pending",
        })
        .select("id")
        .single();

      if (erreurCommande) throw erreurCommande;

      // Enregistrer les articles commandés.
      const articlesCommande = panier.map((item) => ({
        order_id: commande.id,
        menu_item_id: item.id,
        quantity: item.quantity,
        unit_price: Number(item.price),
      }));

      const { error: erreurArticles } = await supabase
        .from("order_items")
        .insert(articlesCommande);

      if (erreurArticles) throw erreurArticles;

      setPanier([]);
      setNumeroTable("");

      setMessage(
        "Votre commande a été enregistrée avec succès ! Merci."
      );
    } catch (erreur: any) {
      console.error("Erreur commande :", erreur);

      setMessage(
        erreur.message || "Une erreur est survenue pendant la commande."
      );
    } finally {
      setEnvoi(false);
    }
  }

  if (chargement) {
    return <p className="p-10 text-center">Chargement du menu...</p>;
  }

  return (
    <main className="min-h-screen bg-orange-50 p-6">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-6">

        <h1 className="text-3xl font-bold text-orange-600 text-center">
          {restaurant || "Notre restaurant"}
        </h1>

        <p className="text-center text-gray-500 mt-2">
          Découvrez notre menu
        </p>

        {tableId && (
          <p className="text-center mt-3 font-semibold text-orange-600">
            Commande depuis votre table
          </p>
        )}

        {message && (
          <p className="text-center mt-6 text-green-700 bg-green-50 p-3 rounded-lg">
            {message}
          </p>
        )}

        {articles.length === 0 && !message && (
          <p className="text-center mt-8 text-gray-500">
            Aucun plat disponible pour le moment.
          </p>
        )}

        {categories.map((categorie) => (
          <section key={categorie.id} className="mt-8">

            <h2 className="text-xl font-bold text-orange-600 border-b pb-2">
              {categorie.name}
            </h2>

            {articles
              .filter((article) => article.category_id === categorie.id)
              .map((article) => (
                <div key={article.id} className="py-4 border-b">

                  <div className="flex gap-4">

                    {article.image_url && (
                      <img
                        src={article.image_url}
                        alt={article.name}
                        loading="lazy"
                        className="w-24 h-24 object-cover rounded-xl shrink-0"
                      />
                    )}

                    <div className="flex-1 min-w-0">

                      <div className="flex justify-between gap-4">

                        <div>
                          <h3 className="font-semibold text-gray-800">
                            {article.name}
                          </h3>

                          {article.description && (
                            <p className="text-sm text-gray-500 mt-1">
                              {article.description}
                            </p>
                          )}
                        </div>

                        <span className="font-bold text-orange-600 whitespace-nowrap">
                          {Number(article.price).toLocaleString("fr-FR")} FCFA
                        </span>

                      </div>

                      <button
                        type="button"
                        onClick={() => ajouterAuPanier(article)}
                        className="mt-3 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg"
                      >
                        Ajouter au panier
                      </button>

                    </div>
                  </div>
                </div>
              ))}

          </section>
        ))}

        <section className="mt-10 bg-orange-50 rounded-xl p-5">

          <h2 className="text-2xl font-bold text-orange-600">
            Mon panier ({nombreArticles})
          </h2>

          {panier.length === 0 ? (
            <p className="text-gray-500 mt-4">
              Votre panier est vide.
            </p>
          ) : (
            <>

              {panier.map((item) => (
                <div
                  key={item.id}
                  className="border-b py-4 flex flex-col gap-3"
                >

                  <div className="flex justify-between gap-3">
                    <span className="font-semibold">
                      {item.name}
                    </span>

                    <span className="font-bold whitespace-nowrap">
                      {(Number(item.price) * item.quantity).toLocaleString("fr-FR")} FCFA
                    </span>
                  </div>

                  <div className="flex items-center gap-3">

                    <button
                      type="button"
                      onClick={() => changerQuantite(item.id, -1)}
                      className="bg-white border rounded-lg px-3 py-1"
                    >
                      −
                    </button>

                    <span className="font-bold">
                      {item.quantity}
                    </span>

                    <button
                      type="button"
                      onClick={() => changerQuantite(item.id, 1)}
                      className="bg-white border rounded-lg px-3 py-1"
                    >
                      +
                    </button>

                    <button
                      type="button"
                      onClick={() => retirerDuPanier(item.id)}
                      className="text-red-600 text-sm ml-auto"
                    >
                      Retirer
                    </button>

                  </div>
                </div>
              ))}

              <div className="flex justify-between mt-5 text-xl font-bold">
                <span>Total</span>

                <span className="text-orange-600">
                  {total.toLocaleString("fr-FR")} FCFA
                </span>
              </div>

              <form
                onSubmit={validerCommande}
                className="mt-6 space-y-4"
              >

                <h3 className="text-lg font-bold text-gray-800">
                  Où êtes-vous installés ?
                </h3>

                <div>

                  <label className="block text-sm font-medium mb-2">
                    Numéro de table *
                  </label>

                  <input
                    type="text"
                    inputMode="numeric"
                    value={numeroTable}
                    onChange={(e) => setNumeroTable(e.target.value)}
                    placeholder="Exemple : 03"
                    required
                    className="w-full border rounded-lg p-3"
                  />

                  <p className="text-sm text-gray-500 mt-2">
                    Saisissez le numéro inscrit sur votre table.
                  </p>

                </div>

                <button
                  type="submit"
                  disabled={envoi || panier.length === 0}
                  className="w-full bg-orange-600 hover:bg-orange-700 disabled:bg-gray-400 text-white font-bold py-3 rounded-lg"
                >
                  {envoi
                    ? "Enregistrement..."
                    : "Valider ma commande"}
                </button>

              </form>
            </>
          )}

        </section>
      </div>
    </main>
  );
}

export default function MenuPublic() {
  return (
    <Suspense
      fallback={
        <p className="p-10 text-center">
          Chargement du menu...
        </p>
      }
    >
      <MenuPublicContent />
    </Suspense>
  );
}
