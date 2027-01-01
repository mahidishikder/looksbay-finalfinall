export const STUDIO_CONTACT = {
  name: "Looksbay Studio",
  founderName: "MD Mahidi Hasan",
  founderRole: "Founder & Lead Web Developer",
  founderExperience: "4+ Years",
  projectsCompleted: "700+",
  clientSatisfaction: "100%",
  tagline: "Full-Service Web Agency & Digital Engineering Studio",
  email: "helplooksbay@gmail.com",
  whatsappNumber: "8801348997946",
  whatsappDisplay: "+880 1348-997946",
  calendlyUrl: "https://calendly.com/looksbay",
  instagramUrl: "https://www.instagram.com/looksbay",
  facebookUrl: "https://www.facebook.com/share/1FtjoBsNXu/?mibextid=wwXIfr",
  linkedinUrl: "https://www.linkedin.com/company/looksbay",
  responseTime: "Within 4 business hours",
} as const;

export function getWhatsAppUrl(message?: string): string {
  const defaultMessage =
    "Hi Looksbay Studio! I would like to discuss a website or development project.";
  const text = encodeURIComponent(message || defaultMessage);
  return `https://wa.me/${STUDIO_CONTACT.whatsappNumber}?text=${text}`;
}

export function getEmailUrl(subject?: string, body?: string): string {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const query = params.toString();
  return `mailto:${STUDIO_CONTACT.email}${query ? `?${query}` : ""}`;
}
