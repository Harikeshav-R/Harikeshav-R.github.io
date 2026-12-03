import type { Experience } from "./types";

export const research: Experience[] = [
  {
    id: "mpi-sws",
    company: "Max Planck Institute for Software Systems",
    role: "Distributed Graph Learning",
    team: "Dr. Laurent Bindschaedler",
    location: "Remote",
    dates: "Nov 2026 – Present",
    summary:
      "Researching the communication cost of distributed graph learning, from gradient traffic to partition-switch data movement, with a focus on reproducibly triggering systems bugs.",
    stats: [],
    bullets: [
      "Designing a communication-cost study of gradient traffic and partition-switch data movement; cataloging load, concurrency, interleaving, and memory-pressure conditions for reproducible systems-bug testing.",
    ],
    tech: [
      "Distributed Systems",
      "Graph Learning",
      "Communication Cost Analysis",
      "Systems Bug Testing",
    ],
  },
  {
    id: "osu-research",
    company: "The Ohio State University",
    role: "Resource-Aware Multi-Agent LLM Systems",
    team: "Dr. Eylem Ekici, Atena Nourzad",
    location: "Columbus, OH",
    dates: "Nov 2026 – Present",
    summary:
      "Researching how model-selection strategies trade off accuracy, inference cost, and budget overruns in multi-agent LLM systems under fixed spending caps.",
    stats: [],
    bullets: [
      "Designing generator–checker evaluations of accuracy, inference cost, and budget overruns, isolating model-selection strategies under fixed prompts, collaboration structure, spending caps, and stopping rules.",
    ],
    tech: [
      "Multi-Agent LLMs",
      "Generator–Checker",
      "Cost-Aware Inference",
      "Evaluation Design",
    ],
  },
  {
    id: "epfl",
    company: "EPFL (École polytechnique fédérale de Lausanne)",
    role: "GPU Resource Sharing for Robotic Learning",
    team: "Dr. Sanidhya Kashyap, Haodong Zheng",
    location: "Remote",
    dates: "Oct 2026 – Present",
    summary:
      "Characterized how native OpenGL and CUDA workloads share an A100, finding time-slicing rather than spatial co-execution under standard APIs.",
    stats: [
      { value: "60", label: "configs characterized" },
      { value: "8", label: "fault scenarios rejected" },
    ],
    bullets: [
      "Characterized native OpenGL/CUDA scheduling on an A100 across 60 configurations and 12 Nsight profiles; identified evidence of time-slicing rather than spatial co-execution under the tested standard APIs.",
      "Validated all 60 configurations through timestamp replay; added output and latency checks that rejected 8 fault scenarios and passed 10 normal runs.",
    ],
    tech: ["CUDA", "OpenGL", "NVIDIA A100", "Nsight", "GPU Scheduling"],
  },
  {
    id: "tum",
    company: "Technical University of Munich",
    role: "GPU TLB Characterization",
    team: "Dr. Martin Schulz, Stepan Vanecek",
    location: "Remote",
    dates: "Oct 2026 – Present",
    summary:
      "Built a CUDA pointer-chasing benchmark that isolates GPU address-translation overhead from cache effects across V100, A100, and H100.",
    stats: [
      { value: "3", label: "GPU architectures" },
      { value: "2 MiB", label: "translation step" },
    ],
    bullets: [
      "Built a standalone CUDA pointer-chasing benchmark on V100, A100, and H100, isolating translation overhead from cache effects through controlled layouts, per-load timing, and fixed-address differential analysis.",
      "Observed a 16-to-17-page step at 2 MiB granularity on V100/A100, spacing-dependent H100 behavior, and second-level latency rises beyond approximately 8 GiB/64 GiB on V100/H100 under tested access patterns.",
    ],
    tech: ["CUDA", "V100", "A100", "H100", "GPU TLB", "Microbenchmarking"],
  },
  {
    id: "iit-madras",
    company: "Indian Institute of Technology, Madras",
    role: "Research Intern",
    team: "Wireless Networks & Spatial AI Group",
    location: "Remote",
    dates: "Jun 2023 – Oct 2023",
    summary:
      "Researched physics-informed machine learning for indoor wireless signal propagation, predicting indoor Wi-Fi signal strength to replace manual site surveys.",
    stats: [
      { value: "R²=0.975", label: "prediction accuracy" },
      { value: "86%", label: "less survey effort" },
    ],
    bullets: [
      "Cut manual site-survey effort 86% by predicting indoor Wi-Fi signal strength anywhere in a building (R^2 = 0.975, 100,000+ synthetic points), benchmarking 6 ML models (incl. GPR, SVR, CNN, LSTM) in Python/TensorFlow.",
    ],
    tech: [
      "Python",
      "TensorFlow",
      "Scikit-Learn",
      "Gaussian Process Regression",
      "CNN",
      "LSTM",
    ],
  },
];

export const industry: Experience[] = [
  {
    id: "ge-aerospace",
    company: "GE Aerospace",
    role: "Software Engineering Intern",
    team: "AI / FinFlow Team",
    location: "Bengaluru, India",
    dates: "Jun 2026 – Aug 2026",
    summary:
      "Shipped production LLM contract-extraction pipelines on AWS Bedrock + Claude, financial-lineage AI systems on Neptune, and adoption analytics in Polars/DuckDB across GE Aerospace's financial platform.",
    stats: [
      { value: "74%", label: "latency cut" },
      { value: "726K+", label: "logs in 15s" },
    ],
    bullets: [
      "Cut production FinFlow contract-extraction latency 74% (1,957s to 505s) by building an AWS Bedrock/Claude pipeline with streaming and rate-limiting to extract pricing, milestones, and business rules.",
      "Supported 448-page, $101M contracts beyond Claude's 100-page limit with content-hash-cached page splitting, reducing API calls 55% and runtime 37%.",
      "Built a plain-English financial-lineage assistant with FastAPI/Amazon Neptune; closed a code-execution vulnerability, eliminated 93 strict-mypy errors across 31 modules, and expanded tests from 29 to 78.",
      "Processed 726K+ logs in 15s using Python, Polars, and DuckDB for adoption analytics covering 100K+ employees; traced and corrected inflated figures presented to leadership.",
    ],
    tech: [
      "AWS Bedrock",
      "Claude",
      "Amazon Neptune",
      "FastAPI",
      "Polars",
      "DuckDB",
      "Python 3.12",
    ],
  },
  {
    id: "wayfair",
    company: "Wayfair",
    role: "AI Automation Apprenticeship",
    location: "Remote",
    dates: "Dec 2025 – Feb 2026",
    summary:
      "Built automated AI research and competitive intelligence agents in n8n and delivered a Market Intelligence Dashboard with automated pipelines for the Rugs team.",
    stats: [
      { value: "70%", label: "research time cut" },
      { value: "50+", label: "products tracked" },
    ],
    bullets: [
      "Cut trend-research time 70% with n8n agents scanning Amazon and design blogs; automated price, launch, and review tracking across 50+ products in a Rugs-team Market Intelligence Dashboard to surface emerging trends and whitespace opportunities.",
    ],
    tech: [
      "n8n",
      "AI Agents",
      "Automated Pipelines",
      "Market Intelligence",
      "Python",
    ],
  },
  {
    id: "palantir",
    company: "Palantir Technologies",
    role: "Technical Fellow",
    location: "Remote",
    dates: "Nov 2025 – Jan 2026",
    summary:
      "Built end-to-end data workflows and interactive data applications in Palantir Foundry, creating ingestion pipelines, Ontology objects, and visualizations.",
    stats: [
      { value: "50%", label: "faster data discovery" },
      { value: "10K+", label: "records processed" },
    ],
    bullets: [
      "Built Foundry ingestion pipelines, transformations, and Ontology objects processing 10K+ records; cut data-discovery time 50% through interactive apps with Object Tables, filters, and visualizations.",
    ],
    tech: [
      "Palantir Foundry",
      "Ontology",
      "Data Pipelines",
      "Object Tables",
      "Data Visualization",
    ],
  },
  {
    id: "siage",
    company: "Siage Solutions",
    role: "Software Engineering Intern",
    location: "Bengaluru, India",
    dates: "Jun 2025 – Aug 2025",
    summary:
      "Built enterprise RAG assistants, fine-tuned BERT triage engines, and high-throughput vLLM microservices on AWS EKS.",
    stats: [
      { value: "92%", label: "search latency cut" },
      { value: "4.8×", label: "vLLM throughput" },
    ],
    bullets: [
      "Cut search latency 92% (4.2s to 350ms) across 100+ manuals/15M+ tokens by building a daily-use RAG assistant with LangChain, Qdrant, and OpenAI embeddings, replacing manual PDF search.",
      "Reduced duplicate tickets 42% and resolution time from 14.2 to 4.0 hours by building a triage engine with fine-tuned BERT and a vector index.",
      "Increased token throughput 4.8× for a real-time sentiment service supporting 2,500+ users by deploying a vLLM microservice on AWS EKS.",
    ],
    tech: [
      "LangChain",
      "Qdrant",
      "OpenAI",
      "vLLM",
      "AWS EKS",
      "BERT",
      "Python",
    ],
  },
];
