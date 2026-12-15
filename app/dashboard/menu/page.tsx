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
  const [nom, setNom] = useState("");
  const [categorie, setCategorie] = useState("");
  const [prix, setPrix] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);
  const [restaurantId, setRestaurantId] = useState("");
  const [articleEnCours, setArticleEnCours] = useState("");

  const [fichierImage, setFichierImage] = useState<File | null>(null);
  const [apercu, setApercu] = useState("");
  const [imageActuelle, setImageActuelle] = useState("");
  const [retirerImage, setRetirerImage] = useState(false);
  const [cleFichier, setCleFichier] = useState(0);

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
    setNom("");
    setPrix("");
    setDescription("");
    setArticleEnCours("");
    setMessage("");
    setFichierImage(null);
    setApercu("");
    setImageActuelle("");
    setRetirerImage(false);
    setCleFichier((valeur) => valeur + 1);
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

    setMessage("");
    setFichierImage(fichier);
    setApercu(URL.createObjectURL(fichier));
    setRetirerImage(false);
  }

  function retirerPhoto() {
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

    let urlImage: string | null = null;

    if (fichierImage) {
      try {
        urlImage = await televerserImage(fichierImage);
      } catch (erreur) {
        setMessage(
          "Erreur d'envoi de la photo : " +
            (erreur instanceof Error ? erreur.message : "inconnue")
        );
        setEnregistrement(false);
        return;
      }
    }

    const { data, error } = await supabase
      .from("menu_items")
      .insert({
        restaurant_id: restaurantId,
        category_id: categorie,
        name: nom.trim(),
        description: description.trim() || null,
        price: Number(prix),
        available: true,
        image_url: urlImage,
      })
      .select("id, name, description, price, category_id, image_url")
      .single();

    if (error) {
      if (urlImage) await supprimerImageStockee(urlImage);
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
      imageUrl: data.image_url || "",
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
    setImageActuelle(article.imageUrl);
    setApercu(article.imageUrl);
    setFichierImage(null);
    setRetirerImage(false);
    setCleFichier((valeur) => valeur + 1);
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

    let urlFinale: string | null = imageActuelle || null;

    if (fichierImage) {
      try {
        urlFinale = await televerserImage(fichierImage);
      } catch (erreur) {
        setMessage(
          "Erreur d'envoi de la photo : " +
            (erreur instanceof Error ? erreur.message : "inconnue")
        );
        setEnregistrement(false);
        return;
      }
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
      if (fichierImage && urlFinale) await supprimerImageStockee(urlFinale);
      setMessage("Erreur de modification : " + error.message);
      setEnregistrement(false);
      return;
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
    setEnregistrement(false);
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
          Gestion de mon menu
        </h1>

        <p className="text-[#806F8A] mt-2 text-sm">
          Ajoutez, modifiez ou supprimez les plats et boissons de votre
          restaurant.
        </p>
      </div>

      <section className="max-w-3xl">
        <h2 className="text-2xl font-bold text-[#453653] mb-4">
          {articleEnCours ? "Modifier un article" : "Ajouter un article"}
        </h2>

        <form
          onSubmit={articleEnCours ? modifierArticle : ajouterArticle}
          className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6 space-y-4"
        >
          <div>
            <label className="block font-semibold text-[#453653] mb-2">
              Nom de l&apos;article
            </label>
            <input
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="w-full border border-[#E3D8EE] bg-white rounded-xl p-3 outline-none focus:border-[#B69ACD]"
              placeholder="Exemple : Poulet braisé"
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
              placeholder="Exemple : 3000"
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
              placeholder="Décrivez votre plat..."
              rows={3}
            />
          </div>

          <div>
            <label className="block font-semibold text-[#453653] mb-2">
              Photo du plat (facultatif)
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

            <p className="text-xs text-gray-500 mt-2">
              Depuis la galerie ou l&apos;appareil photo. La photo est réduite
              automatiquement.
            </p>
          </div>

          <button
            type="submit"
            disabled={enregistrement || categories.length === 0}
            className="w-full bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white font-semibold rounded-xl py-3 shadow-sm hover:opacity-90 transition disabled:opacity-50"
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
              className="w-full border border-[#E3D8EE] text-[#805D83] hover:bg-[#F8F1F7] rounded-xl py-3 transition"
            >
              Annuler la modification
            </button>
          )}

          {message && (
            <p className="text-center text-sm bg-[#F7F0FA] text-[#805D9E] rounded-xl p-3">
              {message}
            </p>
          )}
        </form>

        <h2 className="text-2xl font-bold text-[#453653] mt-10 mb-4">
          Mes articles ({articles.length})
        </h2>

        <div className="space-y-4">
          {articles.map((article) => (
            <div
              key={article.id}
              className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-5"
            >
              <div className="flex gap-4">
                {article.imageUrl && (
                  <img
                    src={article.imageUrl}
                    alt={article.nom}
                    className="w-20 h-20 object-cover rounded-2xl shrink-0"
                  />
                )}

                <div className="flex-1 min-w-0">
                  <div className="flex justify-between gap-4">
                    <div>
                      <h3 className="font-bold text-[#453653]">
                        {article.nom}
                      </h3>
                      <p className="text-sm text-[#9277B0] font-medium">
                        {article.categorie}
                      </p>
                      <p className="text-gray-600 text-sm mt-2">
                        {article.description}
                      </p>
                    </div>

                    <p className="font-bold text-[#805D9E] whitespace-nowrap">
                      {article.prix.toLocaleString("fr-FR")} FCFA
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => preparerModification(article)}
                  className="flex-1 bg-[#F0E7F8] hover:bg-[#E9DDF8] text-[#805D9E] rounded-xl py-2 text-sm font-semibold transition"
                >
                  Modifier
                </button>

                <button
                  type="button"
                  onClick={() => supprimerArticle(article.id)}
                  className="flex-1 bg-[#F8E5F0] hover:bg-[#F2D3E4] text-[#A5567F] rounded-xl py-2 text-sm font-semibold transition"
                >
                  Supprimer
                </button>
              </div>
            </div>
          ))}

          {articles.length === 0 && (
            <p className="text-gray-500 text-center bg-white/85 rounded-3xl p-6">
              Aucun article ajouté pour le moment.
            </p>
          )}
        </div>
      </section>
    </>
  );
}