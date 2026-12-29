import { Suspense } from "react";
import paesData from "../data/paes.json";
import PaeBuscador, { type PaeRecord } from "../components/PaeBuscador";
import { crearSupabaseSSR } from "../lib/supabase-ssr-server";
import { verificarPremium, type EstadoPremium } from "../lib/verificar-premium";

export const instant = false;

export default async function Home() {
  let estadoPremium: EstadoPremium = {
    esPremium: false,
    plan: null,
    vence: null,
  };

  try {
    const supabase = await crearSupabaseSSR();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user?.id) {
      estadoPremium = await verificarPremium(user.id);
    }
  } catch (err) {
    console.error("No se pudo verificar el estado Premium en servidor:", err);
  }

  return (
    <Suspense fallback={null}>
      <PaeBuscador
        paes={paesData as PaeRecord[]}
        estadoPremium={estadoPremium}
      />
    </Suspense>
  );
}
