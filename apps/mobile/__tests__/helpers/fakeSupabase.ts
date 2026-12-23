/**
 * A stand-in for the Supabase client that records what the app asks for and
 * answers from canned rows, so the member ↔ venue flows can be exercised
 * without a network. It applies `eq`, `in`, `gt`, `gte`, `lt`, `lte`, `is` and `not like` filters (times compared as times), and inserts, upserts, updates and deletes rows, like PostgREST does.
 */
type Row = Record<string, unknown>;
type Reply = { data: unknown; error: { message: string; code?: string } | null };

export interface RecordedQuery {
  table: string;
  columns: string;
  filters: { op: string; column: string; value: unknown }[];
  orderBy: string[];
}

export interface FakeBackend {
  /** Rows per table. */
  tables: Record<string, Row[]>;
  /** Answers per RPC name. */
  rpc: Record<string, (args: Record<string, unknown>) => Reply>;
  /** Tables that answer with an error instead of rows. */
  failing: Record<string, string>;
  userId: string | null;
  /** Everything asked so far. */
  queries: RecordedQuery[];
  /** Files uploaded to storage, by bucket and path. */
  uploads: { bucket: string; path: string; contentType?: string }[];
  rpcCalls: { name: string; args: Record<string, unknown> }[];
  /** Realtime channels joined, and broadcasts sent on them. */
  channels: { topic: string; isPrivate: boolean; removed: boolean }[];
  broadcasts: { topic: string; event: string; payload: unknown }[];
  /** Broadcast listeners, to deliver an event as if someone else sent it. */
  listeners: { topic: string; event: string; callback: (message: { payload: unknown }) => void }[];
}

export function createFakeBackend(initial: Partial<FakeBackend> = {}): FakeBackend {
  return {
    tables: {},
    rpc: {},
    failing: {},
    userId: "user-1",
    queries: [],
    rpcCalls: [],
    uploads: [],
    channels: [],
    broadcasts: [],
    listeners: [],
    ...initial,
  };
}

/** Hands a broadcast to everyone listening on that topic, as another person's app would. */
export function deliverBroadcast(backend: FakeBackend, topic: string, event: string, payload: unknown): void {
  for (const l of backend.listeners) if (l.topic === topic && l.event === event) l.callback({ payload });
}

/** `demo\_%` → /^demo_.*$/: `%` is any run of characters, `\_` a literal underscore. */
function likeToRegExp(pattern: string): RegExp {
  const source = pattern.replace(/\\_|%|_|[.*+?^${}()|[\]\\]/g, (token) =>
    token === "%" ? ".*" : token === "_" ? "." : token === "\\_" ? "_" : `\\${token}`,
  );
  return new RegExp(`^${source}$`);
}

/** What an insert answers; `.select().single()` returns the new row, as PostgREST does. */
class Inserted implements PromiseLike<Reply> {
  private returning = false;
  constructor(
    private readonly reply: Reply,
    private readonly row: Row | null = null,
  ) {}
  select() {
    this.returning = true;
    return this;
  }
  single() {
    return this;
  }
  then<A = Reply, B = never>(
    onfulfilled?: ((value: Reply) => A | PromiseLike<A>) | null,
    onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    const reply = this.returning && !this.reply.error ? { data: this.row, error: null } : this.reply;
    return Promise.resolve(reply).then(onfulfilled, onrejected);
  }
}

class FakeQuery implements PromiseLike<Reply> {
  private readonly query: RecordedQuery;
  private single = false;
  private max: number | null = null;
  private patch: Record<string, unknown> | null = null;
  private removing = false;
  private returningRows = false;

  constructor(
    private readonly backend: FakeBackend,
    table: string,
  ) {
    this.query = { table, columns: "", filters: [], orderBy: [] };
    backend.queries.push(this.query);
  }

  select(columns: string) {
    this.query.columns = columns;
    // After an update or delete, select() asks for the changed rows back, as PostgREST does.
    if (this.patch || this.removing) this.returningRows = true;
    return this;
  }
  /** Adds a row, like an INSERT. Fails with a unique-violation code when an identical row exists. */
  insert(values: Record<string, unknown>) {
    const failure = this.backend.failing[this.query.table];
    if (failure) return new Inserted({ data: null, error: { message: failure } });
    const rows = (this.backend.tables[this.query.table] ??= []);
    const duplicate = rows.some((row) => Object.entries(values).every(([key, value]) => row[key] === value));
    if (duplicate) return new Inserted({ data: null, error: { message: "duplicate key", code: "23505" } });
    const row: Row = { user_id: this.backend.userId, ...values };
    rows.push(row);
    // The database fills in the id and time; only the returned copy shows them here.
    return new Inserted(
      { data: null, error: null },
      { id: `row-${rows.length}`, created_at: new Date().toISOString(), ...row },
    );
  }
  /** Adds or replaces the row with the same id, like an UPSERT. */
  upsert(values: Record<string, unknown>) {
    const failure = this.backend.failing[this.query.table];
    if (failure) return Promise.resolve<Reply>({ data: null, error: { message: failure } });
    const rows = (this.backend.tables[this.query.table] ?? []).filter((row) => row.id !== values.id);
    this.backend.tables[this.query.table] = [...rows, { user_id: this.backend.userId, ...values }];
    return Promise.resolve<Reply>({ data: null, error: null });
  }
  /** Removes the rows the filters match, like a DELETE. */
  delete() {
    this.removing = true;
    return this;
  }
  gte(column: string, value: unknown) {
    this.query.filters.push({ op: "gte", column, value });
    return this;
  }
  lt(column: string, value: unknown) {
    this.query.filters.push({ op: "lt", column, value });
    return this;
  }
  lte(column: string, value: unknown) {
    this.query.filters.push({ op: "lte", column, value });
    return this;
  }
  /** Changes the rows the filters match, like an UPDATE. */
  update(values: Record<string, unknown>) {
    this.patch = values;
    return this;
  }
  eq(column: string, value: unknown) {
    this.query.filters.push({ op: "eq", column, value });
    return this;
  }
  in(column: string, value: unknown[]) {
    this.query.filters.push({ op: "in", column, value });
    return this;
  }
  gt(column: string, value: unknown) {
    this.query.filters.push({ op: "gt", column, value });
    return this;
  }
  is(column: string, value: unknown) {
    this.query.filters.push({ op: "is", column, value });
    return this;
  }
  not(column: string, operator: string, value: unknown) {
    this.query.filters.push({ op: `not.${operator}`, column, value });
    return this;
  }
  order(column: string) {
    this.query.orderBy.push(column);
    return this;
  }
  limit(count: number) {
    this.max = count;
    return this;
  }
  maybeSingle() {
    this.single = true;
    return this;
  }

  private run(): Reply {
    const failure = this.backend.failing[this.query.table];
    if (failure) return { data: null, error: { message: failure } };
    let rows = (this.backend.tables[this.query.table] ?? []).filter((row) =>
      this.query.filters.every((f) => {
        if (f.op === "eq") {
          // "stamp->>isPR": a field inside a JSON column, compared as text, as PostgREST does.
          const [col, key] = f.column.split("->>");
          if (key === undefined) return row[f.column] === f.value;
          const inner = (row[col!] as Record<string, unknown> | null)?.[key];
          return inner == null ? f.value === null : String(inner) === f.value;
        }
        if (f.op === "in") return (f.value as unknown[]).includes(row[f.column]);
        if (f.op === "not.is") return row[f.column] !== f.value;
        if (f.op === "gte") return Date.parse(String(row[f.column])) >= Date.parse(String(f.value));
        if (f.op === "lt") return Date.parse(String(row[f.column])) < Date.parse(String(f.value));
        if (f.op === "lte") return String(row[f.column] ?? "") <= String(f.value);
        if (f.op === "gt") return String(row[f.column] ?? "") > String(f.value);
        if (f.op === "is") return (row[f.column] ?? null) === f.value;
        if (f.op === "not.like") return !likeToRegExp(String(f.value)).test(String(row[f.column] ?? ""));
        return true;
      }),
    );
    if (this.removing) {
      const doomed = new Set(rows);
      this.backend.tables[this.query.table] = (this.backend.tables[this.query.table] ?? []).filter(
        (row) => !doomed.has(row),
      );
      return { data: this.returningRows ? rows : null, error: null };
    }
    if (this.patch) {
      for (const row of rows) Object.assign(row, this.patch);
      return { data: this.returningRows ? rows : null, error: null };
    }
    for (const column of [...this.query.orderBy].reverse()) {
      rows = [...rows].sort((a, b) => (Number(a[column]) || 0) - (Number(b[column]) || 0));
    }
    if (this.max !== null) rows = rows.slice(0, this.max);
    return { data: this.single ? (rows[0] ?? null) : rows, error: null };
  }

  then<A = Reply, B = never>(
    onfulfilled?: ((value: Reply) => A | PromiseLike<A>) | null,
    onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

/** The subset of the Supabase client the member and venue services use. */
export function createFakeClient(backend: FakeBackend) {
  return {
    from: (table: string) => new FakeQuery(backend, table),
    channel: (topic: string, options?: { config?: { private?: boolean } }) => {
      const joined = { topic, isPrivate: !!options?.config?.private, removed: false };
      backend.channels.push(joined);
      const ch = {
        joined,
        on: (_type: string, filter: { event?: string }, callback: (message: { payload: unknown }) => void) => {
          backend.listeners.push({ topic, event: filter.event ?? "*", callback });
          return ch;
        },
        subscribe: () => ch,
        send: (message: { event: string; payload: unknown }) => {
          backend.broadcasts.push({ topic, event: message.event, payload: message.payload });
          return Promise.resolve("ok");
        },
      };
      return ch;
    },
    removeChannel: (ch: { joined: { removed: boolean; topic: string } }) => {
      ch.joined.removed = true;
      backend.listeners = backend.listeners.filter((l) => l.topic !== ch.joined.topic);
      return Promise.resolve("ok");
    },
    rpc: (name: string, args: Record<string, unknown> = {}) => {
      backend.rpcCalls.push({ name, args });
      const handler = backend.rpc[name];
      return Promise.resolve<Reply>(handler ? handler(args) : { data: null, error: { message: `no rpc ${name}` } });
    },
    storage: {
      from: (bucket: string) => ({
        upload: (path: string, _body: unknown, options?: { contentType?: string }) => {
          const failure = backend.failing[`storage:${bucket}`];
          if (failure) return Promise.resolve({ data: null, error: { message: failure } });
          backend.uploads.push({ bucket, path, contentType: options?.contentType });
          return Promise.resolve({ data: { path }, error: null });
        },
        remove: (paths: string[]) => {
          for (const path of paths) {
            const at = backend.uploads.findIndex((u) => u.bucket === bucket && u.path === path);
            if (at >= 0) backend.uploads.splice(at, 1);
          }
          return Promise.resolve({ data: paths.map((name) => ({ name })), error: null });
        },
        createSignedUrl: (path: string, seconds: number) =>
          Promise.resolve({
            data: { signedUrl: `https://project.supabase.co/storage/v1/object/sign/${bucket}/${path}?ttl=${seconds}` },
            error: null,
          }),
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://project.supabase.co/storage/v1/object/public/${bucket}/${path}` },
        }),
      }),
    },
    auth: {
      getSession: () =>
        Promise.resolve({ data: { session: backend.userId ? { user: { id: backend.userId } } : null } }),
      getUser: () => Promise.resolve({ data: { user: backend.userId ? { id: backend.userId } : null } }),
      signOut: () => Promise.resolve({ error: null }),
    },
  };
}
