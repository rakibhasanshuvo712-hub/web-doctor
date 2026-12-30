import { expect, test } from "@playwright/test";

const TEST_ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "rakibhasanshuvo712@gmail.com";
const TEST_ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "webdoctor-test-pass";

test.describe("WebDoctor end-to-end checks", () => {
  test("landing page renders cleanly with no horizontal overflow", async ({ page }, testInfo) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => consoleErrors.push(err.message));

    await page.goto("/", { waitUntil: "networkidle" });

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "আপনার ওয়েবসাইট কতটা ভালো"
    );
    await expect(page.getByText("SiteSastho").first()).toBeVisible();

    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(overflow, "Page should not scroll horizontally").toBe(false);

    await page.screenshot({
      path: `test-results/landing-${testInfo.project.name}.png`,
      fullPage: true,
    });

    expect(consoleErrors).toEqual([]);
  });

  test("validates empty and invalid URLs cleanly and blocks SSRF", async ({ page, request }) => {
    await page.goto("/");
    const submitBtn = page.getByRole("button", { name: "Check করুন" });

    // Empty submission
    await submitBtn.click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("URL");

    // Dangerous scheme
    await page.fill("#site-url", "javascript:alert(1)");
    await submitBtn.click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("http");

    // Localhost caught cleanly by client validation
    await page.fill("#site-url", "http://localhost:3000");
    await submitBtn.click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("ডোমেইন");

    // Server-side SSRF block verified directly against /api/check
    const ssrfRes = await request.post("/api/check", {
      data: { url: "http://169.254.169.254/latest/meta-data" },
    });
    expect(ssrfRes.status()).toBe(400);
    const ssrfJson = (await ssrfRes.json()) as { error?: string };
    expect(ssrfJson.error ?? "").toContain("IP");
  });

  test("runs real check on example.com and validates lead form", async ({ page }, testInfo) => {
    await page.goto("/");
    await page.fill("#site-url", "example.com");
    await page.getByRole("button", { name: "Check করুন" }).click();

    // Loading progress should appear
    await expect(page.getByText("ওয়েবসাইট পরীক্ষা চলছে...")).toBeVisible();

    // Wait for results report
    await expect(page.locator("#results")).toBeVisible({ timeout: 45_000 });
    await expect(page.getByText("SS-DX // DIAGNOSTIC REPORT")).toBeVisible();
    await expect(page.locator("#results").getByText("CHK-03 · HTTPS Security")).toBeVisible();

    // No horizontal overflow on results
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > document.documentElement.clientWidth;
    });
    expect(overflow, "Results page should not scroll horizontally").toBe(false);

    await page.screenshot({
      path: `test-results/results-${testInfo.project.name}.png`,
      fullPage: true,
    });

    // Lead form validation: empty submit
    await page.getByRole("button", { name: "রিপোর্টটি পাঠান" }).click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("নাম");

    // Lead form validation: invalid email
    await page.fill("#lead-name", "রাশেদ আহমেদ");
    await page.fill("#lead-email", "wrong-email");
    await page.getByRole("button", { name: "রিপোর্টটি পাঠান" }).click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("ইমেইল");

    // Lead form validation: missing consent
    await page.fill("#lead-email", "rashed@example.com");
    await page.getByRole("button", { name: "রিপোর্টটি পাঠান" }).click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("সম্মতি");
  });

  test("admin API blocks unauthenticated access and login handles wrong/right password", async ({
    page,
    request,
  }, testInfo) => {
    const unauth = await request.get("/api/admin/leads");
    expect(unauth.status()).toBe(401);

    const unauthCsv = await request.get("/api/admin/leads?format=csv");
    expect(unauthCsv.status()).toBe(401);

    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "অ্যাডমিন লগইন" })).toBeVisible();

    await page.screenshot({
      path: `test-results/admin-login-${testInfo.project.name}.png`,
      fullPage: true,
    });

    // Wrong password
    await page.fill("#admin-email", TEST_ADMIN_EMAIL);
    await page.fill("#admin-password", "definitely-wrong-password");
    await page.getByRole("button", { name: "প্রবেশ করুন" }).click();
    await expect(page.locator("[role='alert']:not(#__next-route-announcer__)")).toContainText("সঠিক নয়");

    // Right password (only if ADMIN_PASSWORD env matches running server)
    if (process.env.ADMIN_PASSWORD) {
      await page.fill("#admin-email", TEST_ADMIN_EMAIL);
      await page.fill("#admin-password", TEST_ADMIN_PASSWORD);
      await page.getByRole("button", { name: "প্রবেশ করুন" }).click();
      await expect(page.getByText("SS-ADMIN // LEADS")).toBeVisible();

      await page.screenshot({
        path: `test-results/admin-dashboard-${testInfo.project.name}.png`,
        fullPage: true,
      });

      const csvRes = await page.request.get("/api/admin/leads?format=csv");
      // 200 when DB is configured, 503 when DATABASE_URL is missing
      expect([200, 503]).toContain(csvRes.status());
    }
  });
});
