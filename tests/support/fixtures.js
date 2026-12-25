import { expect, test as base } from "@playwright/test";

/*
 * Every test using this `page` also fails on browser errors, CSP violations,
 * failed requests and 4xx/5xx responses. A test that provokes an error on
 * purpose lists the expected text in `allowedProblems`.
 */
export const test = base.extend({
  allowedProblems: [[], { option: true }],
  page: async ({ page, allowedProblems }, use) => {
    const problems = [];
    page.on("console", (message) => {
      if (message.type() === "error") problems.push(`console: ${message.text()}`);
    });
    page.on("pageerror", (error) => problems.push(`exception: ${error.message}`));
    page.on("requestfailed", (request) => {
      // Leaving a page or closing a dialog cancels its pending downloads.
      if (/ABORTED|cancelled/i.test(request.failure()?.errorText ?? "")) return;
      problems.push(`request failed: ${request.url()} ${request.failure()?.errorText}`);
    });
    page.on("response", (response) => {
      if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`);
    });

    await use(page);

    const unexpected = problems.filter(
      (problem) => !allowedProblems.some((allowed) => problem.includes(allowed)),
    );
    expect(unexpected, "unexpected browser errors").toEqual([]);
  },
});

export { expect };
