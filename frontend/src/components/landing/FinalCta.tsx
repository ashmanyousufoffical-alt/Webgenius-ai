import { IS_STATIC } from "@/static/mode";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export function FinalCta() {
  return (
    <section className="pb-20">
      <Container>
        <div className="rounded-3xl bg-gradient-to-br from-brand-600 to-brand-700 px-6 py-14 text-center shadow-lg sm:px-12">
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Ready to build your website?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            Describe it, generate it, edit it, export it.
          </p>
          <div className="mt-8">
            <Button to={IS_STATIC ? "/dashboard" : "/register"} size="lg" variant="secondary">
              Start Building Free
            </Button>
          </div>
        </div>
      </Container>
    </section>
  );
}
