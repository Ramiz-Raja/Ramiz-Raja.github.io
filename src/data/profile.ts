/**
 * Every professional fact on the site lives here and comes from the CV
 * (public/cv/Ramiz-Raja-Raees-CV.pdf). Update both together.
 */

export const profile = {
  name: "Ramiz Raja",
  fullName: "Ramiz Raja Raees",
  roles: ["Software Engineer at CareCloud", "AI Enthusiast", "Football Fan"],
  tagline:
    "Building intelligent solutions. Driven by curiosity. Inspired by the beautiful game.",
  location: "Bagh, Pakistan",
  email: "raja.ramiz.mukhtar6@gmail.com",
  linkedin: "https://linkedin.com/in/ramiz-raja-raees",
  /** Not on the CV. Add the URL and the link appears in the contact section. */
  github: "",
  cv: "/cv/Ramiz-Raja-Raees-CV.pdf",
  languages: [
    ["Khowar", "Native"],
    ["Urdu", "Fluent"],
    ["English", "Fluent"],
    ["Pashto", "Conversational"],
  ],
} as const;

export const nav = [
  { id: "about", label: "About" },
  { id: "experience", label: "Experience" },
  { id: "projects", label: "Projects" },
  { id: "skills", label: "Skills" },
  { id: "education", label: "Education" },
  { id: "contact", label: "Contact" },
  { id: "football", label: "Football" },
] as const;

/** Headline numbers, all from the CV. */
export const facts = [
  { value: 1.5, suffix: "+", label: "years of experience, including an internship" },
  { value: 9, suffix: "", label: "months from junior to Software Engineer" },
  { value: 90, suffix: "%+", label: "accuracy on automated clinical document review" },
  { value: 30000, suffix: "+", label: "clinical records used to benchmark a kidney disease model" },
] as const;

/** Position on the pass map: x runs 0–105 m towards goal, y 0–68 m. */
export type Milestone = {
  date: string;
  title: string;
  place: string;
  note: string;
  x: number;
  y: number;
};

export const milestones: Milestone[] = [
  {
    date: "Feb 2021",
    title: "Started BS Computer Science",
    place: "SZABIST University, Islamabad",
    note: "Four years of fundamentals: programming, data and the maths underneath machine learning.",
    x: 9,
    y: 34,
  },
  {
    date: "Dec 2024",
    title: "React Native Intern",
    place: "Predictive Analytics Lab, SZABIST",
    note: "Co-developed a public health app for tuberculosis awareness and patient screening.",
    x: 27,
    y: 14,
  },
  {
    date: "Jan 2025",
    title: "Completed the degree",
    place: "SZABIST University, Islamabad",
    note: "Finished the BS in Computer Science during the internship.",
    x: 42,
    y: 40,
  },
  {
    date: "Aug 2025",
    title: "Joined CareCloud",
    place: "Junior Software Engineer, Bagh",
    note: "First industry role: NLP, machine learning and data pipelines for healthcare software.",
    x: 58,
    y: 20,
  },
  {
    date: "Dec 2025",
    title: "Data Science & AI Bootcamp",
    place: "atomcamp",
    note: "Completed while working at CareCloud.",
    x: 73,
    y: 52,
  },
  {
    date: "May 2026",
    title: "Promoted to Software Engineer",
    place: "CareCloud",
    note: "Promoted after nine months. Now building generative AI, NLP and claims automation.",
    x: 91,
    y: 30,
  },
];

export const experience = {
  company: "CareCloud, Inc.",
  listing: "NASDAQ: CCLD",
  place: "Bagh, Pakistan",
  roles: [
    { title: "Junior Software Engineer", dates: "Aug 2025 – Apr 2026" },
    { title: "Software Engineer", dates: "May 2026 – Present" },
  ],
  work: [
    {
      lead: "Clinical documents, reviewed automatically",
      body: "Automated clinical documentation review with NLP and text classification, at over 90% accuracy.",
    },
    {
      lead: "Models that reach production",
      body: "Integrated production-ready machine learning models into healthcare platforms to automate hospital workflows.",
    },
    {
      lead: "Health record pipelines, end to end",
      body: "Designed and optimised EHR data pipelines, streamlining how records are ingested and transformed.",
    },
    {
      lead: "Clinical needs turned into features",
      body: "Worked with clinicians, data scientists and product managers to turn requirements into enterprise AI features.",
    },
    {
      lead: "Software that stays reliable",
      body: "Kept quality up through code reviews, unit testing and GitHub-based deployments.",
    },
  ],
  internship: {
    company: "Predictive Analytics Lab, SZABIST",
    title: "React Native Intern",
    dates: "Dec 2024 – Feb 2025",
    work: [
      "Co-developed a React Native public health app for tuberculosis awareness and patient screening.",
      "Implemented encrypted authentication to protect patient data and integrated a Python analytics backend.",
    ],
  },
} as const;

export type ProjectId = "appeals" | "hr" | "icd" | "rehab" | "ckd";

export type Project = {
  id: ProjectId;
  name: string;
  summary: string;
  problem: string;
  built: string;
  stack: string[];
  exhibit: string;
};

export const projects: Project[] = [
  {
    id: "appeals",
    name: "Healthcare Appeal Management System",
    summary: "Reads a denied insurance claim and prepares the appeal.",
    problem:
      "When an insurer denies a claim, someone has to work out why, write a response and submit it through the right portal.",
    built:
      "A system that classifies denied claims, extracts the denial details and generates the appeal remarks, then automates the portal steps around submission.",
    stack: ["Generative AI", "Text Classification", "Portal Automation"],
    exhibit: "A denied claim is read, its key details are marked, and it is restamped as an appeal.",
  },
  {
    id: "hr",
    name: "HR Assistant",
    summary: "A chatbot that answers from the company handbook, not from guesswork.",
    problem:
      "Employees ask HR the same policy questions, and a general chatbot cannot be trusted to know the company's own rules.",
    built:
      "A retrieval-augmented chatbot. The handbook is converted into text embeddings, and semantic search grounds each answer in company policy and employee database records.",
    stack: ["RAG", "Text Embeddings", "Semantic Search", "Databases"],
    exhibit: "A question lands in a field of handbook passages and connects to the closest ones.",
  },
  {
    id: "icd",
    name: "ICD-10 Code Suggestion System",
    summary: "Suggests diagnosis codes from what the clinician wrote.",
    problem:
      "Every diagnosis has to be translated into a standard code, and one patient note often needs several.",
    built:
      "A multi-label classifier that suggests ICD-10 codes from symptoms, problem statements and lab results.",
    stack: ["Python", "NLP", "Machine Learning"],
    exhibit: "Phrases in a sample clinical note are matched to ICD-10 codes.",
  },
  {
    id: "rehab",
    name: "RehabTech Physiotherapy Platform",
    summary: "Watches an exercise through the camera and corrects posture.",
    problem:
      "Physiotherapy continues at home, where nobody is there to see whether an exercise is being done properly.",
    built:
      "A platform with real-time pose estimation, posture feedback and exercise tracking for patients, and dashboards for their clinicians.",
    stack: ["Python", "FastAPI", "React", "Computer Vision"],
    exhibit: "A tracked skeleton raises one arm while the shoulder angle is measured.",
  },
  {
    id: "ckd",
    name: "Chronic Kidney Disease Prediction",
    summary: "Estimates kidney disease risk from clinical data.",
    problem:
      "Chronic kidney disease is easy to miss early on, when finding it matters most.",
    built:
      "A deployed app that predicts CKD risk, after benchmarking models on more than 30,000 clinical records.",
    stack: ["Python", "Random Forest", "XGBoost", "Streamlit"],
    exhibit: "A field of records is split by a decision boundary into lower and higher risk.",
  },
];

export type Line = "attack" | "support" | "midfield" | "defence" | "goal";

export type Player = {
  name: string;
  line: Line;
  /** Pitch position in percent; y = 0 is the opposition goal. */
  x: number;
  y: number;
  note: string;
  projects: ProjectId[];
};

export const lines: Record<Line, string> = {
  attack: "Core strength",
  support: "Language AI",
  midfield: "Data and modelling",
  defence: "Building and shipping",
  goal: "Data storage",
};

/**
 * Strongest first. The order drives the team sheet, the pitch (front to back)
 * and the order the players run on, so re-rank by moving a line and swapping
 * its x, y and line with the player it replaces.
 */
export const players: Player[] = [
  { name: "Python", line: "attack", x: 50, y: 15, note: "My main language, and the captain. Models, data pipelines and backend services.", projects: ["icd", "rehab", "ckd"] },
  { name: "LLMs", line: "attack", x: 18, y: 20, note: "Large language models that read, draft and answer in plain language.", projects: ["appeals"] },
  { name: "RAG", line: "attack", x: 82, y: 20, note: "Retrieval-augmented generation: find the right source first, then answer from it.", projects: ["hr"] },
  { name: "NLP", line: "support", x: 34, y: 38, note: "Text classification and extraction. At CareCloud, it reviews clinical documents at over 90% accuracy.", projects: ["appeals", "icd"] },
  { name: "LangChain", line: "support", x: 66, y: 38, note: "Connects language models to documents, tools and data.", projects: [] },
  { name: "scikit-learn", line: "midfield", x: 34, y: 57, note: "Classical machine learning: classification, regression and model tuning.", projects: [] },
  { name: "SQL", line: "midfield", x: 66, y: 57, note: "Querying, schema design and optimisation for healthcare data.", projects: [] },
  { name: "XGBoost", line: "defence", x: 18, y: 74, note: "Gradient-boosted trees for structured clinical data.", projects: ["ckd"] },
  { name: "FastAPI", line: "defence", x: 50, y: 75, note: "Python APIs that put models behind a clean interface.", projects: ["rehab"] },
  { name: "React", line: "defence", x: 82, y: 74, note: "Web interfaces, including the RehabTech clinician dashboards.", projects: ["rehab"] },
  { name: "PostgreSQL", line: "goal", x: 50, y: 97, note: "The last line of defence for the data.", projects: [] },
];

export const bench: { group: string; items: string[] }[] = [
  { group: "Generative AI and NLP", items: ["Prompt Engineering", "Text Embeddings", "Semantic Search", "Text Classification"] },
  { group: "Machine learning", items: ["TensorFlow", "Keras", "Random Forest", "Computer Vision", "Regression", "Model Tuning"] },
  { group: "Languages", items: ["JavaScript", "C++"] },
  { group: "Backend and frontend", items: ["REST APIs", "Streamlit", "React Native", "HTML", "CSS"] },
  { group: "Data", items: ["Vector Databases", "Data Pipelines", "Pandas", "NumPy", "Matplotlib", "Seaborn", "Jupyter", "Power BI (DAX)", "Statistics"] },
  { group: "Tools", items: ["Docker", "Git", "GitHub", "Playwright", "Selenium", "Unit Testing"] },
  { group: "Healthcare", items: ["Electronic Health Records", "ICD-10 Coding", "Claim Denials and Appeals", "Patient Risk Modeling"] },
];

/** Which bench items each project calls on, as listed on the CV. */
export const benchByProject: Record<ProjectId, string[]> = {
  appeals: ["Text Classification", "Claim Denials and Appeals"],
  hr: ["Text Embeddings", "Semantic Search"],
  icd: ["ICD-10 Coding"],
  rehab: ["Computer Vision"],
  ckd: ["Random Forest", "Streamlit", "Patient Risk Modeling"],
};

export const certifications = [
  { name: "Data Science & AI Bootcamp", issuer: "atomcamp", date: "Dec 2025", url: "https://credsverse.com/credentials/3035bcd0-9fab-440c-92f4-386d439f41ae" },
  { name: "Google AI Essentials", issuer: "Coursera", date: "", url: "https://www.credly.com/badges/bd9d2978-4809-4259-a48a-90f0790b6597/public_url" },
  { name: "Google Prompting Essentials", issuer: "Coursera", date: "", url: "https://www.credly.com/badges/43caf285-814a-45ce-9c1c-478ad55806ce/public_url" },
  { name: "Introduction to Data Science", issuer: "Cisco", date: "", url: "https://www.credly.com/badges/108a0d10-a703-4617-bf4b-7d79edbab797/public_url" },
  { name: "Python Essentials 1", issuer: "Cisco", date: "", url: "https://www.credly.com/badges/fd4aa07d-5b7b-4975-a620-a86422f54e1c/public_url" },
  { name: "Google Digital Marketing & E-commerce", issuer: "Coursera", date: "", url: "https://www.credly.com/badges/fcb19593-26f2-4215-b546-40c7a5b0aa48/public_url" },
];
