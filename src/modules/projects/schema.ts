import { z } from "zod";
export const projectSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    description: z.string().trim().max(2000).default(""),
    location: z.string().trim().max(160).default(""),
    propertyType: z
      .enum(["Residential", "Commercial", "Mixed use", "Industrial"])
      .default("Residential"),
    status: z
      .enum(["planning", "active", "completed", "archived"])
      .default("active"),
    currency: z.enum(["USD", "EUR", "GBP", "NGN"]).default("USD"),
    startDate: z.union([z.iso.date(), z.literal("")]).default(""),
    completionDate: z.union([z.iso.date(), z.literal("")]).default(""),
  })
  .refine(
    (p) => !p.startDate || !p.completionDate || p.completionDate >= p.startDate,
    {
      message: "Completion date must be on or after the start date.",
      path: ["completionDate"],
    },
  );
export type ProjectInput = z.infer<typeof projectSchema>;
export type Project = ProjectInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};
