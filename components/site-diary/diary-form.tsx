"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2Icon, PlusIcon, Trash2Icon } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { FormError, FormField, FormGrid } from "@/components/ui/form-field";
import { createSiteDiaryBatchAction, updateSiteDiaryEntryAction } from "@/lib/actions/site-diary";
import { useAction } from "@/lib/hooks/use-action";
import { todayISO } from "@/lib/format";
import { BREAK_OPTIONS, TIME_OPTIONS, WORK_TYPES, formatMinutes, workedMinutes } from "@/lib/site-diary/time";
import { createSiteDiaryBatchSchema, updateSiteDiaryEntrySchema } from "@/lib/validation/site-diary";
import type { SiteDiaryScope } from "@/lib/site-diary/access";

type ProjectOpt = {
  id: string;
  code: string | null;
  name: string;
  site_id: string | null;
  milestones: { id: string; name: string }[];
};

const batchValues = createSiteDiaryBatchSchema;
type BatchValues = z.input<typeof batchValues>;

const defaultLine = {
  workType: "Labour",
  projectId: "",
  milestoneId: "",
  siteId: "",
  timeIn: "08:00",
  timeOut: "17:00",
  breakMinutes: 60,
  workDescription: "",
  status: "draft" as const,
};

type SupplierOpt = { id: string; code: string; name: string };

export function SiteDiaryBatchForm({
  employees,
  suppliers,
  projects,
  sites,
  scope = "all",
}: {
  employees: { id: string; employee_code: string; first_name: string; last_name: string }[];
  suppliers: SupplierOpt[];
  projects: ProjectOpt[];
  sites: { id: string; name: string }[];
  scope?: SiteDiaryScope;
}) {
  const selfOnly = scope === "self";
  const router = useRouter();
  const form = useForm<BatchValues>({
    resolver: zodResolver(batchValues),
    defaultValues: {
      workerKind: "employee",
      employeeId: selfOnly ? (employees[0]?.id ?? "") : (employees[0]?.id ?? ""),
      supplierId: "",
      contractorPersonName: "",
      workDate: todayISO(),
      lines: [{ ...defaultLine }],
    },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "lines" });
  const { run, isPending, error, fieldErrors } = useAction(createSiteDiaryBatchAction, {
    successMessage: (d) => `${d.count} ${d.count === 1 ? "entry" : "entries"} saved.`,
    onSuccess: () => router.push("/site-diary"),
  });

  const watchLines = form.watch("lines");
  const workerKind = form.watch("workerKind");
  const supplierId = form.watch("supplierId");

  return (
    <form onSubmit={form.handleSubmit((v) => run(v))} className="flex flex-col gap-5" noValidate>
      <FormError message={error} />
      <FormGrid>
        {selfOnly ? (
          <FormField label="Employee" htmlFor="employeeId" required error={fieldErrors.employeeId}>
            <NativeSelect id="employeeId" disabled {...form.register("employeeId")}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employee_code} · {e.first_name} {e.last_name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : (
          <FormField label="Who is on site?" htmlFor="workerKind" required>
            <NativeSelect
              id="workerKind"
              {...form.register("workerKind", {
                onChange: (e) => {
                  const kind = e.target.value as "employee" | "contractor";
                  form.setValue("workerKind", kind);
                  if (kind === "employee" && !form.getValues("employeeId") && employees[0]) {
                    form.setValue("employeeId", employees[0].id);
                  }
                  if (kind === "contractor" && !form.getValues("supplierId") && suppliers[0]) {
                    form.setValue("supplierId", suppliers[0].id);
                  }
                },
              })}
            >
              <option value="employee">McMorrow employee</option>
              <option value="contractor">Contractor</option>
            </NativeSelect>
          </FormField>
        )}
        {!selfOnly && workerKind === "employee" ? (
          <FormField label="Employee" htmlFor="employeeId" required error={fieldErrors.employeeId}>
            <NativeSelect id="employeeId" {...form.register("employeeId")}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employee_code} · {e.first_name} {e.last_name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : !selfOnly ? (
          <FormField label="Contractor (supplier)" htmlFor="supplierId" required error={fieldErrors.supplierId}>
            <NativeSelect
              id="supplierId"
              {...form.register("supplierId", {
                onChange: (e) => {
                  form.setValue("supplierId", e.target.value);
                  if (!e.target.value) form.setValue("contractorPersonName", "");
                },
              })}
            >
              <option value="">Select a contractor</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : null}
        {workerKind === "contractor" && supplierId ? (
          <FormField
            label="Name of contractor"
            htmlFor="contractorPersonName"
            required
            error={fieldErrors.contractorPersonName}
          >
            <Input
              id="contractorPersonName"
              autoComplete="name"
              placeholder="Person on site"
              {...form.register("contractorPersonName")}
            />
          </FormField>
        ) : null}
        <FormField label="Work date" htmlFor="workDate" required error={fieldErrors.workDate}>
          <Input id="workDate" type="date" {...form.register("workDate")} />
        </FormField>
      </FormGrid>

      <div className="flex flex-col gap-4">
        {fields.map((field, index) => (
          <DiaryLineCard
            key={field.id}
            index={index}
            form={form}
            projects={projects}
            sites={sites}
            onRemove={() => remove(index)}
            canRemove={fields.length > 1}
            minutes={workedMinutes(
              watchLines[index]?.timeIn ?? "08:00",
              watchLines[index]?.timeOut ?? "17:00",
              Number(watchLines[index]?.breakMinutes ?? 60),
            )}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => append({ ...defaultLine })}>
          <PlusIcon className="size-4" /> Add more for this day
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2Icon className="animate-spin" /> : null}
          Save entries
        </Button>
      </div>
    </form>
  );
}

function DiaryLineCard({
  index,
  form,
  projects,
  sites,
  onRemove,
  canRemove,
  minutes,
}: {
  index: number;
  form: ReturnType<typeof useForm<BatchValues>>;
  projects: ProjectOpt[];
  sites: { id: string; name: string }[];
  onRemove: () => void;
  canRemove: boolean;
  minutes: number;
}) {
  const projectId = form.watch(`lines.${index}.projectId`);
  const milestones = useMemo(() => projects.find((p) => p.id === projectId)?.milestones ?? [], [projects, projectId]);

  const err = (key: string) => fieldErrorsAt(form, `lines.${index}.${key}`);

  return (
    <div className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-sm font-medium">
          Line {index + 1} · Time {formatMinutes(minutes)}
        </p>
        {canRemove ? (
          <Button type="button" variant="ghost" size="icon-sm" onClick={onRemove} aria-label="Remove line">
            <Trash2Icon className="size-4 text-destructive" />
          </Button>
        ) : null}
      </div>
      <FormGrid>
        <FormField label="Work type" htmlFor={`workType-${index}`} required>
          <NativeSelect id={`workType-${index}`} {...form.register(`lines.${index}.workType`)}>
            {WORK_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Site" htmlFor={`siteId-${index}`}>
          <NativeSelect id={`siteId-${index}`} {...form.register(`lines.${index}.siteId`)}>
            <option value="">— None —</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Project" htmlFor={`projectId-${index}`}>
          <NativeSelect
            id={`projectId-${index}`}
            {...form.register(`lines.${index}.projectId`, {
              onChange: () => form.setValue(`lines.${index}.milestoneId`, ""),
            })}
          >
            <option value="">— None —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code ? `${p.code} · ` : ""}
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Phase (milestone)" htmlFor={`milestoneId-${index}`}>
          <NativeSelect id={`milestoneId-${index}`} {...form.register(`lines.${index}.milestoneId`)} disabled={!projectId}>
            <option value="">{projectId ? "— Select phase —" : "Select a project first"}</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Time in" htmlFor={`timeIn-${index}`} required error={err("timeIn")}>
          <NativeSelect id={`timeIn-${index}`} {...form.register(`lines.${index}.timeIn`)}>
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Time out" htmlFor={`timeOut-${index}`} required error={err("timeOut")}>
          <NativeSelect id={`timeOut-${index}`} {...form.register(`lines.${index}.timeOut`)}>
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Break" htmlFor={`break-${index}`}>
          <NativeSelect
            id={`break-${index}`}
            value={String(form.watch(`lines.${index}.breakMinutes`))}
            onChange={(e) => form.setValue(`lines.${index}.breakMinutes`, Number(e.target.value))}
          >
            {BREAK_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m === 0 ? "No break" : `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`.replace(/^0h /, "")}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Status" htmlFor={`status-${index}`}>
          <NativeSelect id={`status-${index}`} {...form.register(`lines.${index}.status`)}>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
          </NativeSelect>
        </FormField>
        <FormField
          label="Description of works"
          htmlFor={`desc-${index}`}
          className="md:col-span-2"
          error={err("workDescription")}
        >
          <Textarea id={`desc-${index}`} rows={3} {...form.register(`lines.${index}.workDescription`)} placeholder="What was done on site today?" />
        </FormField>
      </FormGrid>
    </div>
  );
}

function fieldErrorsAt(form: ReturnType<typeof useForm<BatchValues>>, path: string): string | undefined {
  const parts = path.split(".");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let cur: any = form.formState.errors;
  for (const p of parts) cur = cur?.[p];
  return cur?.message as string | undefined;
}

export function SiteDiaryEditForm({
  entry,
  employees,
  suppliers,
  projects,
  sites,
  scope = "all",
}: {
  entry: {
    id: string;
    worker_kind: "employee" | "contractor";
    employee_id: string | null;
    supplier_id: string | null;
    contractor_person_name: string | null;
    work_date: string;
    site_id: string | null;
    project_id: string | null;
    milestone_id: string | null;
    work_type: string;
    time_in: string;
    time_out: string;
    break_minutes: number;
    work_description: string;
    status: "draft" | "submitted";
  };
  employees: { id: string; employee_code: string; first_name: string; last_name: string }[];
  suppliers: SupplierOpt[];
  projects: ProjectOpt[];
  sites: { id: string; name: string }[];
  scope?: SiteDiaryScope;
}) {
  const selfOnly = scope === "self";
  const router = useRouter();
  const form = useForm<z.input<typeof updateSiteDiaryEntrySchema>>({
    resolver: zodResolver(updateSiteDiaryEntrySchema),
    defaultValues: {
      id: entry.id,
      workerKind: entry.worker_kind ?? (entry.supplier_id ? "contractor" : "employee"),
      employeeId: entry.employee_id ?? "",
      supplierId: entry.supplier_id ?? "",
      contractorPersonName: entry.contractor_person_name ?? "",
      workDate: entry.work_date.slice(0, 10),
      workType: entry.work_type,
      projectId: entry.project_id ?? "",
      milestoneId: entry.milestone_id ?? "",
      siteId: entry.site_id ?? "",
      timeIn: String(entry.time_in).slice(0, 5),
      timeOut: String(entry.time_out).slice(0, 5),
      breakMinutes: entry.break_minutes,
      workDescription: entry.work_description,
      status: entry.status,
    },
  });
  const { run, isPending, error } = useAction(updateSiteDiaryEntryAction, {
    successMessage: "Entry updated.",
    onSuccess: () => router.push("/site-diary"),
  });
  const projectId = form.watch("projectId");
  const milestones = useMemo(() => projects.find((p) => p.id === projectId)?.milestones ?? [], [projects, projectId]);
  const mins = workedMinutes(form.watch("timeIn"), form.watch("timeOut"), Number(form.watch("breakMinutes")));
  const editWorkerKind = form.watch("workerKind");
  const editSupplierId = form.watch("supplierId");

  return (
    <form onSubmit={form.handleSubmit((v) => run(v))} className="flex flex-col gap-5" noValidate>
      <FormError message={error} />
      <p className="text-sm text-muted-foreground">Time {formatMinutes(mins)}</p>
      <FormGrid>
        {selfOnly ? (
          <FormField label="Employee" required>
            <NativeSelect disabled {...form.register("employeeId")}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employee_code} · {e.first_name} {e.last_name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : (
          <FormField label="Who is on site?" required>
            <NativeSelect
              {...form.register("workerKind", {
                onChange: (e) => {
                  const kind = e.target.value as "employee" | "contractor";
                  form.setValue("workerKind", kind);
                },
              })}
            >
              <option value="employee">McMorrow employee</option>
              <option value="contractor">Contractor</option>
            </NativeSelect>
          </FormField>
        )}
        {!selfOnly && editWorkerKind === "employee" ? (
          <FormField label="Employee" required>
            <NativeSelect {...form.register("employeeId")}>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.employee_code} · {e.first_name} {e.last_name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : !selfOnly ? (
          <FormField label="Contractor (supplier)" required>
            <NativeSelect
              {...form.register("supplierId", {
                onChange: (e) => {
                  form.setValue("supplierId", e.target.value);
                  if (!e.target.value) form.setValue("contractorPersonName", "");
                },
              })}
            >
              <option value="">Select a contractor</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} · {s.name}
                </option>
              ))}
            </NativeSelect>
          </FormField>
        ) : null}
        {editWorkerKind === "contractor" && editSupplierId ? (
          <FormField label="Name of contractor" required>
            <Input autoComplete="name" placeholder="Person on site" {...form.register("contractorPersonName")} />
          </FormField>
        ) : null}
        <FormField label="Work date" required>
          <Input type="date" {...form.register("workDate")} />
        </FormField>
        <FormField label="Work type" required>
          <NativeSelect {...form.register("workType")}>
            {WORK_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Site">
          <NativeSelect {...form.register("siteId")}>
            <option value="">— None —</option>
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Project">
          <NativeSelect {...form.register("projectId")}>
            <option value="">— None —</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code ? `${p.code} · ` : ""}
                {p.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Phase">
          <NativeSelect {...form.register("milestoneId")} disabled={!projectId}>
            <option value="">—</option>
            {milestones.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Time in" required>
          <NativeSelect {...form.register("timeIn")}>
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Time out" required>
          <NativeSelect {...form.register("timeOut")}>
            {TIME_OPTIONS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Break (minutes)">
          <NativeSelect
            value={String(form.watch("breakMinutes"))}
            onChange={(e) => form.setValue("breakMinutes", Number(e.target.value))}
          >
            {BREAK_OPTIONS.map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </NativeSelect>
        </FormField>
        <FormField label="Status">
          <NativeSelect {...form.register("status")}>
            <option value="draft">Draft</option>
            <option value="submitted">Submitted</option>
          </NativeSelect>
        </FormField>
        <FormField label="Description of works" className="md:col-span-2">
          <Textarea rows={4} {...form.register("workDescription")} />
        </FormField>
      </FormGrid>
      <Button type="submit" disabled={isPending}>
        {isPending ? <Loader2Icon className="animate-spin" /> : null}
        Save changes
      </Button>
    </form>
  );
}