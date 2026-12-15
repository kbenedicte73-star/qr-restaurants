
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
  imageUrl: string;
};

async function reduireImage(fichier: File): Promise<Blob> {
  const bitmap = await createImageBitmap(fichier);
  const maximum = 1000;
  const ratio = Math.min(1, maximum / Math.max(bitmap.width, bitmap.height));
  const largeur = Math.round(bitmap.width * ratio);
  const hauteur = Math.round(bitmap.height * ratio);

  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;

  const contexte = canvas.getContext("2d");
  if (!contexte) throw new Error("Image illisible.");

  contexte.drawImage(bitmap, 0, 0, largeur, hauteur);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Compression impossible.")),
      "image/jpeg",
      0.8
    );
  });
}

export default function MenuPage() {
  const router = useRouter();

  const [articles, setArticles] = useState<Article[]>([]);
  const [categories, setCategories] = useState<Categorie[]>([]);
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");
  const [restaurantId, setRestaurantId] = useState("");

  const [articleEnCours, setArticleEnCours] = useState("");
  const [nom, setNom] = useState("");
  const [categorie, setCategorie] = useState("");
  const [prix, setPrix] = useState("");
  const [description, setDescription] = useState("");
  const [imageActuelle, setImageActuelle] = useState("");
  const [fichierImage, setFichierImage] = useState<File | null>(null);
  const [apercu, setApercu] = useState("");
  const [retirerImage, setRetirerImage] = useState(false);
  const [cleFichier, setCleFichier] = useState(0);
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    async function chargerMenu() {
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

      const { data: articlesRecus, error: erreurArticles } =
        await supabase
          .from("menu_items")
          .select("id, name, description, price, category_id, image_url")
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
            imageUrl: article.image_url || "",
          };
        });

        setArticles(liste);
      }

      setChargement(false);
    }

    chargerMenu();
  }, [router]);

  function viderFormulaire() {
    if (apercu.startsWith("blob:")) {
      URL.revokeObjectURL(apercu);
    }

    setArticleEnCours("");
    setNom("");
    setCategorie("");
    setPrix("");
    setDescription("");
    setImageActuelle("");
    setFichierImage(null);
    setApercu("");
    setRetirerImage(false);
    setCleFichier((valeur) => valeur + 1);
    setMessage("");
  }

  function preparerModification(article: Article) {
    setArticleEnCours(article.id);
    setNom(article.nom);
    setCategorie(article.categorieId);
    setPrix(String(article.prix));
    setDescription(article.description);
    setImageActuelle(article.imageUrl);
    setApercu(article.imageUrl);
    setFichierImage(null);
    setRetirerImage(false);
    setCleFichier((valeur) => valeur + 1);
    setMessage("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function choisirImage(e: React.ChangeEvent<HTMLInputElement>) {
    const fichier = e.target.files?.[0];
    if (!fichier) return;

    if (!fichier.type.startsWith("image/")) {
      setMessage("Le fichier choisi n'est pas une image.");
      return;
    }

    if (fichier.size > 15 * 1024 * 1024) {
      setMessage("Cette photo est trop lourde (15 Mo maximum).");
      return;
    }

    if (apercu.startsWith("blob:")) {
      URL.revokeObjectURL(apercu);
    }

    setMessage("");
    setFichierImage(fichier);
    setApercu(URL.createObjectURL(fichier));
    setRetirerImage(false);
  }

  function retirerPhoto() {
    if (apercu.startsWith("blob:")) {
      URL.revokeObjectURL(apercu);
    }

    setFichierImage(null);
    setApercu("");
    setRetirerImage(true);
    setCleFichier((valeur) => valeur + 1);
  }

  async function televerserImage(fichier: File): Promise<string> {
    const blob = await reduireImage(fichier);
    const chemin = `${restaurantId}/${crypto.randomUUID()}.jpg`;

    const { error } = await supabase.storage
      .from("plats")
      .upload(chemin, blob, {
        contentType: "image/jpeg",
        cacheControl: "31536000",
      });

    if (error) throw error;

    const { data } = supabase.storage.from("plats").getPublicUrl(chemin);
    return data.publicUrl;
  }

  async function supprimerImageStockee(url: string) {
    const morceaux = url.split("/plats/");
    if (morceaux.length < 2) return;

    await supabase.storage.from("plats").remove([morceaux[1]]);
  }

  async function modifierArticle(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!nom.trim() || !prix || Number(prix) <= 0 || !categorie) {
      setMessage("Veuillez remplir correctement tous les champs.");
      return;
    }

    setEnregistrement(true);

    let urlFinale: string | null = imageActuelle || null;

    try {
      if (fichierImage) {
        urlFinale = await televerserImage(fichierImage);
      } else if (retirerImage) {
        urlFinale = null;
      }

      const { error } = await supabase
        .from("menu_items")
        .update({
          name: nom.trim(),
          category_id: categorie,
          price: Number(prix),
          description: description.trim() || null,
          image_url: urlFinale,
        })
        .eq("id", articleEnCours)
        .eq("restaurant_id", restaurantId);

      if (error) {
        if (fichierImage && urlFinale) {
          await supprimerImageStockee(urlFinale);
        }
        throw error;
      }

      if (imageActuelle && urlFinale !== imageActuelle) {
        await supprimerImageStockee(imageActuelle);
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
                imageUrl: urlFinale || "",
              }
            : article
        )
      );

      viderFormulaire();
      setMessage("Article modifié avec succès !");
    } catch (erreur) {
      setMessage(
        "Erreur de modification : " +
          (erreur instanceof Error ? erreur.message : "inconnue")
      );
    } finally {
      setEnregistrement(false);
    }
  }

  async function supprimerArticle(id: string) {
    const confirmation = window.confirm(
      "Voulez-vous vraiment supprimer cet article ?"
    );

    if (!confirmation) return;

    const article = articles.find((element) => element.id === id);

    const { error } = await supabase
      .from("menu_items")
      .delete()
      .eq("id", id)
      .eq("restaurant_id", restaurantId);

    if (error) {
      setMessage("Erreur de suppression : " + error.message);
      return;
    }

    if (article?.imageUrl) {
      await supprimerImageStockee(article.imageUrl);
    }

    setArticles((anciens) =>
      anciens.filter((element) => element.id !== id)
    );

    setMessage("Article supprimé avec succès !");
  }

  if (chargement) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-[#9277B0] font-semibold">
          Chargement du menu...
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#453653]">
          Mon menu
        </h1>

        <p className="text-[#806F8A] mt-2 text-sm">
          Consultez et gérez les plats et boissons de votre restaurant.
        </p>
      </div>

      {articleEnCours && (
        <section className="max-w-3xl mb-8">
          <h2 className="text-2xl font-bold text-[#453653] mb-4">
            Modifier un article
          </h2>

          <form
            onSubmit={modifierArticle}
            className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6 space-y-4"
          >
            <div>
              <label className="block font-semibold text-[#453653] mb-2">
                Nom de l'article
              </label>
              <input
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                className="w-full border border-[#E3D8EE] bg-white rounded-xl p-3 outline-none focus:border-[#B69ACD]"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-[#453653] mb-2">
                Catégorie
              </label>
              <select
                value={categorie}
                onChange={(e) => setCategorie(e.target.value)}
                className="w-full border border-[#E3D8EE] bg-white rounded-xl p-3 outline-none focus:border-[#B69ACD]"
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
              <label className="block font-semibold text-[#453653] mb-2">
                Prix (FCFA)
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={prix}
                onChange={(e) => setPrix(e.target.value)}
                className="w-full border border-[#E3D8EE] bg-white rounded-xl p-3 outline-none focus:border-[#B69ACD]"
                required
              />
            </div>

            <div>
              <label className="block font-semibold text-[#453653] mb-2">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full border border-[#E3D8EE] bg-white rounded-xl p-3 outline-none focus:border-[#B69ACD]"
                rows={3}
              />
            </div>

            <div>
              <label className="block font-semibold text-[#453653] mb-2">
                Photo du plat
              </label>

              {apercu && (
                <img
                  src={apercu}
                  alt="Aperçu du plat"
                  className="w-40 h-40 object-cover rounded-2xl border border-[#EEE7F5] mb-3"
                />
              )}

              <div className="flex flex-wrap gap-3">
                <label className="cursor-pointer bg-[#F0E7F8] hover:bg-[#E9DDF8] text-[#805D9E] px-4 py-2.5 rounded-xl text-sm font-semibold transition">
                  {apercu ? "Changer la photo" : "Choisir une photo"}
                  <input
                    key={cleFichier}
                    type="file"
                    accept="image/*"
                    onChange={choisirImage}
                    className="hidden"
                  />
                </label>

                {apercu && (
                  <button
                    type="button"
                    onClick={retirerPhoto}
                    className="bg-[#F8E5F0] hover:bg-[#F2D3E4] text-[#A5567F] px-4 py-2.5 rounded-xl text-sm font-semibold transition"
                  >
                    Retirer la photo
                  </button>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={enregistrement || categories.length === 0}
              className="w-full bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white font-semibold rounded-xl py-3 shadow-sm hover:opacity-90 transition disabled:opacity-50"
            >
              {enregistrement
                ? "Enregistrement..."
                : "Enregistrer les modifications"}
            </button>

            <button
              type="button"
              onClick={viderFormulaire}
              className="w-full border border-[#E3D8EE] text-[#805D83] hover:bg-[#F8F1F7] rounded-xl py-3 transition"
            >
              Annuler la modification
            </button>
          </form>
        </section>
      )}

      <section className="max-w-4xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#453653]">
              Articles disponibles
            </h2>
            <p className="text-sm text-[#806F8A] mt-1">
              {articles.length} article(s) enregistré(s)
            </p>
          </div>

          <button
            type="button"
            onClick={() => router.push("/dashboard/menu/ajouter")}
            className="bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white font-semibold rounded-xl px-5 py-3 shadow-sm hover:opacity-90 transition"
          >
            + Ajouter un plat
          </button>
        </div>

        {message && (
          <p className="text-center text-sm bg-[#F7F0FA] text-[#805D9E] rounded-xl p-3 mb-5">
            {message}
          </p>
        )}

        <div className="space-y-4">
          {articles.map((article) => (
            <div
              key={article.id}
              className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-5"
            >
              <div className="flex flex-col sm:flex-row gap-4">
                {article.imageUrl ? (
                  <img
                    src={article.imageUrl}
                    alt={article.nom}
                    className="w-24 h-24 object-cover rounded-2xl shrink-0"
                  />
                ) : (
                  <div className="w-24 h-24 rounded-2xl bg-[#F7F0FA] flex items-center justify-center shrink-0">
                    <span className="text-3xl">🍽️</span>
                  </div>
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-[#453653] text-lg">
                        {article.nom}
                      </h3>
                      <p className="text-sm text-[#9277B0] font-medium">
                        {article.categorie}
                      </p>
                    </div>

                    <p className="font-bold text-[#805D9E] whitespace-nowrap">
                      {article.prix.toLocaleString("fr-FR")} FCFA
                    </p>
                  </div>

                  {article.description && (
                    <p className="text-gray-600 text-sm mt-2">
                      {article.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => preparerModification(article)}
                  className="flex-1 bg-[#F0E7F8] hover:bg-[#E9DDF8] text-[#805D9E] rounded-xl py-2.5 text-sm font-semibold transition"
                >
                  Modifier
                </button>

                <button
                  type="button"
                  onClick={() => supprimerArticle(article.id)}
                  className="flex-1 bg-[#F8E5F0] hover:bg-[#F2D3E4] text-[#A5567F] rounded-xl py-2.5 text-sm font-semibold transition"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}

          {articles.length === 0 && (
            <div className="text-center bg-white/85 rounded-3xl p-8 border border-[#EEE7F5]">
              <p className="text-4xl mb-3">🍽️</p>
              <h3 className="font-bold text-[#453653]">
                Votre menu est encore vide
              </h3>
              <p className="text-gray-500 text-sm mt-2 mb-5">
                Ajoutez votre premier plat ou votre première boisson.
              </p>
              <button
                type="button"
                onClick={() => router.push("/dashboard/menu/ajouter")}
                className="bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white font-semibold rounded-xl px-5 py-3"
              >
                + Ajouter un plat
              </button>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
