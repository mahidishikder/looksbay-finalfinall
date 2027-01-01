import type { Metadata } from "next";
import BlogList from "./components/blog-list";
import { NewsletterCTA } from "@/app/shared/components/site-components";

export const metadata: Metadata = {
  title: "Blog — Web Design, Squarespace, SEO & Development Guides",
  description:
    "Actionable guides, custom code tips, SEO checklists, and web agency insights from MD Mahidi Hasan and the Looksbay Studio team.",
  alternates: {
    canonical: "/blog",
  },
};

export default function BlogPage() {
  return (
    <div className="min-h-screen bg-white">
      <BlogList />
      <NewsletterCTA />
    </div>
  );
}
