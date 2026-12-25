// Every pin in the index. Vector axes:
// agents, retrieval, language, vision, tabular, deep learning, systems, web, data scale, money, health, proof
export const AXES = ['ag', 're', 'nl', 'vi', 'ta', 'dl', 'sy', 'we', 'da', 'fi', 'he', 'pr'];
const V = (o) => AXES.map((k) => o[k] || 0);

export const items = [
  ['p', 'legacylens', { nl: .2, ta: .2, sy: .5, fi: .45, pr: 1 }],
  ['p', 'entity', { re: .4, nl: .4, ta: .7, dl: .2, da: 1, pr: .1 }],
  ['p', 'soren', { ag: 1, re: .15, nl: .3, sy: .4, pr: .3 }],
  ['p', 'montas', { re: 1, nl: .3, sy: .85, da: .1 }],
  ['p', 'leash', { ag: .8, nl: .15, we: .35, fi: .9, pr: .6 }],
  ['p', 'oral', { vi: 1, dl: .7, he: 1, pr: .15 }],
  ['p', 'brain', { vi: 1, dl: .95, he: .8 }],
  ['p', 'credit', { ta: 1, fi: .95, da: .3 }],
  ['p', 'news', { nl: 1, da: .5, re: .3, dl: .2, we: .15 }],
  ['p', 'core', { we: 1, da: .45, sy: .15 }],
  ['s', 'Python', { ag: .4, ta: .5, dl: .4, da: .5, nl: .3 }],
  ['s', 'C++', { sy: 1, re: .25 }],
  ['s', 'SQL', { da: 1, we: .2, ta: .15 }],
  ['s', 'TypeScript', { we: 1, ag: .1 }],
  ['s', 'React', { we: 1 }],
  ['s', 'PyTorch', { dl: 1, vi: .4, nl: .5 }],
  ['s', 'TensorFlow', { dl: 1, vi: .75 }],
  ['s', 'Grad-CAM', { vi: .8, dl: .5, he: .4, pr: .4 }],
  ['s', 'XGBoost', { ta: 1, da: .2 }],
  ['s', 'LightGBM', { ta: 1, da: .4 }],
  ['s', 'scikit-learn', { ta: .95, nl: .2 }],
  ['s', 'Optuna', { ta: .9, pr: .2 }],
  ['s', 'Hugging Face', { nl: .9, dl: .8 }],
  ['s', 'spaCy', { nl: 1 }],
  ['s', 'LangGraph', { ag: 1, nl: .35, re: .2 }],
  ['s', 'LangChain', { ag: .8, re: .6, nl: .35 }],
  ['s', 'MCP', { ag: 1, sy: .25, we: .2 }],
  ['s', 'RAG', { re: 1, nl: .6, ag: .35 }],
  ['s', 'ChromaDB', { re: 1, da: .35 }],
  ['s', 'FastAPI', { we: .75, da: .3, sy: .3 }],
  ['s', 'PostgreSQL', { da: .9, we: .45 }],
  ['s', 'Polars', { da: 1, ta: .4 }],
  ['s', 'Docker', { sy: .55, we: .45, da: .3 }],
  ['s', 'SageMaker', { dl: .4, ta: .5, da: .5, sy: .2 }],
  ['s', 'z3', { pr: 1, sy: .35 }],
  ['s', 'Ablation studies', { pr: .6, ta: .7 }],
  ['f', 'Amazon ML Summer School', { ta: .6, dl: .55, pr: .35 }],
  ['f', '350+ LeetCode', { sy: 1, pr: .15 }],
  ['f', 'Data science degree', { ta: .6, da: .55, sy: .3, dl: .3 }],
  ['f', 'Prinz Advisory', { we: 1, fi: .15 }],
  ['f', 'Hackathon winner', { ag: .8, we: .35, nl: .3 }]
].map(([kind, id, v]) => ({ kind, id, vec: V(v) }));

const WORDS = {
  ag: 'agent agents agentic llm llms assistant tool tools autonomous mcp gpt chatbot langgraph langchain coding terminal cli copilot',
  re: 'vector vectors search retrieval rag embedding embeddings hnsw nearest neighbour neighbor index database similarity chroma semantic',
  nl: 'nlp text language news summary summarise summarize ner transformers bert spacy words translation multilingual',
  vi: 'vision image images photo photos picture imaging cnn mri scan scans camera heatmap',
  ta: 'tabular boosting xgboost lightgbm regression classification forecast forecasting statistics features kaggle',
  dl: 'deep learning neural network networks pytorch tensorflow keras training',
  sy: 'c++ cpp systems performance algorithms algorithm low-level memory latency fast leetcode compiler cobol mainframe ibm',
  we: 'web frontend backend fullstack full-stack react typescript javascript node website app inventory api',
  da: 'data scale million millions rows records pipeline pipelines etl sql polars big matching entity resolution dedupe warehouse',
  fi: 'money payment payments finance financial bank banking credit fraud risk loan paypal spend spending fintech scam',
  he: 'health medical medicine cancer tumour tumor clinical doctor patient hospital brain oral diagnosis',
  pr: 'proof prove proofs verify verification formal safety safe rules z3 test testing correctness legacy cobol explain guardrail'
};
const LEX = new Map();
AXES.forEach((k, a) => WORDS[k].split(' ').forEach((w) => { if (!LEX.has(w)) LEX.set(w, []); LEX.get(w).push(a); }));

// Project and tool names count too, so "python" or "leash" finds its own pin.
const NAMES = new Map();
const words = (t) => t.toLowerCase().split(/[^a-z0-9+]+/).filter((w) => w.length > 1 || w === 'c');
items.forEach((it) => words(it.id).forEach((w) => { if (!NAMES.has(w)) NAMES.set(w, it.vec); }));

// Turns a typed question into a vector: names, then known words, then close prefixes.
export function embed(text) {
  const v = new Array(AXES.length).fill(0); let known = 0;
  for (const raw of text.toLowerCase().split(/[^a-z0-9+\-]+/).filter(Boolean)) {
    let hit = LEX.get(raw);
    if (!hit && raw.length > 3) for (const [w, axes] of LEX) if (w.length > 3 && (w.startsWith(raw) || raw.startsWith(w))) { hit = axes; break; }
    if (hit) { known++; for (const a of hit) v[a] += 1 / Math.sqrt(hit.length); }
    const own = NAMES.get(raw) || NAMES.get(raw.split('-')[0]);
    if (own) { known++; const l = Math.hypot(...own); own.forEach((x, a) => { v[a] += (1.3 * x) / l; }); }
  }
  return known ? v : null;
}
