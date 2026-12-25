// Everything the page says. Facts come from the resume dated 24 December 2026 and the README of each repository;
// the notes about Egypt are sourced in SOURCES.md. Change words here, nowhere else.
const gh = 'https://github.com/GeekSomesh/';

export const person = {
  name: 'Somesh Srivastava',
  signs: '\u{132F4}\u{1336F}\u{13153}\u{131CB}\u{13219}',
  email: 'somsriv21@gmail.com',
  links: [['GitHub', 'https://github.com/GeekSomesh'], ['LinkedIn', 'https://www.linkedin.com/in/somesh-srivastava-513840327'], ['LeetCode', 'https://leetcode.com/u/SomeshSrivastava']]
};

// Words in [square brackets] speak about the 3D view and are left out where there is none
export const hero = {
  title: ['The World Keeps on Evolving', 'And I Keep on Building'],
  text: 'Building AI end to end: machine learning, deep learning, generative AI and the software that runs it'
};

// facts: [figure, what it counts, true when the figure is also written in Egyptian numerals]
export const projects = [
  { id: 'soren', name: 'Soren Code', where: 'Python agent runtime',
    line: 'A coding agent that lives in the terminal. It reads, edits and runs code, asks before anything destructive, and stops itself when it starts repeating.',
    facts: [['11', 'built-in tools', 1], ['6', 'approval modes', 1]], href: gh + 'Soren-Code',
    sign: '\u{1303E}', note: 'Gods painted on every side of a coffin kept watch over the one inside. The approval modes keep that kind of watch over your files.' },
  { id: 'montas', name: 'Montas-AI', where: 'C++ vector database', side: 'right',
    line: 'A vector database written from scratch, with HNSW, KD-tree and brute-force indexes, a REST service, and a local RAG pipeline on top.',
    facts: [['3', 'index types, benchmarked side by side', 1], ['3', 'distance metrics', 1]], href: gh + 'Montas-AI',
    sign: '\u{131FC}', note: 'The ring is a star clock. Egyptians told the hours of the night by which of 36 star groups was rising, a nearest match made by eye.' },
  { id: 'brain', name: 'Brain tumor prediction', short: 'Brain tumor', where: 'Computer vision on MRI scans',
    line: 'Sorts a brain MRI into glioma, meningioma, pituitary tumor or no tumor. Four CNNs trained on more than 22,000 scans each give an answer, and a weighted vote decides. It is not a medical device.',
    facts: [['98%', 'macro F1 on 1,311 test scans'], ['4', 'networks, one vote', 1]], href: gh + 'Brain-Tumor-Prediction',
    sign: '\u{133C5}', note: 'Four jars kept the organs of the dead, each guarded by a different son of Horus. Here four networks each look at the scan.' },
  { id: 'entity', name: 'Business entity resolution', short: 'Entity resolution', where: 'Amazon ML Challenge 2026, top 100 of 22,000 teams',
    line: 'Matches 1.73 million businesses against 9.97 million noisy records across the US, India and France, on one 16 GB laptop in about eight hours.',
    facts: [['0.9779', 'macro F0.5 on the public leaderboard'], ['1,732,544', 'businesses to match', 1]], href: gh + 'Business-Entity-Resolution-at-Scale',
    sign: '\u{13184}', note: 'At the weighing, a heart was set against a feather. Here two records are weighed to see if they are the same business.' },
  { id: 'cobol', name: 'COBOL-to-Decision Pipeline', short: 'COBOL', where: 'IBM Z Datathon',
    line: 'Reads COBOL and turns every decision branch into a plain English rule that points back to its source lines. Each rule is checked against the compiled program.',
    facts: [['427', 'test inputs, rules and compiled program agree byte for byte', 1], ['14,621', 'rules read from 51,571 lines', 1]], href: gh + 'COBOL',
    sign: '\u{13278}', note: 'The Rosetta Stone gave one text in three scripts, and that is how the old one was read again. This slab carries a COBOL rule, the same rule in plain words, and the lines it came from.' },
  { id: 'vox', name: 'Vox Markets', where: 'Market risk pipeline',
    line: 'Streams prices and financial news through Kafka into PostgreSQL, scores each story with FinBERT, and trains XGBoost to forecast how much a stock could lose the next day.',
    facts: [['4', 'kinds of signal: price, news, macro and options', 1], ['5 years', 'of daily prices to learn from']], href: gh + 'VoxMarkets',
    sign: '\u{130D2}', note: 'People asked the Apis bull at Memphis about the future. Pliny writes that the omen was good or bad depending on which of two rooms he walked into.' }
];

export const more = [
  { id: 'news', name: 'News intelligence system', short: 'News intelligence', line: 'Groups local news into events and summarizes each one', href: gh + 'News-Intelligence-System', note: 'Limestone flakes, a workmen’s village’s notepaper' },
  { id: 'series', name: 'Time series forecasting', short: 'Time series', line: '100 Prophet models, one for each store and product', href: gh + 'Time-Series-Forecasting', note: 'A water clock with a scale for every month' },
  { id: 'core', name: 'CoreInventory', line: 'Stock, transfers and deliveries in one ledger', href: gh + 'CoreInventory', note: 'Papyrus rolls like the Abusir temple records' }
];

export const town = { title: 'Nine projects, one town', text: 'Six you have passed, these three stand behind. [The tenth temple is the moon’s.]' };

// Every technology named in the resume, by the headings it uses. `links` draws the lines of the constellation.
export const skills = {
  title: 'Skills',
  groups: [
    ['Languages', ['Python', 'SQL', 'C/C++', 'Java', 'JavaScript', 'HTML5', 'CSS3']],
    ['Machine learning and NLP', ['PyTorch', 'TensorFlow', 'Hugging Face', 'Scikit-learn', 'XGBoost', 'LightGBM', 'Pandas', 'NumPy', 'spaCy']],
    ['LLMs and agents', ['Agentic AI', 'RAG', 'Function calling', 'Prompt engineering', 'MCP', 'LangChain', 'LangGraph', 'LlamaIndex', 'OpenAI APIs', 'Ollama', 'Claude', 'OpenAI Codex', 'Cursor']],
    ['Data and tools', ['PostgreSQL', 'ChromaDB', 'HNSW', 'KD-tree', 'FastAPI', 'Flask', 'Streamlit', 'Pydantic', 'cpp-httplib', 'Docker', 'Linux', 'Git', 'AWS SageMaker']]
  ]
};

export const experience = {
  title: 'Experience',
  rows: [
    ['2024 to 2028', 'B.E. Computer Science (Data Science)', 'Bangalore Institute of Technology, CGPA\u00a09.18'],
    ['Jul to Aug 2026', 'Amazon ML Summer School', 'Top 3,000 of more than 134,000 applicants'],
    ['Aug to Sep 2025', 'Website design and deployment intern', 'Prinz Advisory Group, remote']
  ],
  sign: '\u{1329B}', note: 'In the old books the sun crosses the night by boat, in twelve hours. This page has twelve stops, one for each.'
};

export const marks = {
  title: 'How high the water came',
  text: '[Each line on the pillar is a result]',
  rows: [
    ['Hackathon winner', 'Build Fast with AI, among 2,000 teams'],
    ['Top 100 of 22,000 teams', 'Amazon ML Challenge 2026'],
    ['National semi-finalist', 'Flipkart Grid 8.0, 170,000 students'],
    ['350+ problems solved', 'LeetCode', 'https://leetcode.com/u/SomeshSrivastava']
  ],
  sign: '\u{13217}', note: 'A nilometer: stairs and a marked pillar, read every year to see how high the Nile had risen.'
};

export const contact = { title: 'Contact Me', sign: '\u{131FA}', note: '[The figure at every stop is the Night Traveler, made for this page. He comes from Khonsu, a moon god whose name is thought to mean “traveler”.]' };

// The twelve stops in order: section id and its name in the side index
export const hours = [['top', 'Opening'], ...projects.map((p) => [p.id, p.short || p.name]), ['projects', 'All nine projects'], ['skills', 'Skills'], ['experience', 'Experience'], ['results', 'Results'], ['contact', 'Contact']];

const D = [[1e6, 0x13068, 0], [1e5, 0x13190, 0], [1e4, 0x130AD, 1], [1e3, 0x131BC, 1], [100, 0x13362, 1], [10, 0x13386, 1], [1, 0x133FA, 1]];
export function numeral(n) { let s = ''; for (const [v, c, run] of D) { const k = Math.floor(n / v); n -= k * v; if (k) s += run ? String.fromCodePoint(c + k - 1) : String.fromCodePoint(c).repeat(k); } return s; }
