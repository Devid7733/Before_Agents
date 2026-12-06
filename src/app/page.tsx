import { Configurator } from "@/components/Configurator";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6 lg:py-12">
      <header className="flex max-w-2xl flex-col gap-2">
        <h1 className="text-3xl font-semibold tracking-tight">Gatekeeper Prompt Builder</h1>
        <p className="text-foreground/70">
          Pick your project structure and agent setup. The <code className="font-mono text-[0.9em]">GATEKEEPER_PROMPT.md</code>{" "}
          preview updates as you go.
        </p>
      </header>
      <Configurator />
    </main>
  );
}
