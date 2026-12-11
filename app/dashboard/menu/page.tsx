
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Categorie = {
  id: string;
  name: string;
};

type Article = {
  id: string;
  nom: string;
  categorieId: string;
  categorie: string;
  prix: number;
  description: string;
};

export default function MenuPage() {
  const router = useRouter();

  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [nom, setNom] = useState("");
  const [categorie, setCategorie] = useState("");
  const [prix, setPrix] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [restaurantId, setRestaurantId] = useState("");
  const [articleEnCours, setArticleEnCours] = useState("");

  useEffect(() => {
    async function chargerMenu() {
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

      setRestaurantId(restaurant.id);

      const { data: categoriesRecues, error: erreurCategories } =
        await supabase
          .from("categories")
          .select("id, name")
          .eq("restaurant_id", restaurant.id)
          .order("name");

      if (erreurCategories) {
        setMessage("Erreur catégories : " + erreurCategories.message);
        setChargement(false);
        return;
      }

      setCategories(categoriesRecues || []);

      if (categoriesRecues && categoriesRecues.length > 0) {
        const categoriePlat = categoriesRecues.find(
          (cat) => cat.name.toLowerCase() === "plat"
        );
        setCategorie(categoriePlat?.id || categoriesRecues[0].id);
      }

      const { data: articlesRecus, error: erreurArticles } =
        await supabase
          .from("menu_items")
          .select("id, name, description, price, category_id")
          .eq("restaurant_id", restaurant.id)
          .order("name");

      if (erreurArticles) {
        setMessage("Erreur articles : " + erreurArticles.message);
      } else {
        const liste = (articlesRecus || []).map((article) => {
          const cat = categoriesRecues?.find(
            (c) => c.id === article.category_id
          );

          return {
            id: article.id,
            nom: article.name,
            categorieId: article.category_id || "",
            categorie: cat?.name || "Sans catégorie",
            prix: Number(article.price),
            description: article.description || "",
          };
        });

        setArticles(liste);
      }

      setChargement(false);
    }

    chargerMenu();
  }, [router]);

  function viderFormulaire() {
    setNom("");
    setPrix("");
    setDescription("");
    setArticleEnCours("");
    setMessage("");
  }

  async function ajouterArticle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!nom.trim() || !prix || Number(prix) <= 0 || !categorie) {
      setMessage("Veuillez remplir correctement les champs obligatoires.");
      return;
    }

    if (!restaurantId) {
      setMessage("Restaurant introuvable.");
      return;
    }

    setEnregistrement(true);

    const { data, error } = await supabase
      .from("menu_items")
      .insert({
        restaurant_id: restaurantId,
        category_id: categorie,
        name: nom.trim(),
        description: description.trim() || null,
        price: Number(prix),
        available: true,
      })
      .select("id, name, description, price, category_id")
      .single();

    if (error) {
      setMessage("Erreur : " + error.message);
      setEnregistrement(false);
      return;
    }

    const cat = categories.find((c) => c.id === data.category_id);

    const nouvelArticle: Article = {
      id: data.id,
      nom: data.name,
      categorieId: data.category_id || "",
      categorie: cat?.name || "Sans catégorie",
      prix: Number(data.price),
      description: data.description || "",
    };

    setArticles((anciens) => [...anciens, nouvelArticle]);
    viderFormulaire();
    setMessage("Article ajouté avec succès !");
    setEnregistrement(false);
  }

  function preparerModification(article: Article) {
    setArticleEnCours(article.id);
    setNom(article.nom);
    setCategorie(article.categorieId);
    setPrix(String(article.prix));
    setDescription(article.description);
    setMessage("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function modifierArticle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!nom.trim() || !prix || Number(prix) <= 0 || !categorie) {
      setMessage("Veuillez remplir correctement tous les champs.");
      return;
    }

    setEnregistrement(true);

    const { error } = await supabase
      .from("menu_items")
      .update({
        name: nom.trim(),
        category_id: categorie,
        price: Number(prix),
        description: description.trim() || null,
      })
      .eq("id", articleEnCours)
      .eq("restaurant_id", restaurantId);

    if (error) {
      setMessage("Erreur de modification : " + error.message);
      setEnregistrement(false);
      return;
    }

    const cat = categories.find((c) => c.id === categorie);

    setArticles((anciens) =>
      anciens.map((article) =>
        article.id === articleEnCours
          ? {
              ...article,
              nom: nom.trim(),
              categorieId: categorie,
              categorie: cat?.name || "Sans catégorie",
              prix: Number(prix),
              description: description.trim(),
            }
          : article
      )
    );

    viderFormulaire();
    setMessage("Article modifié avec succès !");
    setEnregistrement(false);
  }

  async function supprimerArticle(id: string) {
    const confirmation = window.confirm(
      "Voulez-vous vraiment supprimer cet article ?"
    );

    if (!confirmation) return;

    const { error } = await supabase
      .from("menu_items")
      .delete()
      .eq("id", id)
      .eq("restaurant_id", restaurantId);

    if (error) {
      setMessage("Erreur de suppression : " + error.message);
      return;
    }

    setArticles((anciens) =>
      anciens.filter((article) => article.id !== id)
    );

    setMessage("Article supprimé avec succès !");
  }

  if (chargement) {
    return <p className="p-10 text-center">Chargement du menu...</p>;
  }

  return (
    <main className="min-h-screen bg-orange-50 p-6">
      <header className="bg-white rounded-xl shadow-sm p-5">
        <h1 className="text-2xl font-bold text-orange-600">
          QR Restaurants
        </h1>
        <p className="text-gray-500 mt-1">Gestion de mon menu</p>
      </header>

      <section className="max-w-3xl mx-auto mt-8">
        <h2 className="text-3xl font-bold text-gray-800 mb-6">
          {articleEnCours ? "Modifier un article" : "Ajouter un article"}
        </h2>

        <form
          onSubmit={articleEnCours ? modifierArticle : ajouterArticle}
          className="bg-white rounded-xl shadow p-6 space-y-4"
        >
          <div>
            <label className="block font-semibold mb-2">
              Nom de l'article
            </label>
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Exemple : Poulet braisé"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-2">Catégorie</label>
            <select
              value={categorie}
              onChange={(e) => setCategorie(e.target.value)}
              className="w-full border rounded-lg p-3"
              required
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold mb-2">Prix (FCFA)</label>
            <input
              type="number"
              min="1"
              step="1"
              value={prix}
              onChange={(e) => setPrix(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Exemple : 3000"
              required
            />
          </div>

          <div>
            <label className="block font-semibold mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border rounded-lg p-3"
              placeholder="Décrivez votre plat..."
              rows={3}
            />
          </div>

          <button
            type="submit"
            disabled={enregistrement || categories.length === 0}
            className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white font-semibold rounded-lg py-3"
          >
            {enregistrement
              ? "Enregistrement..."
              : articleEnCours
                ? "Enregistrer les modifications"
                : "Ajouter au menu"}
          </button>

          {articleEnCours && (
            <button
              type="button"
              onClick={viderFormulaire}
              className="w-full border border-gray-300 rounded-lg py-3"
            >
              Annuler la modification
            </button>
          )}

          {message && (
            <p className="text-center text-sm text-gray-700">{message}</p>
          )}
        </form>

        <h2 className="text-2xl font-bold text-gray-800 mt-10 mb-4">
          Mes articles ({articles.length})
        </h2>

        <div className="space-y-3">
          {articles.map((article) => (
            <div key={article.id} className="bg-white rounded-xl shadow p-5">
              <div className="flex justify-between gap-4">
                <div>
                  <h3 className="font-bold text-gray-800">{article.nom}</h3>
                  <p className="text-sm text-gray-500">{article.categorie}</p>
                  <p className="text-gray-600 mt-2">{article.description}</p>
                </div>

                <p className="font-bold text-orange-600 whitespace-nowrap">
                  {article.prix.toLocaleString("fr-FR")} FCFA
                </p>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => preparerModification(article)}
                  className="flex-1 bg-blue-600 text-white rounded-lg py-2"
                >
                  Modifier
                </button>

                <button
                  type="button"
                  onClick={() => supprimerArticle(article.id)}
                  className="flex-1 bg-red-600 text-white rounded-lg py-2"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}

          {articles.length === 0 && (
            <p className="text-gray-500 text-center bg-white rounded-xl p-6">
              Aucun article ajouté pour le moment.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
