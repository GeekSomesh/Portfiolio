// Facts only. Sources: resume dated 24 Dec 2026, and the README of each repository.
export const person = {
  name: 'Somesh Srivastava',
  line: 'I build machine learning and LLM systems end to end',
  place: 'Bengaluru',
  study: 'B.E. Computer Science (Data Science), Bangalore Institute of Technology, 2024 to 2028',
  github: 'https://github.com/GeekSomesh'
};

const gh = 'https://github.com/GeekSomesh/';

export const projects = {
  legacylens: {
    name: 'LegacyLens',
    line: 'Reads legacy COBOL, turns every decision path into a readable rule, then proves the rules with z3 and checks them against the compiled program.',
    facts: [['35,260 of 35,260', 'test inputs agree with the compiled credit policy'], ['15 µs', 'per risk score on an IBM z17']],
    context: 'IBM Z Datathon 2026, team of five',
    href: gh + 'LegacyLens'
  },
  entity: {
    name: 'Business entity resolution',
    line: 'Matches 1.73 million businesses against 9.97 million noisy records across the US, India and France, on one 16 GB laptop in about eight hours.',
    facts: [['0.9779', 'macro F0.5 on the public leaderboard'], ['Top 100', 'of 22,000 teams']],
    context: 'Amazon ML Challenge 2026',
    href: gh + 'Business-Entity-Resolution-at-Scale'
  },
  soren: {
    name: 'Soren Code',
    line: 'A coding agent that lives in the terminal. It reads, edits and runs code, asks before anything destructive, and stops itself when it starts repeating.',
    facts: [['11', 'built-in tools'], ['3 repeats', 'trip the loop detector']],
    context: 'Python agent runtime',
    href: gh + 'Soren-Code'
  },
  montas: {
    name: 'Montas-AI',
    line: 'A vector database written from scratch in C++, with HNSW, KD-tree and brute-force indexes, and a local RAG pipeline on top.',
    facts: [['3', 'index types, benchmarked against each other'], ['3', 'distance metrics']],
    context: 'C++ engine and REST service',
    href: gh + 'Montas-AI'
  },
  leash: {
    name: 'Leash',
    line: 'A safety layer for money moved by AI agents. It checks every payment against what the owner meant, and holds the ones that look wrong.',
    facts: [['Stricter only', 'the AI can block or hold, never approve'], ['Held', 'in PayPal until a trusted person decides']],
    context: 'PayPal AI Hackathon, sandbox build',
    href: gh + 'Leash'
  },
  oral: {
    name: 'Oral cancer triage',
    line: 'Takes an ordinary photo of the mouth and returns red, amber or green with a heatmap. A research prototype, not a medical device.',
    facts: [['0.977', 'ROC-AUC on 638 held-out photos'], ['2.7%', 'of cancers called green']],
    context: 'Computer vision research prototype',
    href: gh.slice(0, -1)
  },
  brain: {
    name: 'Brain tumour MRI',
    line: 'Four fine-tuned CNNs vote on each scan, weighted by how well each one does per class.',
    facts: [['98%', 'macro F1 on 1,311 test images'], ['22,000+', 'MRI scans']],
    context: 'TensorFlow ensemble with a live app',
    href: gh + 'Brain-Tumor-Prediction'
  },
  credit: {
    name: 'Vox credit risk',
    line: 'Merges three sources into one feature table and turns default risk into a 300 to 900 score.',
    facts: [['98%', 'AUC'], ['150,000+', 'records']],
    context: 'Scikit-learn and Optuna',
    href: gh + 'Vox-Credit-Risk-Modelling'
  },
  news: {
    name: 'News intelligence',
    line: 'Collects local news from RSS, clusters the stories, names the people and places, and writes a summary for each cluster.',
    facts: [['10', 'RSS feeds'], ['6 hours', 'between refreshes']],
    context: 'spaCy, BERTopic and BART',
    href: gh + 'News-Intelligence-System'
  },
  core: {
    name: 'CoreInventory',
    line: 'Stock, transfers, receipts and deliveries in one ledger, with an automation module that fulfils orders end to end.',
    facts: [['10', 'API modules'], ['2', 'storage engines']],
    context: 'React 19, TypeScript and Express',
    href: gh + 'CoreInventory'
  }
};
