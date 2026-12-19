"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { PenSquare, Search, X } from "lucide-react";
import { businessTieLabel, type BusinessContact } from "sodia-core";
import { openBusinessConversation, searchBusinessContacts } from "../../app/actions/message-search";
import { initialsOf } from "../../lib/format";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/states";

interface NewMessageDialogProps {
  open: boolean;
  onClose: () => void;
  /** The chat with the chosen person is open and ready to write in. */
  onOpened: (conversationId: string) => void;
}

type Search =
  { status: "loading" } | { status: "done"; people: BusinessContact[] } | { status: "error"; message: string };

/** Find a member or client by name or @username (or pick a suggestion) and open the chat with them. */
export function NewMessageDialog({ open, onClose, onOpened }: NewMessageDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<Search>({ status: "loading" });
  const [openError, setOpenError] = useState<string | null>(null);
  const [opening, startOpening] = useTransition();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
    if (open) {
      setQuery("");
      setOpenError(null);
    }
  }, [open]);

  // Suggestions with nothing typed; matches as you type, a moment after the last key.
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setSearch({ status: "loading" });
    const timer = setTimeout(
      () =>
        void searchBusinessContacts(query).then((result) => {
          if (cancelled) return;
          setSearch(result.ok ? { status: "done", people: result.data } : { status: "error", message: result.message });
        }),
      query ? 250 : 0,
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query]);

  const choose = (person: BusinessContact) => {
    setOpenError(null);
    startOpening(async () => {
      const result = await openBusinessConversation(person.id);
      if (!result.ok) return setOpenError(result.message);
      onOpened(result.data);
      onClose();
    });
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="new-message-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-2xl border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-6 py-4">
        <h2 id="new-message-title" className="flex items-center gap-2 text-lg font-bold">
          <PenSquare size={18} aria-hidden /> New message
        </h2>
        <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose}>
          <X size={18} aria-hidden />
        </Button>
      </div>
      <div className="grid gap-3 px-6 pt-4">
        <label className="relative block">
          <span className="sr-only">Search members and clients</span>
          <Search size={16} aria-hidden className="absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name or @username"
            maxLength={60}
            autoComplete="off"
            className="pl-9"
            autoFocus
          />
        </label>
        <p className="text-sm font-semibold text-muted-foreground">{query.trim() ? "Results" : "Suggested"}</p>
      </div>
      <div className="max-h-[22rem] min-h-[10rem] overflow-y-auto px-3 pb-4" aria-busy={search.status === "loading"}>
        {search.status === "loading" && (
          <div className="grid gap-2 px-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14" />
            ))}
          </div>
        )}
        {search.status === "error" && (
          <p role="alert" className="px-3 py-6 text-center text-sm text-danger">
            {search.message}
          </p>
        )}
        {search.status === "done" && search.people.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-muted-foreground">
            {query.trim()
              ? `Nobody called "${query.trim()}" among your members, clients and bookings.`
              : "When people join, book or sign up with you, they show up here to message."}
          </p>
        )}
        {search.status === "done" && search.people.length > 0 && (
          <ul>
            {search.people.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  disabled={opening}
                  onClick={() => choose(person)}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted disabled:opacity-60"
                >
                  <span
                    className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-bold"
                    aria-hidden
                  >
                    {initialsOf(person.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{person.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {person.username ? `@${person.username}` : "No username"}
                    </span>
                  </span>
                  <Badge>{businessTieLabel(person.tie)}</Badge>
                </button>
              </li>
            ))}
          </ul>
        )}
        {openError && (
          <p role="alert" className="px-3 pt-2 text-sm text-danger">
            {openError}
          </p>
        )}
      </div>
    </dialog>
  );
}
