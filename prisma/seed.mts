/**
 * `npm run db:seed`: a demo teacher with one course, one assignment, twelve
 * essays and one reference, ready for a first analysis run. Safe to run
 * again: the demo account is deleted and rebuilt each time.
 */

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../lib/generated/prisma/client";
import { checkText } from "../lib/documents/extract";
import { REFERENCE, SUBMISSIONS } from "./demo/essays";

const DEMO = { email: "demo@overlap.test", password: "overlap-demo", name: "Demo Teacher" };

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
const db = new PrismaClient({ adapter: new PrismaLibSql({ url }) });

/**
 * The text goes through the same checks as an upload, so it is stored exactly
 * as an upload would store it. The demo files never existed: their names are
 * given so the table looks like a real class, and their size is left empty.
 */
function document(kind: "SUBMISSION" | "REFERENCE", label: string, filename: string | null, raw: string) {
  const checked = checkText(raw);
  if (!checked.ok) throw new Error(`Demo text "${label}" was rejected: ${checked.rejection}`);
  return {
    kind,
    label,
    originalFilename: filename,
    mimeType: filename ? mimeTypeOf(filename) : null,
    sizeBytes: null,
    text: checked.text,
    wordCount: checked.wordCount,
    language: checked.language,
  };
}

function mimeTypeOf(filename: string): string {
  if (filename.endsWith(".pdf")) return "application/pdf";
  if (filename.endsWith(".docx")) return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  return "text/plain";
}

async function main() {
  await db.user.deleteMany({ where: { email: DEMO.email } });

  await db.user.create({
    data: {
      email: DEMO.email,
      name: DEMO.name,
      passwordHash: await bcrypt.hash(DEMO.password, 10),
      courses: {
        create: {
          name: "SPI2 – Software Engineering",
          code: "SPI2",
          description: "Second-year engineering students. Written work for the communication module.",
          assignments: {
            create: {
              title: "Essay 3 – Phones in the classroom",
              description: "About 200 words: should phones be allowed in lessons? Argue for a school policy.",
              dueDate: new Date("2026-12-12T00:00:00Z"),
              documents: {
                create: [
                  ...SUBMISSIONS.map((s) => document("SUBMISSION", s.label, s.filename, s.text)),
                  document("REFERENCE", REFERENCE.title, null, REFERENCE.text),
                ],
              },
            },
          },
        },
      },
    },
  });

  console.log(`Seeded the demo: 1 course, 1 assignment, ${SUBMISSIONS.length} submissions, 1 reference.`);
  console.log(`Log in with  ${DEMO.email}  /  ${DEMO.password}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
