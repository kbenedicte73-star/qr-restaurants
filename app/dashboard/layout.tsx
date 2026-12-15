"use client";

import { useRouter, usePathname } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { navigation } from "@/lib/navigation";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();

  async function deconnecter() {
    await supabase.auth.signOut();
    router.replace("/connexion");
  }

  function estActif(lien: string) {
    return pathname === lien || pathname.startsWith(lien + "/");
  }

  return (
    <main
      className="min-h-screen text-[#332B3D] bg-cover bg-center bg-fixed"
      style={{
        backgroundImage:
          "linear-gradient(rgba(248,245,252,0.78), rgba(248,245,252,0.88)), url('/images/fond-qr-resto.jpg')",
      }}
    >
      {/* EN-TÊTE */}
      <header className="h-[76px] bg-white/85 backdrop-blur-xl border-b border-[#EEE7F5]/80 flex items-center justify-between px-5 md:px-8 sticky top-0 z-30">
        <button
          onClick={() => router.push("/dashboard")}
          className="flex items-center gap-3 text-left"
        >
          <div className="bg-gradient-to-br from-[#B69ACD] to-[#D6A9C4] text-white font-bold text-xl rounded-2xl px-3 py-2 shadow-sm">
            QR
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">QR Resto</h1>
            <p className="text-xs text-gray-400">Espace restaurateur</p>
          </div>
        </button>

        <button
          onClick={deconnecter}
          className="bg-[#F8F1F7]/90 hover:bg-[#F2DDE5] text-[#805D83] px-4 py-2.5 rounded-xl text-sm font-semibold transition"
        >
          Déconnexion
        </button>
      </header>

      <div className="flex min-h-[calc(100vh-76px)]">
        {/* MENU LATÉRAL ORDINATEUR */}
        <aside className="hidden md:flex w-[255px] bg-white/80 backdrop-blur-xl border-r border-[#EEE7F5]/80 flex-col p-5 shrink-0">
          <p className="text-xs font-bold tracking-widest text-[#A18BB5] mb-5 px-3">
            MENU PRINCIPAL
          </p>

          <button
            onClick={() => router.push("/dashboard")}
            className={`flex items-center gap-3 p-3 rounded-2xl mb-2 text-left transition ${
              pathname === "/dashboard"
                ? "bg-[#F0E7F8] text-[#805D9E] font-bold"
                : "text-gray-600 hover:bg-[#FAF7FC]"
            }`}
          >
            <span className="text-xl">🏠</span>
            <span className="text-sm">Tableau de bord</span>
          </button>

          {navigation.map((item) => (
            <button
              key={item.lien}
              onClick={() => router.push(item.lien)}
              className={`flex items-center gap-3 p-3 rounded-2xl mb-2 text-left transition ${
                estActif(item.lien)
                  ? "bg-[#F0E7F8] text-[#805D9E] font-bold"
                  : "text-gray-600 hover:bg-[#FAF7FC]"
              }`}
            >
              <span className="text-xl">{item.icone}</span>
              <span className="text-sm">{item.nom}</span>
            </button>
          ))}

          <div className="mt-auto bg-gradient-to-br from-[#F0E7F8]/95 to-[#F8E5F0]/95 rounded-2xl p-4">
            <p className="font-bold text-sm text-[#705D7D]">QR Resto 💜</p>
            <p className="text-xs text-[#806F8A] mt-2 leading-relaxed">
              Votre restaurant, une expérience digitale plus simple.
            </p>
          </div>
        </aside>

        {/* CONTENU DES PAGES */}
        <section className="flex-1 min-w-0 px-5 md:px-8 lg:px-10 py-8 md:py-10 pb-28 md:pb-10">
          <div className="max-w-7xl mx-auto">{children}</div>
        </section>
      </div>

      {/* NAVIGATION MOBILE */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 backdrop-blur-xl border-t border-[#EEE7F5] px-2 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <div className="grid grid-cols-4 gap-1">
          {navigation.map((item) => (
            <button
              key={item.lien}
              onClick={() => router.push(item.lien)}
              className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl transition ${
                estActif(item.lien)
                  ? "text-[#9277B0] bg-[#F7F0FA] font-bold"
                  : "text-gray-500"
              }`}
            >
              <span className="text-xl">{item.icone}</span>
              <span className="text-[10px] font-semibold">{item.nom}</span>
            </button>
          ))}
        </div>
      </nav>
    </main>
  );
}