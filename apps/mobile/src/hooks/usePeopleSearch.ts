import { useEffect, useRef, useState } from "react";
import { peopleSearchReady, type PersonResult } from "sodia-core";
import { searchPeople } from "../services/peopleService";

export type PeopleSearchState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "results"; people: PersonResult[] }
  | { status: "error" | "signed_out" | "offline"; message: string };

/** People matching what is typed, looked up 300 ms after typing stops; older answers are ignored. */
export function usePeopleSearch(query: string, enabled = true): PeopleSearchState & { retry: () => void } {
  const [state, setState] = useState<PeopleSearchState>({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    if (!enabled || !peopleSearchReady(query)) {
      setState({ status: "idle" });
      return;
    }
    const ticket = ++latest.current;
    setState({ status: "loading" });
    const timer = setTimeout(() => {
      void searchPeople(query).then((result) => {
        if (ticket !== latest.current) return;
        if (result.ok) setState({ status: "results", people: result.data });
        else
          setState({
            status: result.reason === "signed_out" ? "signed_out" : result.reason === "offline" ? "offline" : "error",
            message: result.message,
          });
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [query, enabled, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}
