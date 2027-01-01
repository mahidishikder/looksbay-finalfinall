import {
  AgencySection,
  BlogSection,
  ContactSection,
  FAQSection,
  FeaturedProjectSection,
  HeroSection,
  IntroBenefitsSection,
  PackagesSection,
  PlatformsStrip,
  PortfolioProjectsSection,
  ServicesSection,
  SquarespaceTemplatesSection,
  TestimonialsSection,
} from "./components";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <PlatformsStrip />
      <IntroBenefitsSection />
      <ServicesSection />
      <PortfolioProjectsSection />
      <PackagesSection />
      <FeaturedProjectSection />
      <SquarespaceTemplatesSection />
      <AgencySection />
      <FAQSection />
      <TestimonialsSection />
      <BlogSection />
      <ContactSection />
    </>
  );
}
