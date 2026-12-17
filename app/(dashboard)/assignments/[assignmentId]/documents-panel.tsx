import Link from "next/link";
import { ConfirmDelete } from "@/components/confirm-delete";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { DocumentRow } from "@/lib/assignments";
import { formatDate } from "@/lib/format";
import { type DocumentKindName, describeSlots, KIND_WORDS, slotsLeft } from "@/lib/limits";
import { deleteDocumentAction, pasteDocumentAction, renameDocumentAction } from "../document-actions";
import { BulkUpload } from "./bulk-upload";
import { PasteDialog, RenameDialog } from "./document-dialogs";
import type { TabName } from "./tabs";

/** The Submissions or References tab: how many slots are left, the upload, and the list. */
export function DocumentsPanel({
  assignmentId,
  kind,
  tab,
  documents,
}: {
  assignmentId: string;
  kind: DocumentKindName;
  tab: TabName;
  documents: DocumentRow[];
}) {
  const left = slotsLeft(kind, documents.length);
  const words = KIND_WORDS[kind];

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-muted-foreground">
          {kind === "SUBMISSION"
            ? "One document per student. Every submission is compared with every other one and with each reference."
            : "Known sources students might have copied from. They are compared with every submission, never with each other."}{" "}
          <span className="font-medium text-foreground">{describeSlots(kind, documents.length)}</span>
        </p>
        <PasteDialog action={pasteDocumentAction.bind(null, assignmentId, kind)} kind={kind} disabled={left === 0} />
      </div>

      <BulkUpload assignmentId={assignmentId} kind={kind} slotsLeft={left} compact={documents.length > 0} />

      {documents.length > 0 && (
        <div className="rounded-xl border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">{words.label}</TableHead>
                <TableHead>File</TableHead>
                <TableHead className="text-right">Words</TableHead>
                <TableHead>Language</TableHead>
                <TableHead>Uploaded</TableHead>
                <TableHead className="w-24 pr-5">
                  <span className="sr-only">Actions</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => (
                <TableRow key={doc.id}>
                  <TableCell className="max-w-56 py-3 pl-5">
                    <Link
                      href={`?tab=${tab}&doc=${doc.id}`}
                      scroll={false}
                      className="block truncate rounded-sm text-[14px] font-medium underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      title={`Read ${doc.label}`}
                    >
                      {doc.label}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-56 truncate text-[13px] text-muted-foreground">
                    {doc.originalFilename ?? "Pasted text"}
                  </TableCell>
                  <TableCell className="text-right font-mono text-[13px] tabular-nums">
                    {doc.wordCount.toLocaleString("en-GB")}
                  </TableCell>
                  <TableCell>
                    {doc.language ? (
                      <span
                        className="inline-flex h-5 items-center rounded-sm border bg-background px-1.5 font-mono text-[11px] font-medium tracking-wide"
                        title={doc.language === "fr" ? "French" : "English"}
                      >
                        {doc.language.toUpperCase()}
                      </span>
                    ) : (
                      <span className="text-[13px] text-muted-foreground" title="Detected on the next analysis run">
                        —
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-[13px] text-muted-foreground">{formatDate(doc.createdAt)}</TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-0.5">
                      <RenameDialog action={renameDocumentAction.bind(null, doc.id)} kind={kind} label={doc.label} />
                      <ConfirmDelete
                        title={`Delete ${doc.label}?`}
                        description={`The ${words.one} leaves this assignment, and its text is gone for good. Past results keep its name and scores.`}
                        action={deleteDocumentAction.bind(null, doc.id)}
                        doneMessage={`${kind === "SUBMISSION" ? "Submission" : "Reference"} deleted.`}
                        label={`Delete ${doc.label}`}
                        iconOnly
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
