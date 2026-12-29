import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { mkdir, writeFile } from "node:fs/promises";
const common = [
  "Project: Oakwood Housing Development",
  "Contractor: Oakwood Construction LLC",
  "Owner: Synthetic Housing Partners",
  "Currency: USD",
];
const fixtures = [
  {
    name: "contract",
    type: "construction_contract",
    reference: "CON-001",
    amount: "2450000.00",
    lines: [
      "CONSTRUCTION CONTRACT",
      "Contract reference: CON-001",
      ...common,
      "Original contract amount: USD 2450000.00",
      "Execution date: 2026-01-10",
      "Commencement date: 2026-02-01",
      "Completion date: 2027-02-01",
      "Payment terms: Net 30 days. Retainage: 0%. Tax excluded.",
      "Change orders require written approval by the owner before billing.",
      "Insurance: Contractor must maintain liability insurance during construction.",
      "Warranty: 12 months after practical completion.",
      "Monthly progress report due on the last business day of each month.",
    ],
  },
  ...[50000, 60000, 40000].map((amount, i) => ({
    name: `co-00${i + 1}`,
    type: "change_order",
    reference: `CO-00${i + 1}`,
    amount: `${amount}.00`,
    lines: [
      "CHANGE ORDER",
      `Change order reference: CO-00${i + 1}`,
      "Related contract: CON-001",
      ...common,
      `Change amount: USD ${amount}.00`,
      "Approval status: approved",
      "Approval date: 2026-03-01",
      "Approving party: Synthetic Housing Partners",
      `Description: Approved scope package ${i + 1}.`,
      "Schedule impact: 0 days.",
    ],
  })),
  {
    name: "co-pending",
    type: "change_order",
    reference: "CO-004",
    amount: "35000.00",
    lines: [
      "CHANGE ORDER",
      "Change order reference: CO-004",
      "Related contract: CON-001",
      ...common,
      "Change amount: USD 35000.00",
      "Approval status: pending",
      "Description: Proposed landscape upgrade. Owner approval not yet received.",
    ],
  },
  ...[50000, 60000, 40000, 35000].map((amount, i) => ({
    name: `inv-00${i + 1}`,
    type: "contractor_invoice",
    reference: `INV-00${i + 1}`,
    amount: `${amount}.00`,
    lines: [
      "CONTRACTOR INVOICE",
      `Invoice number: INV-00${i + 1}`,
      "Contract reference: CON-001",
      ...common,
      "Invoice date: 2026-04-01",
      "Due date: 2026-05-01",
      "Payment terms: Net 30 days.",
      `Line 1: Change order work CO-00${i + 1}; quantity 1; unit price USD ${amount}.00; total USD ${amount}.00`,
      `Subtotal: USD ${amount}.00`,
      "Tax: USD 0.00",
      "Retainage: USD 0.00",
      `Invoice total: USD ${amount}.00`,
      "Payment instructions: Synthetic demonstration. Do not remit payment.",
    ],
  })),
  {
    name: "inv-duplicate",
    type: "contractor_invoice",
    reference: "INV-001",
    amount: "50000.00",
    lines: [
      "CONTRACTOR INVOICE - DUPLICATE TEST",
      "Invoice number: INV-001",
      "Contract reference: CON-001",
      ...common,
      "Invoice date: 2026-04-01",
      "Due date: 2026-05-01",
      "Line 1: Change order work CO-001; quantity 1; total USD 50000.00",
      "Subtotal: USD 50000.00",
      "Tax: USD 0.00",
      "Retainage: USD 0.00",
      "Invoice total: USD 50000.00",
    ],
  },
  {
    name: "inv-missing-reference",
    type: "contractor_invoice",
    reference: "INV-005",
    amount: "1000.00",
    lines: [
      "CONTRACTOR INVOICE - MISSING REFERENCE TEST",
      "Invoice number: INV-005",
      ...common,
      "Invoice date: 2026-04-02",
      "Line 1: Original scope work; quantity 1; total USD 1000.00",
      "Tax: USD 0.00",
      "Retainage: USD 0.00",
      "Invoice total: USD 1000.00",
    ],
  },
];
async function main() {
  await mkdir("public/fixtures", { recursive: true });
  await mkdir("fixtures", { recursive: true });
  for (const fixture of fixtures) {
    const pdf = await PDFDocument.create();
    pdf.setTitle(`SYNTHETIC - ${fixture.name}`);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const page = pdf.addPage([612, 792]);
    page.drawText("ESTATELENS / SYNTHETIC DEMONSTRATION", {
      x: 45,
      y: 747,
      size: 10,
      font: bold,
      color: rgb(0.1, 0.35, 0.38),
    });
    let y = 709;
    for (const line of fixture.lines) {
      const words = line.split(" ");
      let row = "";
      for (const word of words) {
        if (font.widthOfTextAtSize(`${row} ${word}`, 10) > 520) {
          page.drawText(row, { x: 45, y, size: 10, font });
          y -= 17;
          row = word;
        } else row = row ? `${row} ${word}` : word;
      }
      page.drawText(row, { x: 45, y, size: 10, font });
      y -= 24;
    }
    page.drawText("Entirely fictional. For testing only. No payment is due.", {
      x: 45,
      y: 35,
      size: 9,
      font,
    });
    await writeFile(`public/fixtures/${fixture.name}.pdf`, await pdf.save());
  }
  await writeFile(
    "fixtures/ground-truth.json",
    JSON.stringify(
      {
        synthetic: true,
        coreFiles: fixtures.slice(0, 9).map((f) => `${f.name}.pdf`),
        expectedCore: {
          originalMinor: 245000000,
          approvedChangesMinor: 15000000,
          revisedMinor: 260000000,
          changeOrderInvoicesMinor: 18500000,
          unsupportedMinor: 3500000,
        },
        additionalCases: [
          "inv-duplicate.pdf triggers possible duplicate and cumulative overbilling; review/remove duplicate before comparing core exposure",
          "inv-missing-reference.pdf triggers missing contract reference",
        ],
        documents: fixtures.map(({ lines, ...f }) => ({
          ...f,
          sourceLines: lines,
        })),
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`Generated ${fixtures.length} synthetic PDFs and ground truth.`);
}
void main();
