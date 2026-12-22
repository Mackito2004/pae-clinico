import paesData from "../data/paes.json";
import PaeBuscador, { type PaeRecord } from "../components/PaeBuscador";

export default function Home() {
  return <PaeBuscador paes={paesData as PaeRecord[]} />;
}