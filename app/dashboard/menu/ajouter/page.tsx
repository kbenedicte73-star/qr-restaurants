
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type Categorie = {
  id: string;
  name: string;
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

export default function AjouterArticlePage() {
  const router = useRouter();

  const [categories, setCategories] = useState<Categorie[]>([]);
  const [restaurantId, setRestaurantId] = useState("");
  const [nom, setNom] = useState("");
  const [categorie, setCategorie] = useState("");
  const [prix, setPrix] = useState("");
  const [description, setDescription] = useState("");
  const [fichierImage, setFichierImage] = useState<File | null>(null);
  const [apercu, setApercu] = useState("");
  const [message, setMessage] = useState("");
  const [chargement, setChargement] = useState(true);
  const [enregistrement, setEnregistrement] = useState(false);

  useEffect(() => {
    async function chargerDonnees() {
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

      const { data: categoriesRecues, error } = await supabase
        .from("categories")
        .select("id, name")
        .eq("restaurant_id", restaurant.id)
        .order("name");

      if (error) {
        setMessage("Erreur catégories : " + error.message);
      } else {
        setCategories(categoriesRecues || []);

        const categoriePlat = categoriesRecues?.find(
          (cat) => cat.name.toLowerCase() === "plat"
        );

        setCategorie(categoriePlat?.id || categoriesRecues?.[0]?.id || "");
      }

      setChargement(false);
    }

    chargerDonnees();
  }, [router]);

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

    if (apercu) URL.revokeObjectURL(apercu);

    setFichierImage(fichier);
    setApercu(URL.createObjectURL(fichier));
    setMessage("");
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

    try {
      if (fichierImage) {
        urlImage = await televerserImage(fichierImage);
      }

      const { error } = await supabase.from("menu_items").insert({
        restaurant_id: restaurantId,
        category_id: categorie,
        name: nom.trim(),
        description: description.trim() || null,
        price: Number(prix),
        available: true,
        image_url: urlImage,
      });

      if (error) {
        if (urlImage) {
          const morceaux = urlImage.split("/plats/");
          if (morceaux.length > 1) {
            await supabase.storage.from("plats").remove([morceaux[1]]);
          }
        }
        throw error;
      }

      if (apercu) URL.revokeObjectURL(apercu);

      router.push("/dashboard/menu");
      router.refresh();
    } catch (erreur) {
      setMessage(
        "Erreur : " +
          (erreur instanceof Error ? erreur.message : "Une erreur est survenue.")
      );
    } finally {
      setEnregistrement(false);
    }
  }

  if (chargement) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-[#9277B0] font-semibold">
          Chargement...
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <div className="mb-8">
        <button
          type="button"
          onClick={() => router.push("/dashboard/menu")}
          className="text-[#805D9E] font-semibold text-sm mb-4"
        >
          ← Retour à mon menu
        </button>

        <h1 className="text-3xl font-bold text-[#453653]">
          Ajouter un plat
        </h1>

        <p className="text-[#806F8A] mt-2 text-sm">
          Enregistrez un nouveau plat ou une nouvelle boisson dans votre menu.
        </p>
      </div>

      <form
        onSubmit={ajouterArticle}
        className="bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6 space-y-5"
      >
        <div>
          <label className="block font-semibold text-[#453653] mb-2">
            Nom de l'article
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

          {categories.length === 0 && (
            <p className="text-sm text-red-600 mt-2">
              Aucune catégorie disponible. Ajoutez d'abord une catégorie.
            </p>
          )}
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

          <label className="inline-block cursor-pointer bg-[#F0E7F8] hover:bg-[#E9DDF8] text-[#805D9E] px-4 py-2.5 rounded-xl text-sm font-semibold transition">
            {apercu ? "Changer la photo" : "Choisir une photo"}
            <input
              type="file"
              accept="image/*"
              onChange={choisirImage}
              className="hidden"
            />
          </label>

          <p className="text-xs text-gray-500 mt-2">
            Choisissez une photo depuis votre ordinateur ou votre téléphone.
            Elle sera automatiquement réduite.
          </p>
        </div>

        <button
          type="submit"
          disabled={enregistrement || categories.length === 0}
          className="w-full bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white font-semibold rounded-xl py-3 shadow-sm hover:opacity-90 transition disabled:opacity-50"
        >
          {enregistrement ? "Enregistrement..." : "Ajouter au menu"}
        </button>

        {message && (
          <p className="text-center text-sm bg-[#F7F0FA] text-[#805D9E] rounded-xl p-3">
            {message}
          </p>
        )}
      </form>
    </div>
  );
}
