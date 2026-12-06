import { Configurator } from "@/components/Configurator";

export default function Home() {
  // Full width: each section sets its own background and content width.
  return (
    <main className="flex flex-1 flex-col">
      <Configurator />
    </main>
  );
}
