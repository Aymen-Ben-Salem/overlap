# Overlap

A private, local plagiarism-detection dashboard for teachers. Upload a class's
submissions, compare every pair, and see exactly which passages were copied.

A teacher creates **courses** and **assignments**, uploads up to 40
**submissions** per assignment (PDF, DOCX, TXT or pasted text) and, optionally,
up to 10 **references**: known sources students might have copied from. One
click on **Run analysis** compares every submission with every other one and
with each reference, in about a second, entirely on the teacher's machine.
Nothing is sent to a third-party service.

Each run is saved. It shows a ranked table of pairs with a **Risk Level**
(High, Suspicious or Clear), a heatmap of the class, summary numbers and a CSV
export. Opening a pair shows both texts side by side with the shared passages
highlighted: click a highlight and the other text scrolls to its counterpart.
The Overview page sums up the whole workspace, and every past run stays in the
assignment's history exactly as it was.

Built with Next.js (App Router), TypeScript, Prisma + SQLite, Tailwind CSS and shadcn/ui.

## Setup

Requires Node.js 22 or newer.

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # SQLite database at prisma/dev.db
npx prisma migrate dev      # creates the database
npm run db:seed             # demo account with sample essays
npm run dev                 # http://localhost:3000
```

Then open the demo assignment and click **Run analysis**.

Log in with the demo account, **demo@overlap.test** / **overlap-demo**, or create
your own on the register page. The demo has one course and one assignment with
12 essays and 1 reference. Some essays copy each other on purpose: a verbatim
copy, a lightly reworded copy, a sentence-shuffled copy, a paragraph taken
from the reference, and a French pair. The rest are clean essays on the same
topic. Running the seed again resets the demo account.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm test` | Vitest |
| `npm run db:migrate` | Apply schema changes |
| `npm run db:reset` | Drop and recreate the database, then re-seed the demo |
| `npm run db:seed` | Create (or reset) the demo account |

## How the detection works

The analysis engine lives in `lib/analysis/`. It is a pure module: no database,
no I/O, no framework. Its tests (`npm test`) call only its public functions
(`analyze`, `findMatches`, `riskLevel`, `detectLanguage`) with real texts.

### 1. Normalize

Each text is split into words, keeping each word's position in the original
text (so passages can be highlighted later). Every word is lowercased, its
accents are removed (Unicode NFD, then the combining marks are dropped),
punctuation goes, and the ligatures œ, æ and ß become oe, ae and ss. "Cœur",
"coeur" and "COEUR!" are now the same word.

*Why:* changing capitals, punctuation or accents is the cheapest disguise.
After this step it changes nothing.

### 2. Drop the stop-words

Very common words ("the", "of", "is", "le", "de", "est"…) are removed, using
the English and French lists together. Each document is also tagged EN or FR,
from which list its words hit most often.

*Why:* every essay shares these words, so they would make unrelated texts look
alike. Swapping one filler word for another is also a common disguise. Both
lists are used on every text so an English passage pasted into a French essay
still lines up with its source.

### 3. Cut into 5-word shingles

The remaining words are cut into overlapping windows of five: words 1–5, 2–6,
3–7 and so on. Each window (a *shingle*) is hashed to a 32-bit number (FNV-1a),
and each document becomes a set of these numbers.

*Why:* two students can easily share a word or a pair of words by chance, but
five content words in the same order almost never happen independently. A
shingle shared by two documents is a strong sign of copied text. Because a set
has no order, shuffling the sentences of a copied essay doesn't hide it.

### 4. Containment: the score

For a pair of documents A and B:

- **Containment A→B** = shared shingles ÷ A's shingles: how much of A is found in B.
- **Containment B→A** = shared shingles ÷ B's shingles: how much of B is found in A.
- **Score** = the larger of the two.

The Score is compared with the teacher's thresholds (by default 50% for
**High** and 25% for **Suspicious**, changeable in Settings). The Risk Level is
never stored: it is worked out from the saved score each time, so new
thresholds relabel old results straight away.

*Why containment, and why the larger direction:* a common alternative, the
Jaccard similarity (shared ÷ all shingles of both), is diluted by length. If a
student pastes a whole 200-word essay into their own 1,000-word essay, Jaccard
says about 20% similar. Containment says the short essay is 100% inside the
long one, which is what the teacher needs to know. Taking the larger direction
catches copying whichever document did it.

To stay fast, the engine builds an inverted index from each shingle to the
documents that contain it, so only shingles that are actually shared are
counted. 40 essays of 1,000 words (780 pairs) take well under a second.

### 5. Topic similarity: shown, never decisive

Alongside the score, each pair gets a **topic similarity**: the cosine
similarity of the two documents' TF-IDF vectors (how much vocabulary they share,
weighted towards words that are rare in this assignment).

*Why it is only shown:* every essay on "phones in the classroom" talks about
phones, attention and schools, so topic similarity is high for honest essays
too. It answers "are these about the same thing?", not "was this copied?". It
is useful context next to the score (a high topic similarity with a score of
0% means two students wrote on the same subject independently), but it never
decides the Risk Level. In the demo, the clean essays share some topic
similarity with everyone, yet all score Clear.

### 6. Matches: the highlights

When a pair is opened, `findMatches` looks for the shingles the two texts
share, merges neighbouring and overlapping ones into continuous passages, and
maps them back to character positions in the original texts. These become the
highlights of the compare view. They are computed on demand and never stored.

## Screenshots

_Screenshots of the Overview, the Results tab and the compare view go here._
