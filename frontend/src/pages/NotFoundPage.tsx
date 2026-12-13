import { Footer } from "@/components/layout/Footer";
import { Navbar } from "@/components/layout/Navbar";
import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";

export default function NotFoundPage() {
  return (
    <>
      <Navbar />
      <main>
        <Container className="py-28 text-center">
          <p className="inline-block rounded-full bg-slate-200 px-3 py-1 text-sm font-medium text-slate-700">404</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900">Page not found</h1>
          <p className="mx-auto mt-3 max-w-md text-slate-600">
            That address does not exist. Check the link or head back to the home page.
          </p>
          <div className="mt-8">
            <Button to="/" variant="secondary">
              Back to home
            </Button>
          </div>
        </Container>
      </main>
      <Footer />
    </>
  );
}
