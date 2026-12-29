import { Suspense } from "react";
import paesData from "../data/paes.json";
import PaeBuscador, { type PaeRecord } from "../components/PaeBuscador";
import { crearSupabaseSSR } from "../lib/supabase-ssr-server";
import { verificarPremium, type EstadoPremium } from "../lib/verificar-premium";

export const instant = false;

const PAES_GRATUITOS = new Set(["PAE-001", "PAE-002", "PAE-003"]);

async function ContenidoPrincipal() {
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
    const digest = (err as { digest?: string })?.digest;
    if (digest === "HANGING_PROMISE_REJECTION") {
      throw err;
    }
    console.error("No se pudo verificar el estado Premium en servidor:", err);
  }

  const todosLosPaes = paesData as PaeRecord[];

  const paesParaCliente: PaeRecord[] = estadoPremium.esPremium
    ? todosLosPaes
    : todosLosPaes.map((pae) =>
        PAES_GRATUITOS.has(pae.id)
          ? pae
          : {
              ...pae,
              signosVitales: "Disponible en el plan Premium.",
              diagnosticosMedicos: [],
              diagnosticos: [],
            }
      );

  return (
    <PaeBuscador paes={paesParaCliente} estadoPremium={estadoPremium} />
  );
}

export default function Home() {
  return (
    <Suspense fallback={null}>
      <ContenidoPrincipal />
    </Suspense>
  );
}
