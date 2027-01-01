export const SITE = {
  name: "Harikeshav Rameshkumar",
  url: "https://harikeshav.me",
  description:
    "I build systems for training and inference. Explore my projects and research on GPUs, distributed learning and AI infrastructure.",
  email: "r.harikeshav@icloud.com",
  github: "https://github.com/Harikeshav-R",
  linkedin: "https://linkedin.com/in/harikeshav-rameshkumar",
  location: "Columbus, Ohio",
} as const;

export const NAV = [
  { label: "Projects", href: "/building/", key: "building" },
  { label: "Research", href: "/research/", key: "research" },
  { label: "Writing", href: "/writing/", key: "writing" },
  { label: "Notebook", href: "/notebook/", key: "notebook" },
  { label: "CV", href: "/cv/", key: "cv" },
] as const;

export type SectionKey = (typeof NAV)[number]["key"];
