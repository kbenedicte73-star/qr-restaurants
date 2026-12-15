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
      <div className="min-h-[50vh] flex items-center justify-center">
        <p className="text-[#9277B0] font-semibold">
          Chargement de votre QR Code...
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-[#453653]">Mon QR Code</h1>

        <p className="text-[#806F8A] mt-2 text-sm">
          Le code que vos clients scannent pour ouvrir votre menu.
        </p>
      </div>

      <div className="max-w-2xl bg-white/85 backdrop-blur-lg rounded-3xl border border-white/80 shadow-sm p-6 md:p-8">
        {restaurantId ? (
          <>
            <h2 className="text-xl font-bold text-[#453653] text-center">
              {nomRestaurant}
            </h2>

            <p className="text-gray-600 mt-3 text-sm text-center">
              Scannez ce QR Code pour accéder directement au menu de votre
              restaurant.
            </p>

            <div
              id="qr-restaurant"
              className="flex justify-center mt-6 p-4 bg-gradient-to-br from-[#F0E7F8] to-[#F8E5F0] rounded-2xl"
            >
              <div className="bg-white rounded-xl p-2">
                <QRCodeCanvas
                  value={lienMenu}
                  size={250}
                  level="H"
                  includeMargin
                />
              </div>
            </div>

            <button
              onClick={telechargerQRCode}
              className="block mx-auto mt-6 bg-gradient-to-r from-[#B69ACD] to-[#D6A9C4] text-white px-6 py-3 rounded-xl font-semibold shadow-sm hover:opacity-90 transition"
            >
              Télécharger mon QR Code
            </button>

            {message && (
              <p className="mt-4 bg-[#F7F0FA] text-[#805D9E] rounded-xl p-4 text-sm text-center">
                {message}
              </p>
            )}

            <p className="text-xs text-gray-500 mt-6 break-all text-center">
              Adresse du menu : {lienMenu}
            </p>
          </>
        ) : (
          <p className="bg-red-50 text-red-600 rounded-xl p-4 text-sm">
            {message || "Impossible de retrouver votre restaurant."}
          </p>
        )}
      </div>
    </>
  );
}