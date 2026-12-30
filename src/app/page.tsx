import { About } from "@/components/About";
import { Backdrop } from "@/components/Backdrop";
import { Contact } from "@/components/Contact";
import { Education } from "@/components/Education";
import { Experience } from "@/components/Experience";
import { Footer } from "@/components/Footer";
import { Football } from "@/components/Football";
import { Hero } from "@/components/Hero";
import { Nav } from "@/components/Nav";
import { Projects } from "@/components/Projects";
import { ScrollStage } from "@/components/ScrollStage";
import { Skills } from "@/components/Skills";

export default function Page() {
  return (
    <>
      <a className="skip" href="#about">Skip to content</a>
      <Backdrop />
      <Nav />
      <main>
        <Hero />
        <About />
        <Experience />
        <Projects />
        <Skills />
        <Education />
        <Contact />
        <Football />
      </main>
      <Footer />
      <ScrollStage />
    </>
  );
}
