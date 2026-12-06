import { Configurator } from "@/components/Configurator";
import { ContactSection } from "@/components/ContactSection";

export default function Home() {
  // Full width: each section sets its own background and content width.
  // Contact sits outside the two-step Configurator, so it is there on the setup and prompt steps alike.
  return (
    <main className="flex flex-1 flex-col">
      <Configurator />
      <ContactSection />
    </main>
  );
}
