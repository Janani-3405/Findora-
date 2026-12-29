import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import CommunityStats from "../components/CommunityStats";
import SearchSection from "../components/SearchSection";
import LatestItems from "../components/LatestItems";
import HowItWorks from "../components/HowItWorks";
import WhyChooseUs from "../components/WhyChooseUs";
import Footer from "../components/Footer";

function Home() {
  return (
    <>
      <Navbar />
      <Hero />
      <CommunityStats />
      <SearchSection />
      <LatestItems />
      <HowItWorks />
      <WhyChooseUs />
      <Footer />
    </>
  );
}

export default Home;
