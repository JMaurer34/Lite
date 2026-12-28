import Header from '@/components/Header';
import Hero from '@/components/Hero';
import Stats from '@/components/Stats';
import StorySections from '@/components/StorySections';
import { FeaturesOutro } from '@/components/Features';
import AskSection from '@/components/AskSection';
import BoomerangVideoBg from '@/components/BoomerangVideoBg';
import GhostOrbSection from '@/components/GhostOrbSection';
import Footer from '@/components/Footer';
import { useAppear } from '@/hooks/useAppear';
import { useOpticalSizePin } from '@/hooks/useOpticalSizePin';

export default function App() {
  const rootRef = useAppear();
  useOpticalSizePin();

  return (
    <div ref={rootRef}>
      <BoomerangVideoBg />
      <div className="page">
        <Header />
        <Hero />
        <Stats />
      </div>
      <StorySections />
      <GhostOrbSection />
      <div className="dark-closing">
        <AskSection />
        <FeaturesOutro />
        <Footer />
      </div>
    </div>
  );
}
