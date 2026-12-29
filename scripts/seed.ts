import { readFile } from "node:fs/promises";
const base = new URL(process.env.LOCAL_APP_URL || "http://127.0.0.1:3000");
async function request(route: string, body?: unknown) {
  const response = await fetch(
    new URL(route, base),
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Local request failed.");
  return data;
}
async function main() {
  if (
    base.protocol !== "http:" ||
    !["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)
  )
    throw new Error("Seed uploads are restricted to the local app.");
  const state = await request("/api/workspace");
  const name = "Oakwood Housing Development (Synthetic)";
  const project =
    state.projects.find((p: { name: string }) => p.name === name) ??
    (await request("/api/workspace", {
      action: "createProject",
      project: {
        name,
        location: "Madison, Wisconsin",
        currency: "USD",
        description:
          "Synthetic source PDFs. No extracted financial data is seeded.",
      },
    }));
  const names = [
    "contract",
    "co-001",
    "co-002",
    "co-003",
    "co-pending",
    "inv-001",
    "inv-002",
    "inv-003",
    "inv-004",
  ];
  if (process.argv.includes("--edge-cases"))
    names.push("inv-duplicate", "inv-missing-reference");
  for (const filename of names.map((n) => `${n}.pdf`)) {
    if (
      state.documents.some(
        (d: { projectId: string; filename: string }) =>
          d.projectId === project.id && d.filename === filename,
      )
    )
      continue;
    const bytes = await readFile(`public/fixtures/${filename}`);
    const upload = await request("/api/uploads/presign", {
      projectId: project.id,
      filename,
      size: bytes.length,
    });
    const response = await fetch(new URL(upload.url, base), {
      method: "PUT",
      headers: { "Content-Type": "application/pdf" },
      body: bytes,
    });
    if (!response.ok)
      throw new Error("Could not upload the synthetic PDF to local memory.");
    await request("/api/uploads/complete", { id: upload.id });
  }
  console.log(
    "Synthetic PDFs loaded into the running app’s memory. They clear on server restart.",
  );
}
void main().catch((e) => {
  console.error(
    e instanceof Error ? e.message : "Seed failed. Start pnpm dev first.",
  );
  process.exitCode = 1;
});
