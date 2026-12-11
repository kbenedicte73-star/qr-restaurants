"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeCanvas } from "qrcode.react";
import { supabase } from "@/lib/supabase";

export default function QRCodePage() {
  const router = useRouter();

  const [restaurantId, setRestaurantId] = useState("");
  const [nomRestaurant, setNomRestaurant] = useState("");
  const [chargement, setChargement] = useState(true);
  const [message, setMessage] = useState("");
  const [origine, setOrigine] = useState("");

  useEffect(() => {
    setOrigine(window.location.origin);

    async function chargerRestaurant() {
      try {
        const { data: { user }, error: erreurUtilisateur } =
          await supabase.auth.getUser();

        if (erreurUtilisateur || !user) {
          router.replace("/connexion");
          return;
        }

        const { data, error } = await supabase
          .from("restaurants")
          .select("id, name")
          .eq("owner_id", user.id)
          .single();

        console.log("Restaurant :", data);
        console.log("Erreur :", error);

        if (error || !data) {
          setMessage(
            error?.message || "Impossible de retrouver votre restaurant."
          );
          setChargement(false);
          return;
        }

        setRestaurantId(data.id);
        setNomRestaurant(data.name);
      } catch (erreur) {
        console.error("Erreur inattendue :", erreur);
        setMessage("Une erreur est survenue pendant le chargement.");
      } finally {
        setChargement(false);
      }
    }

    chargerRestaurant();
  }, [router]);

  const lienMenu = restaurantId && origine
    ? `${origine}/menu/${restaurantId}`
    : "";

  function telechargerQRCode() {
    const canvas = document.querySelector(
      "#qr-restaurant canvas"
    ) as HTMLCanvasElement | null;

    if (!canvas) {
      setMessage("Le QR Code n'est pas encore disponible.");
      return;
    }

    const lien = document.createElement("a");
    lien.download = "qr-code-restaurant.png";
    lien.href = canvas.toDataURL("image/png");
    lien.click();
  }

  if (chargement) {
    return (
      <p className="p-10 text-center">Chargement...</p>
    );
  }

  return (
    <main className="min-h-screen bg-orange-50 p-6">
      <div className="max-w-3xl mx-auto bg-white rounded-xl shadow p-8">
        <h1 className="text-3xl font-bold text-orange-600">
          Mon QR Code
        </h1>

        {restaurantId ? (
          <>
            <h2 className="text-xl font-bold mt-6 text-gray-800">
              {nomRestaurant}
            </h2>

            <p className="text-gray-600 mt-3">
              Scannez ce QR Code pour accéder directement au menu de votre restaurant.
            </p>

            <div
              id="qr-restaurant"
              className="flex justify-center mt-8 p-4"
            >
              <QRCodeCanvas
                value={lienMenu}
                size={250}
                level="H"
                includeMargin
              />
            </div>

            <button
              onClick={telechargerQRCode}
              className="block mx-auto mt-6 bg-orange-600 text-white px-6 py-3 rounded-lg font-semibold"
            >
              Télécharger mon QR Code
            </button>

            <p className="text-sm text-gray-500 mt-6 break-all text-center">
              Adresse du menu : {lienMenu}
            </p>
          </>
        ) : (
          <p className="text-red-600 mt-6">
            {message || "Impossible de retrouver votre restaurant."}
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
