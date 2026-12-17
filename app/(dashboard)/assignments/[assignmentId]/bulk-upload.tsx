"use client";

import { useId, useRef, useState, useTransition } from "react";
import { CircleAlert, FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { UploadDraft } from "@/lib/documents/drafts";
import { ACCEPTED_EXTENSIONS, MAX_FILE_BYTES, MIN_WORDS } from "@/lib/documents/rules";
import { plural } from "@/lib/format";
import { type DocumentKindName, KIND_WORDS, MAX_DOCUMENTS } from "@/lib/limits";
import { cn } from "@/lib/utils";
import { parseUploadAction, saveUploadAction } from "../document-actions";

const ACCEPT = ACCEPTED_EXTENSIONS.join(",");

/**
 * Bulk upload in two steps (spec, Interactions): drop files → the server
 * reads them and returns drafts → the teacher fixes names and confirms →
 * only then are they saved. `compact` is the slim bar above a filled table.
 */
export function BulkUpload({
  assignmentId,
  kind,
  slotsLeft,
  compact = false,
}: {
  assignmentId: string;
  kind: DocumentKindName;
  slotsLeft: number;
  compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const hintId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<UploadDraft[] | null>(null);
  const [parsing, startParsing] = useTransition();
  const words = KIND_WORDS[kind];
  const full = slotsLeft === 0;

  function upload(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (inputRef.current) inputRef.current.value = "";
    if (files.length === 0 || full) return;
    if (files.length > MAX_DOCUMENTS[kind]) {
      setError(`You picked ${files.length} files. An assignment holds at most ${MAX_DOCUMENTS[kind]} ${words.many}.`);
      return;
    }
    setError(null);
    const formData = new FormData();
    for (const file of files) formData.append("files", file);
    startParsing(async () => {
      const result = await parseUploadAction(assignmentId, kind, formData);
      if ("error" in result) setError(result.error);
      else setDrafts(result.drafts);
    });
  }

  return (
    <>
      <div
        onDragOver={(event) => {
          if (full) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          upload(event.dataTransfer.files);
        }}
        className={cn(
          "rounded-xl border border-dashed bg-card/60 transition-colors",
          dragging && "border-primary bg-primary/5",
          full && "opacity-70",
          compact
            ? "flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            : "flex flex-col items-center px-6 py-12 text-center",
        )}
      >
        {!compact && (
          <div className="mb-5 grid size-11 place-items-center rounded-lg border bg-background text-primary">
            <FileUp className="size-5" aria-hidden="true" />
          </div>
        )}
        <div className={cn(!compact && "max-w-md")}>
          <p className={cn("font-medium", compact ? "text-[14px]" : "text-[17px] font-semibold")}>
            {parsing ? "Reading files…" : `Drop ${words.many} here`}
          </p>
          <p id={hintId} className="mt-1 text-[13px] text-muted-foreground">
            PDF, DOCX or TXT, up to {MAX_FILE_BYTES / 1024 / 1024} MB and at least {MIN_WORDS} words each.
            {kind === "SUBMISSION" && " Names are filled in from the filenames, and you check them before saving."}
          </p>
        </div>
        <div className={cn(!compact && "mt-6")}>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={(event) => upload(event.target.files)}
          />
          <Button
            type="button"
            variant={compact ? "outline" : "default"}
            disabled={parsing || full}
            aria-describedby={hintId}
            onClick={() => inputRef.current?.click()}
          >
            {parsing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <FileUp aria-hidden="true" />}
            {parsing ? "Reading…" : "Choose files"}
          </Button>
        </div>
        {error && (
          <p role="alert" className="flex w-full items-start justify-center gap-1.5 text-[13px] font-medium text-invalid">
            <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>

      {drafts && (
        <ReviewDialog
          assignmentId={assignmentId}
          kind={kind}
          slotsLeft={slotsLeft}
          initialDrafts={drafts}
          onClose={() => setDrafts(null)}
        />
      )}
    </>
  );
}

/** Step 2: check the names, drop what shouldn't go in, then save. */
function ReviewDialog({
  assignmentId,
  kind,
  slotsLeft,
  initialDrafts,
  onClose,
}: {
  assignmentId: string;
  kind: DocumentKindName;
  slotsLeft: number;
  initialDrafts: UploadDraft[];
  onClose: () => void;
}) {
  const [drafts, setDrafts] = useState(initialDrafts);
  const [error, setError] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();
  const words = KIND_WORDS[kind];

  const ready = drafts.filter((d) => d.ok);
  const rejected = drafts.length - ready.length;
  const blankNames = ready.filter((d) => !d.label.trim()).length;
  const over = ready.length - slotsLeft;
  const canSave = ready.length > 0 && over <= 0 && blankNames === 0 && !saving;

  function rename(key: string, label: string) {
    setDrafts((current) => current.map((d) => (d.key === key ? { ...d, label } : d)));
  }

  function remove(key: string) {
    setDrafts((current) => current.filter((d) => d.key !== key));
  }

  function save() {
    setError(null);
    startSaving(async () => {
      const result = await saveUploadAction(
        assignmentId,
        kind,
        ready.map((d) => ({
          label: d.label,
          text: d.ok ? d.text : "",
          originalFilename: d.filename,
          mimeType: d.mimeType,
          sizeBytes: d.sizeBytes,
        })),
      );
      if ("error" in result) {
        setError(result.error);
        return;
      }
      toast.success(`Saved ${plural(result.count, words.one, words.many)}.`);
      onClose();
    });
  }

  let summary = `${plural(ready.length, "file")} ready to save`;
  if (rejected) summary += `, ${rejected} can't be used and won't be saved`;
  summary += `. ${plural(slotsLeft, "slot")} left.`;

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent className="flex max-h-[88vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Check the {words.many} before saving</DialogTitle>
          <DialogDescription>
            {kind === "SUBMISSION"
              ? "Each name was worked out from its filename. Fix any that are wrong. Nothing is saved until you confirm."
              : "Each title was worked out from its filename. Fix any that are wrong. Nothing is saved until you confirm."}
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-4 min-h-0 flex-1 overflow-y-auto border-y">
          {drafts.length === 0 ? (
            <p className="px-4 py-10 text-center text-[14px] text-muted-foreground">
              Every file was removed. Close this and choose files again.
            </p>
          ) : (
            <ul className="divide-y">
              {drafts.map((draft) => (
                <DraftRow
                  key={draft.key}
                  draft={draft}
                  labelName={words.label}
                  onRename={(label) => rename(draft.key, label)}
                  onRemove={() => remove(draft.key)}
                />
              ))}
            </ul>
          )}
        </div>

        <div className="grid gap-1.5 text-[13px]">
          <p className="text-muted-foreground">{summary}</p>
          {over > 0 && (
            <p className="flex items-start gap-1.5 font-medium text-invalid">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              Only {plural(slotsLeft, "slot")} left: remove {plural(over, "file")} to save the rest.
            </p>
          )}
          {blankNames > 0 && (
            <p className="flex items-start gap-1.5 font-medium text-invalid">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              Fill in every {words.label.toLowerCase()} before saving.
            </p>
          )}
          {error && (
            <p role="alert" className="flex items-start gap-1.5 font-medium text-invalid">
              <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Discard
          </Button>
          <Button onClick={save} disabled={!canSave}>
            {saving && <Loader2 className="animate-spin" aria-hidden="true" />}
            {saving ? "Saving…" : `Save ${plural(ready.length, words.one, words.many)}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DraftRow({
  draft,
  labelName,
  onRename,
  onRemove,
}: {
  draft: UploadDraft;
  labelName: string;
  onRename: (label: string) => void;
  onRemove: () => void;
}) {
  const blank = draft.ok && !draft.label.trim();
  return (
    <li className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]")}>
      <div className="min-w-0">
        {draft.ok ? (
          <Input
            value={draft.label}
            onChange={(event) => onRename(event.target.value)}
            aria-label={`${labelName} for ${draft.filename}`}
            aria-invalid={blank || undefined}
          />
        ) : (
          <p className="truncate text-[14px] text-muted-foreground line-through decoration-muted-foreground/50">
            {draft.label || draft.filename}
          </p>
        )}
      </div>
      <div className="col-start-1 min-w-0 text-[13px] sm:col-start-2 sm:row-start-1">
        <p className="truncate text-muted-foreground" title={draft.filename}>
          {draft.filename}
        </p>
        {draft.ok ? (
          <p className="font-mono text-[12px] tabular-nums text-muted-foreground">
            {plural(draft.wordCount, "word")} · {draft.language.toUpperCase()}
          </p>
        ) : (
          <p className="flex items-start gap-1.5 font-medium text-invalid">
            <CircleAlert className="mt-px size-3.5 shrink-0" aria-hidden="true" />
            {draft.reason}
          </p>
        )}
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1"
        onClick={onRemove}
        aria-label={`Remove ${draft.filename}`}
        title="Remove"
      >
        <X aria-hidden="true" />
      </Button>
    </li>
  );
}
