import HeroSection from "../components/Home/HeroSection";
import CoreFeaturesSection from "../components/Home/CoreFeaturesSection";
import CodingPortfolio from "../components/Home/CodingPortfolio";
import PrepSimplifier from "../components/Home/PrepSimplifier";
import DemoVideoSection from "../components/Home/DemoVideoSection";
import FAQ from "../components/Home/FAQ";

// Layout renders the site Footer, so it is intentionally not rendered here.
function LandingPage() {
    return (
        <div className="w-full overflow-x-hidden">
            <HeroSection />
            <CoreFeaturesSection />
            <CodingPortfolio />
            <PrepSimplifier />
            <DemoVideoSection />
            <FAQ />
        </div>
    );
}

export default LandingPage;
