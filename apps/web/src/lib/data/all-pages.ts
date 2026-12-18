import "server-only";

/** Rows the database API hands back per request; longer answers come page by page. */
export const PAGE_SIZE = 1000;

/**
 * Reads every page of a query. The query must have a unique order (add the row's id last), or
 * rows that tie could appear twice or be skipped across pages.
 */
export async function readAllPages<Row, Failure>(
  page: (from: number, to: number) => PromiseLike<{ data: Row[] | null; error: Failure | null }>,
): Promise<{ data: Row[]; error: Failure | null }> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) return { data: rows, error };
    rows.push(...(data ?? []));
    if ((data ?? []).length < PAGE_SIZE) return { data: rows, error: null };
  }
}
