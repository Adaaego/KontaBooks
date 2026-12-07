import { Badge } from "./components/ui/Badge";


export default function App() {
  return (
    <main className="min-h-screen bg-background p-8">
      <div className="mx-auto max-w-3xl space-y-8">

        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Badge components
          </h1>

          <p className="mt-1 text-muted-foreground">
            KontaBooks design system
          </p>
        </div>

        {/* Preview the available badge variants */}
        <section className="space-y-4 rounded-card border bg-card p-6 shadow-card">
          <h2 className="font-semibold">
            Badge variants
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <Badge>Default</Badge>
            <Badge variant="secondary">Secondary</Badge>
            <Badge variant="outline">Outline</Badge>
            <Badge variant="ghost">Ghost</Badge>
            <Badge variant="link">Link</Badge>
            <Badge variant="success">Success</Badge>
            <Badge variant="warning">Warning</Badge>
            <Badge variant="destructive">Destructive</Badge>
            <Badge variant="info">Information</Badge>
            <Badge variant="neutral">Neutral</Badge>
          </div>
        </section>

        {/* Preview the available badge sizes */}
        <section className="space-y-4 rounded-card border bg-card p-6 shadow-card">
          <h2 className="font-semibold">
            Badge sizes
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <Badge size="sm">Small</Badge>
            <Badge size="md">Medium</Badge>
            <Badge size="lg">Large</Badge>
          </div>
        </section>

      </div>
    </main>
  );
}