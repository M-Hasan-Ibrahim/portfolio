import contacts from "../../src/data/contacts.json" with { type: "json" };
import certificates from "../../src/data/certificates.json" with { type: "json" };
import projects from "../../src/data/projects.json" with { type: "json" };
import { expect, test } from "../support/fixtures.js";

const pages = [
  ["Projects", "/projects", "Projects"],
  ["Courses", "/courses", "Courses Taken"],
  ["Certificates", "/certificates", "Certificates"],
  ["Contacts", "/contacts", "Contacts"],
  ["CV", "/cv", "CV, Curriculum Vitae"],
  ["Content", "/content", "Content"],
];
const nav = (page) => page.getByRole("navigation", { name: "Portfolio sections" });

/** Menu buttons slide in, so wait until the button is still before clicking. */
async function openSection(page, label) {
  const button = nav(page).getByRole("button", { name: label }).first();
  await button.scrollIntoViewIfNeeded();
  await expect(button).toHaveAttribute("data-revealed", "");
  await button.evaluate((element) =>
    Promise.allSettled(element.getAnimations().map((animation) => animation.finished)),
  );
  await button.click();
}

test("home page shows the profile and all sections", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Portfolio | Mohamad Hassan Ibrahim");
  await expect(page.getByText("IBRAHIM,")).toBeVisible();
  await expect(nav(page).getByRole("button")).toHaveCount(7);
  await expect(page.getByRole("link", { name: "My Library" })).toHaveAttribute(
    "href",
    "https://library.mh-ibrahim.com",
  );
  const photo = page.getByRole("img", { name: "Profile" });
  await expect.poll(() => photo.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
});

test.describe("with animations", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("content is revealed on arrival", async ({ page }) => {
    await page.goto("/#/contacts");
    const card = page.locator(".contact-item").first();
    await expect(card).toHaveAttribute("data-revealed", "");
    await expect(card).toHaveCSS("opacity", "1");
  });
});

test("profile picture and personal statement open and close", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Open profile picture" }).click();
  await expect(page.getByAltText("Profile enlarged")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.getByRole("button", { name: "Personal Statement" }).click();
  await expect(page.getByRole("dialog")).toContainText("Building Technology That Feels Human");
  await page.getByRole("button", { name: "Close personal statement" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const [label, path, heading] of pages) {
  test(`${label} opens from the menu and by direct link`, async ({ page }) => {
    await page.goto("/");
    await openSection(page, label);
    await expect(page).toHaveURL(new RegExp(`#${path}$`));
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();

    // Firefox reports images as corrupt if the page is left while they load.
    await page.waitForLoadState("networkidle");
    await page.goto("about:blank");
    await page.goto(`/#${path}`);
    await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow, "horizontal overflow").toBeLessThanOrEqual(0);
  });
}

test("back button returns to the previous section", async ({ page }) => {
  await page.goto("/#/projects");
  await openSection(page, "Contacts");
  await expect(page.getByRole("heading", { level: 1, name: "Contacts" })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Projects" })).toBeVisible();
});

test("projects can be filtered", async ({ page }) => {
  await page.goto("/#/projects");
  const cards = page.locator(".project-card");
  await expect(cards).toHaveCount(projects.length);
  await page.getByRole("button", { name: "Filter", exact: true }).click();
  await page.locator(".project-filter__button", { hasText: "YOLOv8" }).click();
  await expect(cards).toHaveCount(1);
  await page.getByRole("button", { name: "Clear" }).click();
  await expect(cards).toHaveCount(projects.length);
});

test("project gallery shows images and video", async ({ page }) => {
  const project = projects.find(({ images }) => images.some((name) => name.endsWith(".mp4")));
  await page.goto("/#/projects");
  await page.locator(".project-card", { hasText: project.title }).click();
  await expect(page.getByRole("link", { name: "Open repository" })).toHaveAttribute(
    "href",
    project.githubLink,
  );

  await page.getByRole("button", { name: /^Open project media 1 of/ }).click();
  const viewer = page.getByRole("dialog", { name: "Project media viewer" });
  await expect.poll(() => viewer.locator("img").evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);

  await page.keyboard.press("ArrowLeft"); // wraps round to the last item, the video
  const video = viewer.locator("video");
  await expect(video).toBeVisible();
  const status = await video.evaluate((element) =>
    fetch(element.src, { method: "HEAD" }).then((response) => response.status),
  );
  expect(status).toBe(200);

  await page.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("course search highlights matches and treats markup as text", async ({ page }) => {
  await page.goto("/#/courses");
  const search = page.getByRole("searchbox", { name: "Search courses" });
  await search.fill("machine learning");
  await expect(page.locator("mark").first()).toHaveText(/machine learning/i);

  await search.fill('<img src=x onerror="window.injected=1">');
  await expect(page.locator("mark")).toHaveCount(0);
  await expect(page.locator(".course-schools img")).toHaveCount(0);
  expect(await page.evaluate(() => window.injected)).toBeUndefined();
});

test("contact and certificate links are correct", async ({ page }) => {
  await page.goto("/#/contacts");
  for (const { label, href } of contacts) {
    await expect(page.locator(".contact-item", { hasText: label }).first()).toHaveAttribute("href", href);
  }
  await page.goto("/#/certificates");
  const badges = page.getByRole("link", { name: "View badge" });
  await expect(badges).toHaveCount(certificates.length);
  for (const badge of await badges.all()) {
    await expect(badge).toHaveAttribute("rel", /noreferrer/);
  }
});

test("CV preview draws every page and downloads", async ({ page }) => {
  await page.goto("/#/cv");
  await expect(page.getByText("Loading CV preview...")).toHaveCount(0, { timeout: 20_000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
  const canvases = page.locator(".cv-page__canvas");
  await expect(canvases).toHaveCount(2);
  for (const canvas of await canvases.all()) {
    const colours = await canvas.evaluate((element) => {
      const { data } = element.getContext("2d").getImageData(0, 0, element.width, element.height);
      const seen = new Set();
      for (let i = 0; i < data.length; i += 4) seen.add((data[i] << 16) | (data[i + 1] << 8) | data[i + 2]);
      return seen.size;
    });
    expect(colours, "page should not be blank").toBeGreaterThan(5);
  }

  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download" }).click();
  expect((await download).suggestedFilename()).toBe("CV.pdf");
});
