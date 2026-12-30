import type { Metadata, Viewport } from "next";
import { Saira, Schibsted_Grotesk } from "next/font/google";
import { profile } from "@/data/profile";
import "./globals.css";

const display = Saira({ subsets: ["latin"], axes: ["wdth"], variable: "--font-display", display: "swap" });
const body = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-body", display: "swap" });

const title = "Ramiz Raja | Software Engineer, AI and Healthcare";
const description =
  "Ramiz Raja is a software engineer at CareCloud building generative AI, NLP and machine learning for healthcare. Projects, experience and CV.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title,
  description,
  authors: [{ name: profile.fullName }],
  openGraph: { title, description, type: "profile", images: [{ url: "/img/share.jpg", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#070b28", width: "device-width", initialScale: 1 };

const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: profile.fullName,
  alternateName: profile.name,
  jobTitle: "Software Engineer",
  worksFor: { "@type": "Organization", name: "CareCloud, Inc." },
  alumniOf: { "@type": "CollegeOrUniversity", name: "SZABIST University, Islamabad" },
  address: { "@type": "PostalAddress", addressLocality: "Bagh", addressCountry: "PK" },
  sameAs: [profile.linkedin, profile.github].filter(Boolean),
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
        {children}
      </body>
    </html>
  );
}
