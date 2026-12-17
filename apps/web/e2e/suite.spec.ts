import { expect, test, type Page } from "@playwright/test";

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

/**
 * The main path of every workspace the test account belongs to: each section in the side menu
 * opens, shows its heading, and raises no error. Read-only, so it is safe against shared data.
 */
test.describe("signed in", () => {
  // In CI these must run: a missing account there is a broken pipeline, not a reason to skip.
  test.skip(!process.env.CI && (!email || !password), "Set E2E_EMAIL and E2E_PASSWORD to run the signed-in tests.");
  test.beforeAll(() => {
    if (!email || !password) throw new Error("E2E_EMAIL and E2E_PASSWORD are not set.");
  });
  test.describe.configure({ mode: "serial" });

  let page: Page;
  const pageErrors: string[] = [];

  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage();
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto("/login");
    // The first-run tour covers the page until it is finished or skipped. It has its own test
    // below; everywhere else this account counts as having seen it.
    await page.evaluate(() => {
      document.cookie = "gp_tour_seen=1; path=/; max-age=31536000; samesite=lax";
    });
    const form = page.locator('form:has(input[name="password"])');
    await form.locator('input[name="email"]').fill(email ?? "");
    await form.locator('input[name="password"]').fill(password ?? "");
    await form.locator('button[type="submit"]').click();
    await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 45_000 });
  });

  test.afterAll(async () => {
    await page.close();
  });

  const menu = () => page.locator('nav[aria-label="Business Suite sections"]');
  /** Open a suite page and wait until it is interactive, so a click is never lost to a page still loading. */
  async function open(path: string) {
    const response = await page.goto(path);
    await page.locator("html[data-ready]").waitFor();
    return response;
  }
  const header = () => page.locator("header");

  /** The businesses listed under Settings → Your businesses, demos included. */
  async function listBusinesses(): Promise<string[]> {
    await open("/settings");
    const demos = page.locator("#businesses details > summary");
    if (await demos.count()) await demos.first().click();
    // Only businesses that can be worked in: the current one and those with a Switch button.
    // A closed business is listed in the same card but cannot be switched to.
    return page
      .locator("#businesses li")
      .filter({ has: page.locator('button[aria-label^="Switch to"], :text("You are here")') })
      .locator("span.truncate")
      .allTextContents();
  }

  /** Switch the way a person does: Settings → Your businesses → Switch. */
  async function switchTo(business: string) {
    await open("/settings");
    if ((await header().getByText(business, { exact: true }).count()) > 0) return;
    const demos = page.locator("#businesses details > summary");
    if (await demos.count()) await demos.first().click();
    // The page streams in, so the list can be on screen a moment before its buttons are wired.
    // Press until the switch takes, as a person would.
    await expect(async () => {
      if (new URL(page.url()).pathname !== "/") {
        const button = page.getByRole("button", { name: `Switch to ${business}` });
        if (await button.isEnabled().catch(() => false)) await button.click({ timeout: 2_000 }).catch(() => {});
      }
      await page.waitForURL((url) => url.pathname === "/", { timeout: 6_000 });
    }).toPass({ timeout: 60_000 });
    await page.locator("html[data-ready]").waitFor();
    await expect(header().getByText(business, { exact: true })).toBeVisible();
  }

  /** The business of a given kind among the account's businesses, by its workspace label. */
  async function businessOfKind(label: string): Promise<string | null> {
    await open("/settings");
    const demos = page.locator("#businesses details > summary");
    if (await demos.count()) await demos.first().click();
    const row = page.locator("#businesses li").filter({ hasText: label }).first();
    return (await row.count()) ? row.locator("span.truncate").textContent() : null;
  }

  test("the account lands on a workspace home with its menu", async () => {
    await open("/");
    await expect(page.locator("h1")).toBeVisible();
    await expect(menu().getByRole("link").first()).toBeVisible();
    // The top bar says where you are; changing business is done in Settings.
    await expect(header().locator("select")).toHaveCount(0);
  });

  test("every section of every workspace opens", async () => {
    test.setTimeout(5 * 60_000);
    const businesses = await listBusinesses();
    expect(businesses.length).toBeGreaterThan(0);

    for (const business of businesses) {
      await switchTo(business);
      await open("/");
      const links = await menu()
        .getByRole("link")
        .evaluateAll((anchors) =>
          anchors.map((a) => ({ href: a.getAttribute("href") ?? "", label: a.textContent ?? "" })),
        );
      // Every workspace has at least a home, an inbox, a till and settings.
      expect(links.map((link) => link.href)).toEqual(expect.arrayContaining(["/", "/inbox", "/till", "/settings"]));

      for (const link of links) {
        await test.step(`${business}: ${link.label.trim()}`, async () => {
          const response = await open(link.href);
          expect(response?.status(), `${link.href} status`).toBe(200);
          await expect(page.locator("h1").first()).toBeVisible();
          await expect(page.getByText("We couldn't load the Business Suite")).toHaveCount(0);
        });
      }
    }
    expect(pageErrors, "errors thrown in the browser").toEqual([]);
  });

  test("a court can be added, renamed and deleted, and a booked court is kept", async () => {
    const club = await businessOfKind("Clubdash");
    test.skip(!club, "This account has no club workspace.");
    await switchTo(club ?? "");
    await open("/schedule");
    const name = `E2E Court ${Date.now() % 100000}`;
    const row = (label: string) => page.locator("li").filter({ hasText: label });

    const add = page.locator("form").filter({ has: page.getByRole("button", { name: "Add court" }) });
    await expect(async () => {
      await add.locator('input[name="name"]').fill(name);
      await add.getByRole("button", { name: "Add court" }).click();
      await expect(row(name)).toBeVisible({ timeout: 8_000 });
    }).toPass({ timeout: 45_000 });

    await row(name).locator("summary").click();
    await row(name).locator('input[name="name"]').fill(`${name} B`);
    await row(name).getByRole("button", { name: "Save" }).click();
    await expect(row(`${name} B`)).toBeVisible();

    await page.getByRole("button", { name: `Delete ${name} B` }).click();
    await page.getByRole("button", { name: "Yes, delete" }).click();
    await expect(row(`${name} B`)).toHaveCount(0, { timeout: 30_000 });

    // A court with bookings on record cannot be deleted; the suite says to switch it off instead.
    const booked = page.getByRole("button", { name: "Delete Main Court" });
    if (await booked.count()) {
      await booked.click();
      await page.getByRole("button", { name: "Yes, delete" }).click();
      await expect(page.getByText("has bookings on record")).toBeVisible();
      await expect(row("Main Court").first()).toBeVisible();
    }
  });

  test("a contact can be added, corrected and removed", async () => {
    await open("/members");
    const name = `E2E Person ${Date.now() % 100000}`;
    const add = page.locator("form").filter({ has: page.locator('input[name="fullName"]') });
    const row = (label: string) => page.locator("tr").filter({ hasText: label });
    await expect(async () => {
      if ((await row(name).count()) === 0) {
        await add.locator('input[name="fullName"]').fill(name);
        await add.locator('button[type="submit"]').click();
      }
      await expect(row(name)).toBeVisible({ timeout: 8_000 });
    }).toPass({ timeout: 45_000 });

    await row(name).locator("summary").click();
    await row(name).locator('input[name="name"]').fill(`${name} Jr`);
    await row(name).locator('input[name="phone"]').fill("09170000000");
    await row(name).getByRole("button", { name: "Save" }).click();
    await expect(row(`${name} Jr`)).toBeVisible();

    await page.getByRole("button", { name: `Remove ${name} Jr` }).click();
    await page.getByRole("button", { name: "Yes, remove" }).click();
    // The list reloads after the removal; give a slow backend time to answer.
    await expect(row(`${name} Jr`)).toHaveCount(0, { timeout: 30_000 });
  });

  /** Press a button that asks first, then confirm. Retries the first press until the page responds. */
  async function confirmAction(label: string, yes: string) {
    await expect(async () => {
      const confirm = page.getByRole("button", { name: yes });
      if ((await confirm.count()) === 0)
        await page.getByRole("button", { name: label }).first().click({ timeout: 3_000 });
      await expect(confirm).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 45_000 });
    await page.getByRole("button", { name: yes }).click();
  }

  const businessName = `E2E Gym ${Date.now() % 100000}`;

  test("a business can be opened, closed and reopened", async () => {
    await page.goto("/welcome?new=1");
    await expect(async () => {
      if (new URL(page.url()).pathname === "/welcome") {
        await page.locator('input[name="name"]').fill(businessName);
        await page.locator('input[name="kind"][value="GYM"]').check();
        await page.locator('input[name="acceptTerms"]').check();
        await page.locator('form:has(input[name="acceptTerms"]) button[type="submit"]').click();
      }
      await page.waitForURL((url) => url.pathname === "/", { timeout: 10_000 });
    }).toPass({ timeout: 60_000 });
    await expect(header().getByText(businessName, { exact: true })).toBeVisible();

    await open("/settings");
    await confirmAction("Close this business", "Yes, close it");
    // Closing leaves the suite in another business; the closed one is listed, not lost.
    await expect(header().getByText(businessName, { exact: true })).toHaveCount(0, { timeout: 30_000 });
    await open("/settings");
    const closed = page.locator("#businesses li").filter({ hasText: businessName });
    await expect(closed).toContainText("Closed");

    await expect(async () => {
      const confirm = page.getByRole("button", { name: "Yes, reopen" });
      if ((await confirm.count()) === 0) await closed.getByRole("button", { name: "Reopen" }).click({ timeout: 3_000 });
      await expect(confirm).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 45_000 });
    await page.getByRole("button", { name: "Yes, reopen" }).click();
    await expect(header().getByText(businessName, { exact: true })).toBeVisible({ timeout: 30_000 });
  });

  /**
   * Nothing in the app creates demo workspaces any more: they are scaffolding for these tests,
   * made straight in the database (see prepare-local.mjs). This puts back the ones a test removed.
   */
  async function recreateDemoWorkspaces() {
    const apiUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!apiUrl || !anonKey) throw new Error("NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not set.");
    const post = async (path: string, bearer: string, body: object) => {
      const response = await fetch(`${apiUrl}${path}`, {
        method: "POST",
        headers: { apikey: anonKey, Authorization: `Bearer ${bearer}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error(`${path} failed with ${response.status}`);
      return (await response.json()) as unknown;
    };
    const session = (await post("/auth/v1/token?grant_type=password", anonKey, { email, password })) as {
      access_token: string;
    };
    await post("/rest/v1/rpc/create_demo_venue", session.access_token, {});
  }

  test("demo workspaces can be removed, and the app offers no way to open them", async () => {
    await switchTo(businessName);
    await open("/settings");
    await expect(page.locator("#businesses")).toContainText("(Demo)");
    await confirmAction("Remove the demo workspaces", "Yes, remove them");
    await page.waitForURL((url) => url.pathname === "/", { timeout: 30_000 });
    await open("/settings");
    await expect(page.locator("#businesses")).not.toContainText("(Demo)");

    await expect(page.getByRole("button", { name: /demo/i })).toHaveCount(0);

    // Put the test scaffolding back for the tests that follow.
    await recreateDemoWorkspaces();
    await open("/settings");
    expect((await listBusinesses()).filter((name) => name.includes("(Demo)")).length).toBe(4);

    // Leave the account as it started: the test business closed and out of the way.
    await switchTo(businessName);
    await open("/settings");
    await confirmAction("Close this business", "Yes, close it");
    await expect(header().getByText(businessName, { exact: true })).toHaveCount(0, { timeout: 30_000 });
  });

  test("the tour can be replayed from Settings, walked through and skipped", async () => {
    await open("/settings");
    const tour = page.getByRole("dialog");
    await expect(tour).toHaveCount(0);
    await page.getByRole("button", { name: "Take the tour" }).click();
    await expect(tour).toContainText("Step 1 of");
    await expect(tour).toContainText("Welcome to");

    // The second stop points at the first menu item and names it.
    // (The menu's very first link is the logo, so look for the first section instead.)
    const firstItem = (await menu().locator("a[data-tour]").first().innerText()).trim();
    await tour.getByRole("button", { name: "Next", exact: true }).click();
    await expect(tour).toContainText("Step 2 of");
    await expect(tour.getByRole("heading")).toHaveText(firstItem);
    await tour.getByRole("button", { name: "Back", exact: true }).click();
    await expect(tour).toContainText("Step 1 of");

    await tour.getByRole("button", { name: "Skip tour" }).click();
    await expect(tour).toHaveCount(0);
    // Skipping is remembered: the tour does not open by itself on the next page.
    await open("/");
    await expect(tour).toHaveCount(0);
  });

  test("a teammate can be invited by email, and the invitation withdrawn", async () => {
    await open("/settings");
    const address = `invited-${Date.now()}@example.test`;
    await page.getByLabel("Email or GetPhysical username").fill(address);
    await page.getByRole("button", { name: "Add to team" }).click();
    await expect(page.getByText("Invitation saved.")).toBeVisible();
    const waiting = page.getByRole("listitem").filter({ hasText: address });
    await expect(waiting).toBeVisible();

    await confirmAction(`Withdraw the invitation for ${address}`, "Yes, withdraw");
    await expect(waiting).toHaveCount(0);

    // Both steps are in the team activity log, newest first, with what was done and to whom.
    await page.getByRole("link", { name: "See what the team has changed" }).click();
    await expect(page.getByRole("heading", { name: "Team activity" })).toBeVisible();
    const entries = page.getByRole("listitem").filter({ hasText: address });
    await expect(entries.filter({ hasText: "Withdrew or declined a team invitation" })).toBeVisible();
    await expect(entries.filter({ hasText: "Invited a teammate by email" })).toBeVisible();
  });

  test("a problem can be reported, and the team's report inbox stays hidden", async () => {
    await open("/");
    await page.getByRole("link", { name: "Report a problem" }).click();
    await expect(page.getByRole("heading", { name: "Report a problem" })).toBeVisible();

    await page.getByRole("button", { name: "Send to GetPhysical" }).click();
    await expect(page.getByText("Choose what it's about")).toBeVisible();

    await page.getByLabel("What is it about?").selectOption("BUG");
    await page.getByLabel("What happened?").fill("The schedule page scrolls back to the top after saving.");
    await page.getByRole("button", { name: "Send to GetPhysical" }).click();
    await expect(page.getByText("Sent. Thank you.")).toBeVisible();

    // The inbox is for the GetPhysical team only; anyone else is told it does not exist.
    const response = await page.goto("/admin/reports");
    expect(response?.status()).toBe(404);
  });

  test("a section outside the workspace is not found", async () => {
    await open("/");
    const hrefs = await menu()
      .getByRole("link")
      .evaluateAll((anchors) => anchors.map((a) => a.getAttribute("href")));
    const outside = ["/classes", "/schedule", "/clients", "/events"].find((href) => !hrefs.includes(href));
    test.skip(!outside, "This workspace has every section.");
    const response = await page.goto(outside ?? "/");
    expect(response?.status()).toBe(404);
  });

  test("signing out returns to the sign-in page and locks the suite", async () => {
    await open("/");
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.waitForURL(/\/login/);
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/login\?next=%2Fsettings$/);
  });
});
