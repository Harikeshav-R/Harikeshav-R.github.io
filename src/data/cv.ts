import type { Role } from "@/lib/cv";

export const industry: Role[] = [
  {
    id: "ge-aerospace",
    org: "GE Aerospace",
    role: "Software Engineering Intern",
    team: "AI / FinFlow Team",
    location: "Bengaluru, India",
    start: "2026-06",
    end: "2026-08",
    bullets: [
      "Cut production FinFlow contract-extraction latency 74% (1,957s to 505s) by building an AWS Bedrock/Claude pipeline with streaming and rate-limiting to extract pricing, milestones, and business rules.",
      "Supported 448-page, $101M contracts beyond Claude's 100-page limit with content-hash-cached page splitting, reducing API calls 55% and runtime 37%.",
      "Built a plain-English financial-lineage assistant with FastAPI/Amazon Neptune; closed a code-execution vulnerability, eliminated 93 strict-mypy errors across 31 modules, and expanded tests from 29 to 78.",
      "Processed 726K+ logs in 15s using Python, Polars, and DuckDB for adoption analytics covering 100K+ employees; traced and corrected inflated figures presented to leadership.",
    ],
    tech: ["AWS Bedrock", "Claude", "Amazon Neptune", "FastAPI", "Polars", "DuckDB", "Python 3.12"],
  },
  {
    id: "wayfair",
    org: "Wayfair",
    role: "AI Automation Apprenticeship",
    location: "Remote",
    start: "2025-12",
    end: "2026-02",
    bullets: [
      "Cut trend-research time 70% with n8n agents scanning Amazon and design blogs; automated price, launch, and review tracking across 50+ products in a Rugs-team Market Intelligence Dashboard to surface emerging trends and whitespace opportunities.",
    ],
    tech: ["n8n", "AI Agents", "Automated Pipelines", "Market Intelligence", "Python"],
  },
  {
    id: "palantir",
    org: "Palantir Technologies",
    role: "Technical Fellow",
    location: "Remote",
    start: "2025-11",
    end: "2026-01",
    bullets: [
      "Built Foundry ingestion pipelines, transformations, and Ontology objects processing 10K+ records; cut data-discovery time 50% through interactive apps with Object Tables, filters, and visualizations.",
    ],
    tech: ["Palantir Foundry", "Ontology", "Data Pipelines", "Object Tables", "Data Visualization"],
  },
  {
    id: "siage",
    org: "Siage Solutions",
    role: "Software Engineering Intern",
    location: "Bengaluru, India",
    start: "2025-06",
    end: "2025-08",
    bullets: [
      "Cut search latency 92% (4.2s to 350ms) across 100+ manuals/15M+ tokens by building a daily-use RAG assistant with LangChain, Qdrant, and OpenAI embeddings, replacing manual PDF search.",
      "Reduced duplicate tickets 42% and resolution time from 14.2 to 4.0 hours by building a triage engine with fine-tuned BERT and a vector index.",
      "Increased token throughput 4.8× for a real-time sentiment service supporting 2,500+ users by deploying a vLLM microservice on AWS EKS.",
    ],
    tech: ["LangChain", "Qdrant", "OpenAI", "vLLM", "AWS EKS", "BERT", "Python"],
  },
];

/** Research that is finished and therefore appears on the CV only. */
export const pastResearch: Role[] = [
  {
    id: "iit-madras",
    org: "Indian Institute of Technology, Madras",
    role: "Research Intern",
    team: "Wireless Networks & Spatial AI Group",
    location: "Remote",
    start: "2023-06",
    end: "2023-10",
    bullets: [
      "Cut manual site-survey effort 86% by predicting indoor Wi-Fi signal strength anywhere in a building (R^2 = 0.975, 100,000+ synthetic points), benchmarking 6 ML models (incl. GPR, SVR, CNN, LSTM) in Python/TensorFlow.",
    ],
    tech: ["Python", "TensorFlow", "Scikit-Learn", "Gaussian Process Regression", "CNN", "LSTM"],
  },
];

/** Plain award lines: event and result, no project links. */
export const awards: { year: string; line: string }[] = [
  { year: "2026", line: "RevolutionUC, University of Cincinnati: 2nd place, Medpace track" },
  { year: "2026", line: "TartanHacks, Carnegie Mellon University: 3rd place, Visa track" },
  { year: "2026", line: "NextHacks, Carnegie Mellon University: 3rd place, The Token Company track" },
  { year: "2025", line: "HackOHI/O, The Ohio State University: Best AI Hack, runner-up" },
  { year: "2025", line: "World Language Appathon, OSU Department of Linguistics (sponsored by Meta): Game Development track winner" },
  { year: "2022–2024", line: "TISBHacks, NPSKRM Hacks and regional summits: multiple podium finishes across 5+ events" },
];

export const skills: { category: string; items: string[] }[] = [
  { category: "Languages", items: ["Python", "C++20", "Rust", "TypeScript", "C", "C#", "Kotlin", "SQL"] },
  { category: "AI / LLM", items: ["AWS Bedrock", "Anthropic Claude", "LangChain / LangGraph", "PyTorch", "RAG", "vLLM", "Hugging Face", "pgvector / Qdrant"] },
  { category: "Systems", items: ["SIMD (AVX2/NEON)", "Linux kernel modules", "FHE (tfhe-rs)", "OpenMP", "Distributed systems", "POSIX sockets"] },
  { category: "Cloud & Infra", items: ["AWS (ECS/Lambda/Neptune)", "Docker", "Kubernetes", "PostgreSQL", "Redis", "GitHub Actions"] },
  { category: "Backend & Data", items: ["FastAPI", "Polars", "DuckDB", "SQLAlchemy", "Celery", "Playwright"] },
];
