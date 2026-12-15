export const SITE = {
  name: "Harikeshav Rameshkumar",
  url: "https://harikeshav.me",
  description:
    "Computer science undergraduate working on low-level systems, production AI and research. Projects, research notes and a CV.",
  email: "r.harikeshav@icloud.com",
  github: "https://github.com/Harikeshav-R",
  linkedin: "https://linkedin.com/in/harikeshav-rameshkumar",
  location: "Columbus, Ohio",
} as const;

export const NAV = [
  { label: "Building", href: "/building/", key: "building" },
  { label: "Research", href: "/research/", key: "research" },
  { label: "Writing", href: "/writing/", key: "writing" },
  { label: "Notebook", href: "/notebook/", key: "notebook" },
  { label: "CV", href: "/cv/", key: "cv" },
] as const;

export type SectionKey = (typeof NAV)[number]["key"];
