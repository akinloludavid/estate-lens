"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Building2,
  LayoutDashboard,
  FolderOpen,
  Files,
  ShieldCheck,
  Settings,
  ChevronRight,
  Plus,
  ArrowUpRight,
  Search,
  Upload,
  FileText,
  CircleAlert,
  Check,
  X,
  Menu,
  PanelLeftClose,
  MapPin,
  ArrowLeft,
  LoaderCircle,
  RefreshCw,
  Trash2,
  ExternalLink,
  ScanLine,
  Clock3,
  Activity,
  Download,
  Pencil,
  Archive,
  CircleHelp,
} from "lucide-react";
import { projectSchema, type Project } from "@/modules/projects/schema";
import type { DocumentRecord } from "@/modules/documents/types";
import type { Summary, Finding } from "@/modules/reconciliation/engine";
import type { Audit, FindingReview } from "@/infrastructure/database/store";
type Data = {
  projects: Project[];
  documents: DocumentRecord[];
  summaries: Record<string, Summary>;
  findingReviews: Record<string, FindingReview>;
  audit: Audit[];
  configuration: {
    database: string;
    storage: string;
    ai: boolean;
    worker: string;
    mode: string;
  };
};
async function api(url: string, body?: unknown, method = "POST") {
  const response = await fetch(
    url,
    body === undefined
      ? { cache: "no-store" }
      : {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json();
  if (!response.ok)
    throw new Error(data.error || "The request failed. Please try again.");
  return data;
}
function useData() {
  return useQuery<Data>({
    queryKey: ["workspace"],
    queryFn: () => api("/api/workspace"),
    refetchInterval: 4000,
  });
}
function useCommand() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: unknown) => api("/api/workspace", body),
    onSuccess: () => client.invalidateQueries({ queryKey: ["workspace"] }),
  });
}
const money = (n: number | null, currency = "USD") =>
  n === null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
        minimumFractionDigits: 0,
      }).format(n / 100);
const label = (s: string) => s.replaceAll("_", " ");
const date = (s: string) =>
  new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(s));
function Badge({ value }: { value: string }) {
  return (
    <span className={`badge badge-${value}`}>
      {["reviewed", "completed", "approved", "resolved"].includes(value) ? (
        <Check size={11} />
      ) : null}
      {label(value)}
    </span>
  );
}
function Notice({ error }: { error: Error | null }) {
  return error ? (
    <div role="alert" className="notice error">
      <CircleAlert size={17} />
      {error.message}
    </div>
  ) : null;
}
function Empty({
  icon: Icon = Files,
  title,
  children,
}: {
  icon?: typeof Files;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Icon size={27} strokeWidth={1.4} />
      </div>
      <h3>{title}</h3>
      <div>{children}</div>
    </div>
  );
}
function Metric({
  title,
  value,
  hint,
  accent = false,
}: {
  title: string;
  value: string | number;
  hint: string;
  accent?: boolean;
}) {
  return (
    <div className={`metric ${accent ? "metric-accent" : ""}`}>
      <span>{title}</span>
      <strong>{value}</strong>
      <small>{hint}</small>
    </div>
  );
}
function Heading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  );
}
export function WorkspaceApp() {
  const query = useData();
  const path = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();
  const parts = path.split("/").filter(Boolean);
  const projectId =
    parts[0] === "projects" && parts[1] !== "new" ? parts[1] : undefined;
  const project = query.data?.projects.find((p) => p.id === projectId);
  const navigation = [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/projects", label: "Projects", icon: FolderOpen },
    { href: "/documents", label: "All documents", icon: Files },
    { href: "/findings", label: "Findings", icon: ShieldCheck },
  ];
  return (
    <div className={`app-shell ${collapsed ? "collapsed" : ""}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <aside className="sidebar">
        <Link className="brand" href="/dashboard" aria-label="EstateLens home">
          <span className="brand-symbol">
            <Building2 size={22} />
          </span>
          <span>
            EstateLens<span className="brand-ai">AI</span>
          </span>
        </Link>
        <div className="workspace-label">
          <span className="workspace-avatar">E</span>
          <div>
            Development workspace<small>Real estate intelligence</small>
          </div>
        </div>
        <div className="nav-label">Workspace</div>
        <nav>
          {navigation.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={
                path === n.href ||
                (path === "/" && n.href === "/dashboard") ||
                (projectId && n.href === "/projects")
                  ? "nav-item active"
                  : "nav-item"
              }
              title={n.label}
            >
              <n.icon size={18} />
              <span>{n.label}</span>
              {n.href === "/projects" && (
                <small>{query.data?.projects.length ?? 0}</small>
              )}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="poc-note">
            <ShieldCheck size={19} />
            <strong>Built around evidence</strong>
            <p>Every finding starts with your project documents.</p>
            <span>Synthetic demonstration only</span>
          </div>
          <Link
            href="/settings"
            className={`nav-item ${path === "/settings" ? "active" : ""}`}
          >
            <Settings size={18} />
            <span>Settings & setup</span>
          </Link>
          <div className="profile">
            <span className="avatar">EL</span>
            <div>
              POC reviewer<small>Single-organization workspace</small>
            </div>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="icon-button"
              aria-label={
                collapsed ? "Expand navigation" : "Collapse navigation"
              }
              onClick={() => setCollapsed(!collapsed)}
            >
              {collapsed ? <Menu size={19} /> : <PanelLeftClose size={19} />}
            </button>
            <span>Workspace</span>
            <ChevronRight size={13} />
            <strong>
              {project?.name || (parts[0] ? label(parts[0]) : "Overview")}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="poc-tag">
              <span />
              POC workspace
            </span>
            <Link
              href="/settings"
              aria-label="Setup help"
              className="icon-button"
            >
              <CircleHelp size={19} />
            </Link>
            <span className="avatar small">EL</span>
          </div>
        </header>
        <main id="main" tabIndex={-1}>
          <div className="notice">
            <Clock3 size={17} />
            <span>
              Temporary local workspace. Files and project data stay in server
              memory and clear when the app restarts.
            </span>
          </div>
          {query.isPending ? (
            <div className="startup" role="status">
              <LoaderCircle className="spin" />
              Loading your workspace…
            </div>
          ) : query.isError ? (
            <div className="panel">
              <Empty icon={CircleAlert} title="Workspace unavailable">
                <p>{query.error.message}</p>
                <button onClick={() => query.refetch()}>
                  <RefreshCw size={15} />
                  Try again
                </button>
              </Empty>
            </div>
          ) : query.data ? (
            <>
              {project && (
                <div className="project-context">
                  <Link href="/projects">
                    <ArrowLeft size={14} />
                    All projects
                  </Link>
                  <select
                    aria-label="Switch project"
                    value={project.id}
                    onChange={(e) => router.push(`/projects/${e.target.value}`)}
                  >
                    {query.data.projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              {path === "/" || path === "/dashboard" ? (
                <Dashboard data={query.data} />
              ) : path === "/projects" ? (
                <Projects data={query.data} />
              ) : path === "/projects/new" ? (
                <ProjectForm />
              ) : path === "/settings" ? (
                <SettingsPage data={query.data} />
              ) : path === "/documents" ? (
                <Documents data={query.data} />
              ) : path === "/findings" ? (
                <Findings data={query.data} />
              ) : project ? (
                <ProjectView
                  data={query.data}
                  project={project}
                  section={parts[2]}
                  documentId={parts[3]}
                />
              ) : (
                <Empty title="Page not found">
                  <Link href="/dashboard">Return to overview</Link>
                </Empty>
              )}
            </>
          ) : null}
        </main>
        <footer>
          EstateLens AI
          <span>
            Independent proof of concept · Use synthetic documents only
          </span>
        </footer>
      </div>
    </div>
  );
}
function Dashboard({ data }: { data: Data }) {
  const active = data.projects.filter((p) => p.status === "active");
  const review = data.documents.filter((d) => d.status === "ready_for_review");
  const findings = Object.entries(data.summaries).flatMap(([id, s]) =>
    s.findings.filter(
      (f) =>
        !["dismissed", "resolved"].includes(
          data.findingReviews[`${id}:${f.key}`]?.status ?? "open",
        ),
    ),
  );
  const exposure = Object.entries(data.summaries).reduce<
    Record<string, number>
  >((acc, [id, s]) => {
    if (
      !data.documents.some(
        (d) =>
          d.projectId === id &&
          ["ready_for_review", "reviewed"].includes(d.status),
      )
    )
      return acc;
    const c = data.projects.find((p) => p.id === id)!.currency;
    acc[c] = (acc[c] || 0) + s.unsupported;
    return acc;
  }, {});
  return (
    <>
      <Heading
        eyebrow="Portfolio overview"
        title="A clearer view of every project."
        description="Track your documents, review the evidence, and keep costs in focus."
      >
        <Link className="button" href="/projects/new">
          <Plus size={16} />
          New project
        </Link>
      </Heading>
      <div className="metrics">
        <Metric
          title="Active projects"
          value={active.length}
          hint={`${data.projects.length} projects in your workspace`}
        />
        <Metric
          title="Project documents"
          value={data.documents.length}
          hint="Contracts, change orders & invoices"
        />
        <Metric
          title="Awaiting review"
          value={review.length}
          hint="Extracted and ready for your review"
        />
        <Metric
          title="Open findings"
          value={findings.length}
          hint="Potential issues to investigate"
          accent
        />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Your projects</h2>
              <p>A shared view of progress and potential risk.</p>
            </div>
            <Link href="/projects" className="text-link">
              View all <ChevronRight size={14} />
            </Link>
          </div>
          {data.projects.some((p) => p.status !== "archived") ? (
            <div className="project-table">
              {data.projects
                .filter((p) => p.status !== "archived")
                .slice(0, 5)
                .map((p) => (
                  <Link
                    className="project-row"
                    key={p.id}
                    href={`/projects/${p.id}`}
                  >
                    <span className="project-icon">
                      <Building2 size={21} />
                    </span>
                    <div>
                      <strong>{p.name}</strong>
                      <small>
                        {p.location || "Location not specified"} ·{" "}
                        {p.propertyType}
                      </small>
                    </div>
                    <Badge value={p.status} />
                    <ChevronRight size={16} />
                  </Link>
                ))}
            </div>
          ) : (
            <Empty
              icon={Building2}
              title={
                data.projects.length
                  ? "No current projects"
                  : "Your first project starts here"
              }
            >
              <p>
                Create a project to bring contracts, change orders, and invoices
                into one place.
              </p>
              <Link className="button secondary" href="/projects/new">
                <Plus size={15} />
                Create a project
              </Link>
            </Empty>
          )}
        </section>
        <section className="panel exposure-panel">
          <div className="section-heading">
            <div>
              <h2>Financial watch</h2>
              <p>Change-order billing to investigate</p>
            </div>
            <ScanLine size={20} />
          </div>
          <div className="exposure-value">
            {Object.entries(exposure).length ? (
              Object.entries(exposure).map(([c, v]) => (
                <strong key={c}>{money(v, c)}</strong>
              ))
            ) : (
              <strong>—</strong>
            )}
            <span>Potential unsupported charges</span>
          </div>
          <p className="exposure-note">
            Calculated from extracted document values. Provisional until
            reviewed; not a confirmed loss.
          </p>
          <Link href="/findings" className="watch-link">
            Review findings
            <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Review queue</h2>
              <p>Human judgment, backed by source evidence.</p>
            </div>
            <span className="count">{review.length}</span>
          </div>
          {review.length ? (
            review.slice(0, 5).map((d) => (
              <Link
                className="document-row"
                key={d.id}
                href={`/projects/${d.projectId}/documents/${d.id}`}
              >
                <FileText size={20} />
                <div>
                  <strong>{d.filename}</strong>
                  <small>{label(d.type)}</small>
                </div>
                <Badge value={d.status} />
                <ChevronRight size={16} />
              </Link>
            ))
          ) : (
            <Empty icon={Check} title="Nothing waiting for review">
              <p>Processed documents will appear here for you to verify.</p>
            </Empty>
          )}
        </section>
        <ActivityPanel data={data} />
      </div>
      <div className="workflow-strip">
        <div>
          <span>1</span>
          <strong>Bring your documents</strong>
          <p>Upload contracts, changes and invoices.</p>
        </div>
        <ChevronRight size={18} />
        <div>
          <span>2</span>
          <strong>Review the evidence</strong>
          <p>Verify extracted values against the source.</p>
        </div>
        <ChevronRight size={18} />
        <div>
          <span>3</span>
          <strong>Resolve with confidence</strong>
          <p>Investigate discrepancies before payment.</p>
        </div>
      </div>
    </>
  );
}
function ActivityPanel({
  data,
  projectId,
}: {
  data: Data;
  projectId?: string;
}) {
  const entries = data.audit
    .filter((a) => !projectId || a.projectId === projectId)
    .slice(0, 5);
  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <h2>Recent activity</h2>
          <p>A traceable record of workspace changes.</p>
        </div>
        <Activity size={19} />
      </div>
      {entries.length ? (
        <div className="activities">
          {entries.map((a) => (
            <div className="activity" key={a.id}>
              <span className="activity-dot" />
              <div>
                <strong>{a.action}</strong>
                <small>
                  {data.projects.find((p) => p.id === a.projectId)?.name} ·{" "}
                  {a.actor}
                </small>
                <time>{new Date(a.at).toLocaleString()}</time>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Empty icon={Clock3} title="A clean starting point">
          <p>Project and document review activity will appear here.</p>
        </Empty>
      )}
    </section>
  );
}
function Projects({ data }: { data: Data }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const projects = data.projects.filter(
    (p) =>
      `${p.name} ${p.location}`.toLowerCase().includes(search.toLowerCase()) &&
      (status === "all" || p.status === status),
  );
  return (
    <>
      <Heading
        eyebrow="Project portfolio"
        title="Projects"
        description="Keep every document and decision connected to the right property."
      >
        <Link href="/projects/new" className="button">
          <Plus size={16} />
          New project
        </Link>
      </Heading>
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Search projects"
            placeholder="Search by project or location…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Project status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          {["active", "planning", "completed", "archived"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <span className="result-count">{projects.length} projects</span>
      </div>
      {projects.length ? (
        <div className="project-grid">
          {projects.map((p) => (
            <Link
              href={`/projects/${p.id}`}
              key={p.id}
              className="project-card"
            >
              <div className="project-card-top">
                <span className="project-icon">
                  <Building2 size={24} />
                </span>
                <Badge value={p.status} />
              </div>
              <h2>{p.name}</h2>
              <p className="location">
                <MapPin size={14} />
                {p.location || "No location added"}
              </p>
              <p className="project-description">
                {p.description ||
                  "Add a description to give your team context."}
              </p>
              <div className="project-card-stats">
                <span>
                  <Files size={15} />
                  {
                    data.documents.filter((d) => d.projectId === p.id).length
                  }{" "}
                  documents
                </span>
                <span>
                  <ShieldCheck size={15} />
                  {data.summaries[p.id].findings.length} findings
                </span>
              </div>
              <div className="project-card-footer">
                <span>Updated {date(p.updatedAt)}</span>
                <ArrowUpRight size={17} />
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty
            icon={FolderOpen}
            title={
              data.projects.length
                ? "No matching projects"
                : "Build your project portfolio"
            }
          >
            <p>
              {data.projects.length
                ? "Try another search or status filter."
                : "Create your first project to start reviewing documents."}
            </p>
            {!data.projects.length && (
              <Link href="/projects/new" className="button">
                Create project
              </Link>
            )}
          </Empty>
        </section>
      )}
    </>
  );
}
function ProjectForm({
  project,
  onDone,
}: {
  project?: Project;
  onDone?: () => void;
}) {
  const router = useRouter();
  const command = useCommand();
  const form = useForm<
    z.input<typeof projectSchema>,
    unknown,
    z.output<typeof projectSchema>
  >({
    resolver: zodResolver(projectSchema),
    defaultValues: project ?? {
      name: "",
      description: "",
      location: "",
      propertyType: "Residential",
      status: "active",
      currency: "USD",
      startDate: "",
      completionDate: "",
    },
  });
  const {
    register,
    formState: { errors },
  } = form;
  return (
    <>
      <Heading
        title={project ? "Edit project" : "Create a project"}
        description="Set the context for your documents and financial review."
      />
      <form
        className="panel project-form"
        onSubmit={form.handleSubmit(async (values) => {
          try {
            const result = await command.mutateAsync({
              action: project ? "updateProject" : "createProject",
              ...(project ? { id: project.id } : {}),
              project: values,
            });
            if (onDone) onDone();
            else router.push(`/projects/${result.id}`);
          } catch {}
        })}
      >
        <div className="form-section">
          <h2>Project details</h2>
          <p>Use a recognizable name and location.</p>
        </div>
        <label>
          Project name <span className="required">*</span>
          <input
            {...register("name")}
            placeholder="e.g. Oakwood Housing Development"
            aria-invalid={Boolean(errors.name)}
          />
          {errors.name && (
            <small className="field-error">{errors.name.message}</small>
          )}
        </label>
        <label>
          Description
          <textarea
            {...register("description")}
            rows={3}
            placeholder="What does this project involve?"
          />
        </label>
        <div className="form-grid">
          <label>
            Location
            <input
              {...register("location")}
              placeholder="City, state or region"
            />
          </label>
          <label>
            Property type
            <select {...register("propertyType")}>
              {["Residential", "Commercial", "Mixed use", "Industrial"].map(
                (t) => (
                  <option key={t}>{t}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Status
            <select {...register("status")}>
              {["planning", "active", "completed", "archived"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Project currency
            <select {...register("currency")}>
              {["USD", "EUR", "GBP", "NGN"].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Start date
            <input type="date" {...register("startDate")} />
          </label>
          <label>
            Expected completion
            <input type="date" {...register("completionDate")} />
            {errors.completionDate && (
              <small className="field-error">
                {errors.completionDate.message}
              </small>
            )}
          </label>
        </div>
        <p className="muted">
          Amounts in other currencies are flagged for review and excluded from
          project totals.
        </p>
        <Notice error={command.error} />
        <div className="form-actions">
          <button
            type="button"
            className="secondary"
            onClick={() => (onDone ? onDone() : router.push("/projects"))}
          >
            Cancel
          </button>
          <button disabled={command.isPending}>
            {command.isPending ? (
              <LoaderCircle size={16} className="spin" />
            ) : (
              <Check size={16} />
            )}{" "}
            {command.isPending
              ? "Saving…"
              : project
                ? "Save changes"
                : "Create project"}
          </button>
        </div>
      </form>
    </>
  );
}
function ProjectView({
  data,
  project,
  section,
  documentId,
}: {
  data: Data;
  project: Project;
  section?: string;
  documentId?: string;
}) {
  const [editing, setEditing] = useState(false);
  const command = useCommand();
  if (editing)
    return <ProjectForm project={project} onDone={() => setEditing(false)} />;
  if (documentId) {
    const d = data.documents.find(
      (d) => d.id === documentId && d.projectId === project.id,
    );
    return d ? (
      <Review document={d} documents={data.documents} />
    ) : (
      <Empty title="Document not found">
        <Link href={`/projects/${project.id}/documents`}>
          Back to documents
        </Link>
      </Empty>
    );
  }
  const base = `/projects/${project.id}`;
  return (
    <>
      <Heading
        eyebrow={project.propertyType}
        title={project.name}
        description={project.location || "Project location not specified"}
      >
        <Badge value={project.status} />
        <button className="secondary" onClick={() => setEditing(true)}>
          <Pencil size={14} />
          Edit project
        </button>
        <button
          className="icon-button"
          aria-label={
            project.status === "archived"
              ? "Restore project"
              : "Archive project"
          }
          disabled={command.isPending}
          onClick={() => {
            if (
              window.confirm(
                project.status === "archived"
                  ? "Restore this project?"
                  : "Archive this project? Existing documents will remain available.",
              )
            )
              command.mutate({
                action: "updateProject",
                id: project.id,
                project: {
                  ...project,
                  status: project.status === "archived" ? "active" : "archived",
                },
              });
          }}
        >
          <Archive size={18} />
        </button>
      </Heading>
      <Notice error={command.error} />
      <nav className="tabs" aria-label="Project sections">
        {[
          ["", "Overview"],
          ["documents", "Documents"],
          ["findings", "Findings"],
        ].map(([s, t]) => (
          <Link
            key={s}
            className={(section || "") === s ? "selected" : ""}
            href={`${base}${s ? `/${s}` : ""}`}
          >
            {t}
            {s === "documents" && (
              <span>
                {
                  data.documents.filter((d) => d.projectId === project.id)
                    .length
                }
              </span>
            )}
          </Link>
        ))}
      </nav>
      {section === "documents" ? (
        <Documents data={data} project={project} />
      ) : section === "findings" ? (
        <Findings data={data} project={project} />
      ) : section ? (
        <Empty title="This section is not available">
          <p>
            The assistant and obligations are deferred until P0 is complete.
          </p>
        </Empty>
      ) : (
        <ProjectOverview data={data} project={project} />
      )}
    </>
  );
}
function ProjectOverview({ data, project }: { data: Data; project: Project }) {
  const s = data.summaries[project.id];
  const docs = data.documents.filter((d) => d.projectId === project.id);
  return (
    <>
      <div className="metrics financial">
        <Metric
          title="Original contract"
          value={money(s.original, project.currency)}
          hint="From the source contract"
        />
        <Metric
          title="Approved changes"
          value={money(s.approvedChanges, project.currency)}
          hint="Approved change orders only"
        />
        <Metric
          title="Revised contract"
          value={money(s.revised, project.currency)}
          hint="Original + approved changes"
        />
        <Metric
          title="Unsupported billing"
          value={money(s.unsupported, project.currency)}
          hint="Potential issue, subject to review"
          accent
        />
      </div>
      <div className="notice">
        <ShieldCheck size={18} />
        <span>
          Financial values are provisional until their source documents are
          reviewed. Missing values are shown as a dash.
        </span>
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Reconciliation review</h2>
              <p>Compare approved scope with change-order billing.</p>
            </div>
            <Link
              href={`/projects/${project.id}/findings`}
              className="text-link"
            >
              View findings
              <ChevronRight size={14} />
            </Link>
          </div>
          {s.findings.length ? (
            s.findings.slice(0, 4).map((f) => (
              <div className="finding-preview" key={f.key}>
                <CircleAlert size={18} />
                <div>
                  <strong>{f.title}</strong>
                  <p>{f.description}</p>
                </div>
                {f.impact !== null && (
                  <strong>{money(f.impact, f.currency)}</strong>
                )}
              </div>
            ))
          ) : (
            <Empty
              icon={ShieldCheck}
              title={
                docs.length
                  ? "No findings from processed documents"
                  : "Ready to reconcile"
              }
            >
              <p>
                {docs.length
                  ? "Upload and process all supporting documents before drawing conclusions."
                  : "Upload the original contract, approved changes and invoices to begin."}
              </p>
              <Link
                href={`/projects/${project.id}/documents`}
                className="button secondary"
              >
                <Upload size={15} />
                Open document library
              </Link>
            </Empty>
          )}
        </section>
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Project snapshot</h2>
              <p>{project.currency} · No currency conversion</p>
            </div>
            <Building2 size={20} />
          </div>
          <dl className="snapshot">
            <div>
              <dt>Invoice totals</dt>
              <dd>{money(s.invoiced, project.currency)}</dd>
            </div>
            <div>
              <dt>Documents</dt>
              <dd>{docs.length}</dd>
            </div>
            <div>
              <dt>Awaiting review</dt>
              <dd>
                {docs.filter((d) => d.status === "ready_for_review").length}
              </dd>
            </div>
            <div>
              <dt>Start date</dt>
              <dd>{project.startDate || "Not specified"}</dd>
            </div>
            <div>
              <dt>Expected completion</dt>
              <dd>{project.completionDate || "Not specified"}</dd>
            </div>
          </dl>
          <p className="snapshot-note">
            {project.description || "No project description added."}
          </p>
        </section>
      </div>
      <ActivityPanel data={data} projectId={project.id} />
    </>
  );
}
function Documents({ data, project }: { data: Data; project?: Project }) {
  const [search, setSearch] = useState("");
  const [type, setType] = useState("all");
  const [status, setStatus] = useState("all");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState<Error | null>(null);
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const command = useCommand();
  const documents = data.documents.filter(
    (d) =>
      (!project || d.projectId === project.id) &&
      d.filename.toLowerCase().includes(search.toLowerCase()) &&
      (type === "all" || d.type === type) &&
      (status === "all" || d.status === status),
  );
  async function upload(files: FileList | File[]) {
    if (!project || uploading) return;
    setUploading(true);
    setError(null);
    const list = Array.from(files);
    let completed = 0;
    try {
      for (const file of list) {
        setProgress(
          `Uploading ${completed + 1} of ${list.length}: ${file.name}`,
        );
        if (!file.name.toLowerCase().endsWith(".pdf"))
          throw new Error("Only PDF files are supported.");
        const signed = await api("/api/uploads/presign", {
          projectId: project.id,
          filename: file.name,
          size: file.size,
        });
        const response = await fetch(signed.url, {
          method: "PUT",
          headers: {
            "Content-Type": "application/pdf",
          },
          body: file,
        });
        if (!response.ok)
          throw new Error(
            "Upload failed. Check the PDF format, file size and available memory.",
          );
        await api("/api/uploads/complete", { id: signed.id });
        completed++;
        await client.invalidateQueries({ queryKey: ["workspace"] });
      }
      setProgress(
        `${completed} document${completed === 1 ? "" : "s"} uploaded and queued for processing.`,
      );
    } catch (e) {
      setError(e instanceof Error ? e : new Error("Upload failed."));
      setProgress(`${completed} of ${list.length} uploaded.`);
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }
  return (
    <>
      {!project && (
        <Heading
          title="Document library"
          description="Every project document, with processing and review status."
        />
      )}
      {project && project.status !== "archived" && (
        <div
          className={`upload-zone ${drag ? "dragging" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            void upload(e.dataTransfer.files);
          }}
        >
          <span className="upload-icon">
            <Upload size={23} />
          </span>
          <div>
            <h3>Bring your project documents together</h3>
            <p>
              Drop PDFs here, or choose files. Contracts, change orders and
              invoices.
            </p>
            <small>
              Digitally generated PDFs · Up to 20 MB and 100 pages each
            </small>
          </div>
          <button
            disabled={uploading}
            className="secondary"
            onClick={() => input.current?.click()}
          >
            {uploading ? (
              <LoaderCircle size={15} className="spin" />
            ) : (
              <Plus size={15} />
            )}{" "}
            {uploading ? "Uploading…" : "Choose files"}
          </button>
          <input
            ref={input}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            hidden
            onChange={(e) => {
              if (e.target.files) void upload(e.target.files);
            }}
          />
        </div>
      )}
      <div aria-live="polite">
        {progress && <p className="upload-progress">{progress}</p>}
      </div>
      <Notice error={error || command.error} />
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            placeholder="Search documents…"
            aria-label="Search documents"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          aria-label="Document type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="all">All document types</option>
          {[
            "construction_contract",
            "change_order",
            "contractor_invoice",
            "unknown",
          ].map((t) => (
            <option key={t} value={t}>
              {label(t)}
            </option>
          ))}
        </select>
        <select
          aria-label="Processing status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          {[
            "uploading",
            "queued",
            "processing",
            "extracting",
            "ready_for_review",
            "reviewed",
            "failed",
            "requires_ocr",
          ].map((s) => (
            <option key={s} value={s}>
              {label(s)}
            </option>
          ))}
        </select>
      </div>
      <section className="panel table-panel">
        {documents.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Document name</th>
                  <th>Type</th>
                  <th>Status</th>
                  <th>Uploaded</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {documents.map((d) => (
                  <tr key={d.id}>
                    <td>
                      <Link
                        className="file-link"
                        href={`/projects/${d.projectId}/documents/${d.id}`}
                      >
                        <span className="pdf-icon">
                          <FileText size={19} />
                        </span>
                        <div>
                          <strong>{d.filename}</strong>
                          <small>
                            {(d.size / 1024).toFixed(0)} KB
                            {d.pages.length ? ` · ${d.pages.length} pages` : ""}
                            {!project
                              ? ` · ${data.projects.find((p) => p.id === d.projectId)?.name}`
                              : ""}
                          </small>
                        </div>
                      </Link>
                      {d.error && (
                        <small className="document-error">{d.error}</small>
                      )}
                    </td>
                    <td>{label(d.type)}</td>
                    <td>
                      <Badge value={d.status} />
                    </td>
                    <td className="nowrap">{date(d.createdAt)}</td>
                    <td>
                      <div className="row-actions">
                        {["failed", "requires_ocr"].includes(d.status) && (
                          <button
                            className="icon-button"
                            title="Retry processing"
                            aria-label={`Retry ${d.filename}`}
                            disabled={command.isPending}
                            onClick={() =>
                              command.mutate({
                                action: "retryDocument",
                                id: d.id,
                              })
                            }
                          >
                            <RefreshCw size={16} />
                          </button>
                        )}
                        <Link
                          className="icon-button"
                          aria-label={`Review ${d.filename}`}
                          href={`/projects/${d.projectId}/documents/${d.id}`}
                        >
                          <ArrowUpRight size={17} />
                        </Link>
                        <button
                          className="icon-button danger"
                          aria-label={`Delete ${d.filename}`}
                          disabled={command.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Delete ${d.filename}? Extracted fields will be removed and findings recalculated.`,
                              )
                            )
                              command.mutate({
                                action: "deleteDocument",
                                id: d.id,
                              });
                          }}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty icon={Files} title="No documents to show">
            <p>
              {search || type !== "all" || status !== "all"
                ? "Try changing the search or filters."
                : project
                  ? "Upload PDFs to start extracting and reconciling project information."
                  : "Open a project to upload your first documents."}
            </p>
            {!project && (
              <Link href="/projects" className="button secondary">
                Go to projects
              </Link>
            )}
          </Empty>
        )}
      </section>
      {documents.some((d) => d.status === "queued") && (
        <p className="muted">
          Documents are processed automatically inside the local app. No separate worker is needed.
        </p>
      )}
    </>
  );
}
import dynamic from "next/dynamic";
const PdfViewer = dynamic(() => import("./pdf-viewer"), {
  ssr: false,
  loading: () => (
    <div className="startup" role="status">
      Loading PDF viewer…
    </div>
  ),
});
function Review({
  document: d,
  documents,
}: {
  document: DocumentRecord;
  documents: DocumentRecord[];
}) {
  const command = useCommand();
  const [page, setPage] = useState(1);
  const [showText, setShowText] = useState(false);
  const [success, setSuccess] = useState("");
  const pending =
    d.fields.filter((f) => f.reviewStatus === "pending").length +
    d.lineItems.filter((l) => !l.reviewStatus || l.reviewStatus === "pending")
      .length;
  return (
    <>
      <Link className="back-link" href={`/projects/${d.projectId}/documents`}>
        <ArrowLeft size={15} />
        Back to documents
      </Link>
      <Heading
        title={d.filename}
        description="Verify every extracted value against the original source."
      >
        <Badge value={d.status} />
        <button
          disabled={
            command.isPending ||
            pending > 0 ||
            !d.fields.length ||
            d.status === "reviewed"
          }
          onClick={() =>
            command.mutate(
              { action: "approveDocument", id: d.id },
              {
                onSuccess: () =>
                  setSuccess(
                    "Document reviewed. Financial findings have been recalculated.",
                  ),
              },
            )
          }
        >
          <Check size={16} />
          Approve document
        </button>
      </Heading>
      <Notice error={command.error} />
      {success && (
        <div className="notice success" role="status">
          {success}
        </div>
      )}
      {d.error && <div className="notice error">{d.error}</div>}
      {d.type === "contractor_invoice" && (
        <div className="duplicate-control">
          <label>
            Duplicate designation
            <select
              aria-label="Duplicate designation"
              value={d.duplicateOf ?? ""}
              disabled={command.isPending}
              onChange={(e) => {
                if (
                  window.confirm(
                    "Change duplicate designation? Confirmed duplicate invoices are excluded from totals.",
                  )
                )
                  command.mutate({
                    action: "markDuplicate",
                    id: d.id,
                    duplicateOf: e.target.value || null,
                  });
              }}
            >
              <option value="">Include this invoice in totals</option>
              {documents
                .filter(
                  (other) =>
                    other.projectId === d.projectId &&
                    other.id !== d.id &&
                    other.type === "contractor_invoice" &&
                    !other.duplicateOf,
                )
                .map((other) => (
                  <option key={other.id} value={other.id}>
                    Duplicate of {other.filename}
                  </option>
                ))}
            </select>
          </label>
          <p>
            Only designate a duplicate after verifying both sources. This
            decision is recorded in the audit history.
          </p>
        </div>
      )}
      <div className="review-layout">
        <section className="panel pdf-panel">
          <div className="section-heading">
            <h2>Source document</h2>
            <div className="row-actions">
              <button
                className="secondary compact"
                onClick={() => setShowText(!showText)}
              >
                {showText ? "View PDF" : "Extracted text"}
              </button>
              <a
                className="icon-button"
                href={`/api/documents/${d.id}/download`}
                target="_blank"
                rel="noreferrer"
                aria-label="Open original PDF"
              >
                <ExternalLink size={16} />
              </a>
            </div>
          </div>
          {showText ? (
            <>
              <div className="pdf-toolbar">
                <button
                  className="secondary compact"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  Previous
                </button>
                <span>
                  Page {page} of {d.pages.length || 1}
                </span>
                <button
                  className="secondary compact"
                  disabled={page >= d.pages.length}
                  onClick={() => setPage(page + 1)}
                >
                  Next
                </button>
              </div>
              <pre className="page-text">
                {d.pages[page - 1] || "No extracted page text yet."}
              </pre>
            </>
          ) : (
            <PdfViewer id={d.id} page={page} setPage={setPage} />
          )}
        </section>
        <section className="panel fields-panel">
          <div className="section-heading">
            <div>
              <h2>Extracted information</h2>
              <p>{pending} fields and line items left to review</p>
            </div>
            <ScanLine size={19} />
          </div>
          <div className="classification">
            <label>
              Document classification
              <select
                value={d.type}
                disabled={
                  command.isPending ||
                  ["queued", "processing", "extracting", "uploading"].includes(
                    d.status,
                  )
                }
                onChange={(e) =>
                  command.mutate({
                    action: "changeType",
                    id: d.id,
                    type: e.target.value,
                  })
                }
              >
                {[
                  "construction_contract",
                  "change_order",
                  "contractor_invoice",
                  "unknown",
                ].map((t) => (
                  <option key={t} value={t}>
                    {label(t)}
                  </option>
                ))}
              </select>
            </label>
            <p>
              {d.explanation || "Classification will appear after extraction."}
            </p>
          </div>
          {d.fields.length ? (
            d.fields.map((f) => (
              <ReviewField
                key={`${d.id}:${f.name}:${f.reviewStatus}:${f.value}`}
                field={f}
                documentId={d.id}
                onEvidence={setPage}
              />
            ))
          ) : (
            <Empty icon={ScanLine} title="No extracted fields yet">
              <p>
                {d.pages.length
                  ? "PDF text is available locally. External AI is disabled, so no structured fields were generated."
                  : "Processing must complete before this document can be reviewed."}
              </p>
            </Empty>
          )}
          {d.lineItems.length > 0 && (
            <div className="line-items">
              <h3>Invoice line items</h3>
              <p className="muted">
                Source-extracted line items. Check references before relying on
                findings.
              </p>
              {d.lineItems.map((l, i) => (
                <ReviewLine
                  key={`${i}:${l.reviewStatus}:${l.amount}:${l.changeOrderReference}`}
                  line={l}
                  index={i}
                  documentId={d.id}
                  onEvidence={setPage}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
function ReviewField({
  field: f,
  documentId,
  onEvidence,
}: {
  field: DocumentRecord["fields"][number];
  documentId: string;
  onEvidence: (page: number) => void;
}) {
  const [value, setValue] = useState(f.value ?? "");
  const command = useCommand();
  return (
    <div className="review-field">
      <div className="field-top">
        <label htmlFor={`field-${f.name}`}>{label(f.name)}</label>
        <Badge value={f.reviewStatus} />
      </div>
      <input
        id={`field-${f.name}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Not found in document"
      />
      <small className="original-value">
        Original extraction: {f.originalValue ?? "Not found"}
      </small>
      {!f.supported && (
        <p className="field-error">
          Evidence could not be verified. Correct or reject this value.
        </p>
      )}
      {f.evidence.map((e, i) => (
        <button className="evidence" key={i} onClick={() => onEvidence(e.page)}>
          <FileText size={13} />
          <span>
            Page {e.page} · “{e.excerpt}”
          </span>
        </button>
      ))}
      <div className="field-actions">
        <button
          className="secondary compact"
          disabled={command.isPending || !f.supported || f.value === null}
          onClick={() =>
            command.mutate({
              action: "reviewField",
              id: documentId,
              name: f.name,
              value: f.value,
              status: "approved",
            })
          }
        >
          <Check size={13} />
          Approve
        </button>
        <button
          className="secondary compact"
          disabled={command.isPending}
          onClick={() =>
            command.mutate({
              action: "reviewField",
              id: documentId,
              name: f.name,
              value: value || null,
              status: "corrected",
            })
          }
        >
          <Pencil size={13} />
          Save correction
        </button>
        <button
          className="text-button compact"
          disabled={command.isPending}
          onClick={() =>
            command.mutate({
              action: "reviewField",
              id: documentId,
              name: f.name,
              value: null,
              status: "rejected",
            })
          }
        >
          <X size={13} />
          Reject
        </button>
      </div>
      <Notice error={command.error} />
    </div>
  );
}
function Findings({ data, project }: { data: Data; project?: Project }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [severity, setSeverity] = useState("all");
  const findings = Object.entries(data.summaries)
    .filter(([id]) => !project || id === project.id)
    .flatMap(([id, s]) => s.findings.map((f) => ({ ...f, projectId: id })))
    .filter(
      (f) =>
        `${f.title} ${f.description}`
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (status === "all" ||
          (data.findingReviews[`${f.projectId}:${f.key}`]?.status ?? "open") ===
            status) &&
        (severity === "all" || f.severity === severity),
    );
  return (
    <>
      {!project && (
        <Heading
          title="Findings"
          description="Potential issues to investigate, with clear rules and source documents."
        />
      )}
      <div className="notice">
        <ShieldCheck size={18} />
        <span>
          Findings highlight potential issues, not confirmed losses or fraud.
          Overlapping financial amounts must not be added together.
        </span>
      </div>
      <div className="toolbar">
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Search findings"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search findings…"
          />
        </div>
        <select
          aria-label="Finding status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="all">All statuses</option>
          {["open", "under_review", "confirmed", "dismissed", "resolved"].map(
            (s) => (
              <option value={s} key={s}>
                {label(s)}
              </option>
            ),
          )}
        </select>
        <select
          aria-label="Finding severity"
          value={severity}
          onChange={(e) => setSeverity(e.target.value)}
        >
          <option value="all">All severities</option>
          {["high", "medium", "low"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      {findings.length ? (
        <div className="findings-list">
          {findings.map((f) => (
            <FindingCard
              key={`${f.projectId}:${f.key}`}
              finding={f}
              projectId={f.projectId}
              data={data}
            />
          ))}
        </div>
      ) : (
        <section className="panel">
          <Empty icon={ShieldCheck} title="No findings to show">
            <p>
              Findings appear when processed documents trigger a reconciliation
              rule. An empty list does not certify a project as risk-free.
            </p>
          </Empty>
        </section>
      )}
    </>
  );
}
function FindingCard({
  finding: f,
  projectId,
  data,
}: {
  finding: Finding;
  projectId: string;
  data: Data;
}) {
  const review = data.findingReviews[`${projectId}:${f.key}`];
  const [reason, setReason] = useState(review?.reason ?? "");
  const [status, setStatus] = useState(review?.status ?? "open");
  const [saved, setSaved] = useState(false);
  const command = useCommand();
  return (
    <article className="panel finding-card">
      <div className="finding-card-heading">
        <span className="finding-symbol">
          <CircleAlert size={21} />
        </span>
        <div>
          <div className="inline-badges">
            <Badge value={f.severity} />
            <Badge value={review?.status ?? "open"} />
            {f.provisional && <span className="provisional">Provisional</span>}
          </div>
          <h2>{f.title}</h2>
          <p>{f.description}</p>
        </div>
        <div className="finding-impact">
          <small>Potential impact</small>
          <strong>{money(f.impact, f.currency)}</strong>
        </div>
      </div>
      <div className="finding-detail">
        <div>
          <h3>Recommended next step</h3>
          <p>{f.action}</p>
          <small className="muted">Rule: {f.rule}</small>
        </div>
        <div>
          <h3>Source documents</h3>
          {f.documents.map((id) => {
            const d = data.documents.find((d) => d.id === id);
            return d ? (
              <Link
                className="source-link"
                key={id}
                href={`/projects/${projectId}/documents/${id}`}
              >
                <FileText size={14} />
                {d.filename}
                <ArrowUpRight size={13} />
              </Link>
            ) : null;
          })}
        </div>
      </div>
      <form
        className="finding-review"
        onSubmit={(e) => {
          e.preventDefault();
          command.mutate(
            { action: "reviewFinding", projectId, key: f.key, status, reason },
            { onSuccess: () => setSaved(true) },
          );
        }}
      >
        <select
          aria-label={`Review status for ${f.title}`}
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as FindingReview["status"]);
            setSaved(false);
          }}
        >
          {["open", "under_review", "confirmed", "dismissed", "resolved"].map(
            (s) => (
              <option key={s} value={s}>
                {label(s)}
              </option>
            ),
          )}
        </select>
        <input
          aria-label="Review reason"
          placeholder={
            status === "dismissed"
              ? "Dismissal reason (required)"
              : "Review note (optional)"
          }
          required={status === "dismissed"}
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setSaved(false);
          }}
        />
        <button className="secondary" disabled={command.isPending}>
          {command.isPending ? "Saving…" : "Save review"}
        </button>
        {saved && (
          <span className="saved" role="status">
            <Check size={14} />
            Saved
          </span>
        )}
      </form>
      <Notice error={command.error} />
    </article>
  );
}
function SettingsPage({ data }: { data: Data }) {
  return (
    <>
      <Heading
        title="Settings & setup"
        description="Local processing and temporary storage for this proof of concept."
      />
      <div className="settings-grid">
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Local workspace</h2>
              <p>Configuration is managed in your server environment.</p>
            </div>
            <Settings size={20} />
          </div>
          <dl className="snapshot">
            <div>
              <dt>Workspace mode</dt>
              <dd>{data.configuration.mode}</dd>
            </div>
            <div>
              <dt>Workspace data</dt>
              <dd>{data.configuration.database}</dd>
            </div>
            <div>
              <dt>Document storage</dt>
              <dd>{data.configuration.storage}</dd>
            </div>
            <div>
              <dt>Background processing</dt>
              <dd>{data.configuration.worker}</dd>
            </div>
            <div>
              <dt>AI extraction</dt>
              <dd>
                <Badge
                  value={data.configuration.ai ? "configured" : "disabled"}
                />
              </dd>
            </div>
          </dl>
          <div className="setup-instructions">
            <h3>Local and temporary</h3>
            <p>
              PDFs, projects, extracted text and review history live only in
              this app’s server memory. Refreshing a page keeps them; restarting
              the app clears them. No database, cloud storage or separate worker
              is needed.
            </p>
            <p>
              External AI is disabled by default. Preview and text extraction
              run locally. Enabling external AI explicitly would send document
              text to OpenAI.
            </p>
          </div>
        </section>
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Synthetic Oakwood dataset</h2>
              <p>Practice the review flow using clearly labeled test PDFs.</p>
            </div>
            <FileText size={20} />
          </div>
          <div className="setup-instructions">
            <p>
              Create an Oakwood project in USD, then upload the contract, three
              approved changes, pending change and four invoices below. These
              are test documents, not AI results.
            </p>
            <div className="fixture-links">
              {[
                "contract",
                "co-001",
                "co-002",
                "co-003",
                "co-pending",
                "inv-001",
                "inv-002",
                "inv-003",
                "inv-004",
                "inv-duplicate",
                "inv-missing-reference",
              ].map((name) => (
                <a key={name} href={`/fixtures/${name}.pdf`} download>
                  <Download size={14} />
                  {name}.pdf
                </a>
              ))}
            </div>
            <p className="muted">
              Core scenario: $2,450,000 original + $150,000 approved changes.
              $185,000 in change-order invoices includes $35,000 against a
              pending change. Duplicate and missing-reference files are
              additional test cases.
            </p>
          </div>
        </section>
      </div>
      <div className="notice">
        <CircleAlert size={18} />
        <span>
          This is an independent, single-organization POC. Authentication is
          intentionally omitted per the specification. Use synthetic data only.
          This workspace runs locally and is not production-ready.
        </span>
      </div>
    </>
  );
}

function ReviewLine({
  line,
  index,
  documentId,
  onEvidence,
}: {
  line: DocumentRecord["lineItems"][number];
  index: number;
  documentId: string;
  onEvidence: (n: number) => void;
}) {
  const [amount, setAmount] = useState(line.amount ?? "");
  const [reference, setReference] = useState(line.changeOrderReference ?? "");
  const [workType, setWorkType] = useState(line.workType);
  const command = useCommand();
  function save(status: "approved" | "corrected" | "rejected") {
    command.mutate({
      action: "reviewLine",
      id: documentId,
      index,
      amount: amount || null,
      reference: reference || null,
      workType,
      status,
    });
  }
  return (
    <div className="review-line">
      <div className="field-top">
        <strong>{line.description}</strong>
        <Badge value={line.reviewStatus ?? "pending"} />
      </div>
      <label>
        Line amount
        <input value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <label>
        Change order reference
        <input
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
      </label>
      <label>
        Work type
        <select
          value={workType}
          onChange={(e) => setWorkType(e.target.value as typeof workType)}
        >
          {["original", "change_order", "unknown"].map((t) => (
            <option value={t} key={t}>
              {label(t)}
            </option>
          ))}
        </select>
      </label>
      {line.original && (
        <small className="original-value">
          Original: {line.original.amount ?? "Unknown amount"} ·{" "}
          {line.original.changeOrderReference ?? "No reference"} ·{" "}
          {line.original.workType}
        </small>
      )}
      {line.evidence.map((e, j) => (
        <button className="evidence" key={j} onClick={() => onEvidence(e.page)}>
          Page {e.page}: {e.excerpt}
        </button>
      ))}
      <div className="field-actions">
        <button
          className="secondary compact"
          disabled={command.isPending}
          onClick={() => save("approved")}
        >
          Approve
        </button>
        <button
          className="secondary compact"
          disabled={command.isPending}
          onClick={() => save("corrected")}
        >
          Save correction
        </button>
        <button
          className="text-button compact"
          disabled={command.isPending}
          onClick={() => save("rejected")}
        >
          Reject
        </button>
      </div>
      <Notice error={command.error} />
    </div>
  );
}
