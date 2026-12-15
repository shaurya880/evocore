/**
 * Seed content for the Roadmaps feature: roadmaps → stages → skills, plus the XP each step pays.
 * Applied (upserted) on every server start, so edit this file or the tables to change a roadmap.
 * Skill tuple: [name, description, icon, required]. Optional skills (required = false) pay XP but never
 * block a stage and don't count towards its percentage.
 */
export const REWARDS = {
  skill: { xp: 25, coins: 5 },
  optionalSkill: { xp: 15, coins: 3 },
  stage: { xp: 100, coins: 20 },
  roadmap: { xp: 300, coins: 60 },
};

export const ROADMAPS = [
  {
    id: "fullstack", title: "Full Stack Developer", icon: "layers", sequential: true,
    description: "Master modern web development from front-end to back-end.",
    stages: [
      { title: "Frontend Fundamentals",
        objectives: ["Structure pages with semantic HTML", "Style responsive layouts with CSS", "Add interactivity with JavaScript"],
        skills: [
          ["HTML", "Semantic markup, forms and accessibility basics.", "globe", true],
          ["CSS", "Flexbox, grid, responsive design and animations.", "arts", true],
          ["JavaScript", "Variables, functions, arrays, DOM and async code.", "code", true],
        ] },
      { title: "React Development",
        objectives: ["Build UIs from reusable components", "Manage state and side effects", "Share state across an app"],
        skills: [
          ["React", "Components, props, hooks and routing.", "layers", true],
          ["Tailwind CSS", "Utility-first styling and design tokens.", "arts", true],
          ["Redux", "Global state with slices, selectors and async thunks.", "package", true],
        ] },
      { title: "Backend Development",
        objectives: ["Create REST APIs", "Model and store data", "Handle errors and validation"],
        skills: [
          ["Node.js", "Modules, the event loop and the npm ecosystem.", "chip", true],
          ["Express", "Routing, middleware and error handling.", "roadmap", true],
          ["MongoDB", "Documents, queries and indexes.", "package", true],
        ] },
      { title: "DevOps & Deployment",
        objectives: ["Collaborate with version control", "Package apps into containers", "Ship to the cloud"],
        skills: [
          ["Git", "Branching, merging and pull requests.", "projects", true],
          ["Docker", "Images, containers and compose files.", "package", true],
          ["AWS", "Hosting basics: compute, storage and permissions.", "globe", false],
        ] },
      { title: "Advanced & Projects",
        objectives: ["Design systems that scale", "Test what you build", "Ship a portfolio-ready project"],
        skills: [
          ["Next.js", "Server rendering, routing and data fetching.", "rocket", false],
          ["System Design", "Scalability, caching and trade-offs.", "layers", true],
          ["Testing", "Unit, integration and end-to-end tests.", "shield", true],
        ] },
    ],
  },
  {
    id: "ai-ml", title: "AI & Machine Learning Engineer", icon: "brain", sequential: true,
    description: "Go from Python and statistics to deep learning, LLMs and agents.",
    stages: [
      { title: "Python & Math Foundations",
        objectives: ["Write clean Python", "Work with arrays and data frames", "Use statistics to reason about data"],
        skills: [
          ["Python", "Syntax, data structures and packaging.", "code", true],
          ["NumPy & Pandas", "Vectorised maths and tabular data wrangling.", "chip", true],
          ["Statistics", "Distributions, hypothesis tests and correlation.", "science", true],
        ] },
      { title: "Classical Machine Learning",
        objectives: ["Train and compare models", "Evaluate them honestly", "Engineer useful features"],
        skills: [
          ["Scikit-learn", "Pipelines, regression and classification.", "science", true],
          ["Model Evaluation", "Cross-validation, metrics and overfitting.", "target", true],
          ["Feature Engineering", "Encoding, scaling and feature selection.", "puzzle", false],
        ] },
      { title: "Deep Learning",
        objectives: ["Understand how networks learn", "Build models in PyTorch", "Handle images and sequences"],
        skills: [
          ["Neural Networks", "Backpropagation, activations and optimisers.", "brain", true],
          ["PyTorch", "Tensors, autograd and training loops.", "chip", true],
          ["CNNs & RNNs", "Convolutional and recurrent architectures.", "layers", true],
        ] },
      { title: "Modern AI & LLMs",
        objectives: ["Understand transformers", "Ground models with retrieval", "Build tool-using agents"],
        skills: [
          ["Transformers", "Attention, tokenisation and fine-tuning.", "brain", true],
          ["RAG Pipelines", "Embeddings, vector search and evaluation.", "library", true],
          ["AI Agents", "Tool use, planning loops and harness design.", "rocket", true],
        ] },
    ],
  },
  {
    id: "cyber", title: "Cyber Security Analyst", icon: "shield", sequential: false,
    description: "Learn to defend systems. Stages can be explored in any order.",
    stages: [
      { title: "Security Fundamentals",
        objectives: ["Understand how networks work", "Get comfortable on the command line", "Know the building blocks of cryptography"],
        skills: [
          ["Networking Basics", "TCP/IP, DNS, HTTP and common ports.", "globe", true],
          ["Linux & Shell", "Permissions, processes and scripting.", "code", true],
          ["Cryptography Basics", "Hashing, symmetric and public-key encryption.", "shield", true],
        ] },
      { title: "Defensive Security",
        objectives: ["Model threats", "Read logs for signals", "Respond to incidents calmly"],
        skills: [
          ["Threat Modeling", "Assets, attackers and mitigations.", "target", true],
          ["Log Analysis", "Finding anomalies in system and web logs.", "library", true],
          ["Incident Response", "Detection, containment and post-mortems.", "activity", true],
        ] },
      { title: "Application Security",
        objectives: ["Recognise common web flaws", "Write code that resists them", "Assess risk systematically"],
        skills: [
          ["Web Vulnerabilities", "The OWASP Top 10 and how to prevent them.", "globe", true],
          ["Secure Coding", "Validation, authentication and secrets handling.", "code", true],
          ["Vulnerability Assessment", "Scanning, triage and reporting.", "science", false],
        ] },
      { title: "Cloud & DevSecOps",
        objectives: ["Secure cloud accounts", "Automate security checks", "Monitor continuously"],
        skills: [
          ["Cloud Security", "Identity, networking and storage hardening.", "globe", true],
          ["DevSecOps", "Security gates inside CI/CD pipelines.", "projects", true],
          ["Security Monitoring", "Alerting, dashboards and on-call basics.", "activity", true],
        ] },
    ],
  },
];
