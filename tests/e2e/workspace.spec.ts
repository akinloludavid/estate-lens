import { test, expect } from "@playwright/test";
test("create, reload, upload, process in memory, render PDF, edit and archive a project", async ({
  page,
}) => {
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "A clearer view of every project." }),
  ).toBeVisible();
  await page.screenshot({
    path: "test-results/dashboard-desktop.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "New project", exact: true }).click();
  await page.getByLabel("Project name").fill("Synthetic Oakwood E2E");
  await page.getByLabel("Location", { exact: true }).fill("Madison, Wisconsin");
  await page
    .getByRole("button", { name: "Create project", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Synthetic Oakwood E2E" }),
  ).toBeVisible();
  const projectUrl = page.url();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Synthetic Oakwood E2E" }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Documents", exact: false })
    .filter({ hasText: "Documents" })
    .last()
    .click();
  await page
    .locator("input[type=file]")
    .setInputFiles("public/fixtures/contract.pdf");
  await expect(
    page.getByText("1 document uploaded and queued for processing."),
  ).toBeVisible();
  await expect(
    page.getByRole("table").getByText("ready for review", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Review contract.pdf" }).click();
  await expect(
    page.getByRole("heading", { name: "contract.pdf", exact: true }),
  ).toBeVisible();
  await expect(page.locator(".react-pdf__Page canvas")).toBeVisible({
    timeout: 30000,
  });
  await expect(
    page.getByText(
      "PDF text extracted locally. External AI is disabled; no classification or financial fields were generated.",
    ),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Extracted text", exact: true })
    .click();
  await expect(page.locator(".page-text")).toContainText("2450000.00");
  await page.reload();
  await expect(page.locator(".react-pdf__Page canvas")).toBeVisible();
  await page.screenshot({
    path: "test-results/document-review.png",
    fullPage: true,
  });
  await page.goto(projectUrl);
  await page.getByRole("button", { name: "Edit project", exact: true }).click();
  await page.getByLabel("Project name").fill("Synthetic Oakwood Updated");
  await page.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Synthetic Oakwood Updated" }),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page
    .getByRole("button", { name: "Archive project", exact: true })
    .click();
  await expect(page.getByText("archived", { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/dashboard");
  await expect(
    page.getByRole("heading", { name: "A clearer view of every project." }),
  ).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", 390);
  await page.screenshot({
    path: "test-results/dashboard-mobile.png",
    fullPage: true,
  });
});
