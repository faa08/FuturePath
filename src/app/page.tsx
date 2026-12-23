import HeroBanner from "@/components/HeroBanner";
import LandingSections from "@/components/LandingSections";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-fp-ivory">
      <HeroBanner />
      <LandingSections />
    </main>
  );
}
