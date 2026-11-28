"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDown, ArrowUp, Edit2, Loader2, Plus, Star, X } from "lucide-react";
import { RESOURCES, rowToFormValues, type FieldDef, type ResourceKey } from "@/lib/admin/content-resources";
import { deleteContentItem, moveContentItem, saveContentItem } from "@/app/admin/content/actions";
import { Badge, Button, Card, EmptyState, ErrorNotice, Field, Input, Select, Table, Td, Textarea, Th, iconButtonClass } from "@/components/admin/ui";
import { DeleteButton } from "@/components/admin/delete-button";
import { ImageField, applyFieldErrors } from "@/components/admin/form-kit";
import { useToast } from "@/components/admin/toast";

type Row = Record<string, unknown> & { id: string };

export function ResourceManager({ resource, rows }: { resource: ResourceKey; rows: Row[] }) {
  const def = RESOURCES[resource];
  const router = useRouter();
  const toast = useToast();
  const [editing, setEditing] = useState<Row | "new" | null>(null);
  const [isMoving, startMove] = useTransition();

  const move = (id: string, direction: "up" | "down") =>
    startMove(async () => {
      const result = await moveContentItem(resource, id, direction);
      if (!result.ok) toast("error", result.error);
      router.refresh();
    });

  const titleOf = (row: Row) => String(row[def.columns.find((c) => c.kind !== "image")?.key ?? "id"] ?? def.singular);

  return (
    <>
      <Card
        title={def.plural}
        description={def.description}
        bodyClassName="p-0"
        actions={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus /> Add {def.singular}
          </Button>
        }
      >
        {rows.length === 0 ? (
          <EmptyState
            title={`No ${def.plural.toLowerCase()} yet`}
            description="Until you add some, the website keeps showing its built-in content."
            action={
              <Button onClick={() => setEditing("new")}>
                <Plus /> Add {def.singular}
              </Button>
            }
          />
        ) : (
          <Table>
            <thead>
              <tr>
                {def.orderable && <Th className="w-20">Order</Th>}
                {def.columns.map((col) => (
                  <Th key={col.key} className={col.kind === "image" ? "w-16" : undefined}>
                    {col.label}
                  </Th>
                ))}
                <Th align="right">Actions</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => (
                <tr key={row.id} className="hover:bg-gray-50">
                  {def.orderable && (
                    <Td>
                      <div className="flex gap-0.5">
                        <button
                          type="button"
                          className={iconButtonClass()}
                          disabled={index === 0 || isMoving}
                          onClick={() => move(row.id, "up")}
                          aria-label="Move up"
                          title="Move up"
                        >
                          <ArrowUp />
                        </button>
                        <button
                          type="button"
                          className={iconButtonClass()}
                          disabled={index === rows.length - 1 || isMoving}
                          onClick={() => move(row.id, "down")}
                          aria-label="Move down"
                          title="Move down"
                        >
                          <ArrowDown />
                        </button>
                      </div>
                    </Td>
                  )}
                  {def.columns.map((col) => (
                    <Td key={col.key}>
                      <CellValue kind={col.kind} value={row[col.key]} sub={col.subKey ? row[col.subKey] : undefined} />
                    </Td>
                  ))}
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" className={iconButtonClass()} onClick={() => setEditing(row)} aria-label={`Edit ${titleOf(row)}`} title="Edit">
                        <Edit2 />
                      </button>
                      <DeleteButton
                        action={deleteContentItem.bind(null, resource, row.id)}
                        itemName={titleOf(row)}
                        className={iconButtonClass("danger")}
                      />
                    </div>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {editing && (
        <EditDrawer
          key={editing === "new" ? "new" : editing.id}
          resource={resource}
          row={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function CellValue({ kind, value, sub }: { kind?: string; value: unknown; sub?: unknown }) {
  if (kind === "image") {
    return (
      <div className="h-10 w-10 overflow-hidden rounded-md bg-gray-100">
        {typeof value === "string" && value && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={value} alt="" className="h-full w-full object-cover" />
        )}
      </div>
    );
  }
  if (kind === "tags") {
    const tags = Array.isArray(value) ? (value as string[]) : [];
    return tags.length ? (
      <div className="flex max-w-md flex-wrap gap-1">
        {tags.map((t) => (
          <Badge key={t}>{t}</Badge>
        ))}
      </div>
    ) : (
      <span className="text-gray-400">—</span>
    );
  }
  if (kind === "rating") {
    const n = typeof value === "number" ? value : 0;
    return (
      <span className="inline-flex items-center gap-1 text-amber-600" aria-label={`${n} out of 5`}>
        <Star className="h-3.5 w-3.5 fill-current" /> {n}
      </span>
    );
  }
  if (kind === "badge") {
    return <Badge variant="blue">{String(value ?? "—")}</Badge>;
  }
  return (
    <div className="min-w-0 max-w-md">
      <p className="line-clamp-2 text-gray-900">{value ? String(value) : <span className="text-gray-400">—</span>}</p>
      {sub ? <p className="truncate text-caption text-gray-500">{String(sub)}</p> : null}
    </div>
  );
}

function EditDrawer({
  resource,
  row,
  onClose,
  onSaved,
}: {
  resource: ResourceKey;
  row?: Row;
  onClose: () => void;
  onSaved: () => void;
}) {
  const def = RESOURCES[resource];
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<Record<string, unknown>>({
    resolver: zodResolver(def.schema),
    defaultValues: rowToFormValues(def, row),
  });

  const close = () => {
    if (isDirty && !window.confirm("Discard your changes?")) return;
    onClose();
  };

  const onSubmit = async (values: Record<string, unknown>) => {
    setFormError(null);
    // Send the raw form values; the server parses them with the same schema.
    const result = await saveContentItem(resource, row?.id ?? null, values);
    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      setFormError(result.error);
      return;
    }
    toast("success", row ? "Changes saved." : `${capitalise(def.singular)} added.`);
    onSaved();
  };

  const errorFor = (name: string) => {
    const e = errors[name];
    return e && typeof e.message === "string" ? e.message : undefined;
  };

  return (
    <div className="fixed inset-0 z-[80]" role="dialog" aria-modal="true" aria-labelledby="drawer-title">
      <div className="absolute inset-0 bg-gray-900/30" onClick={close} />
      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="absolute inset-y-0 right-0 flex w-full max-w-lg flex-col bg-white shadow-xl"
      >
        <header className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id="drawer-title" className="text-section-title text-gray-900">
            {row ? `Edit ${def.singular}` : `Add ${def.singular}`}
          </h2>
          <button type="button" onClick={close} className={iconButtonClass()} aria-label="Close">
            <X />
          </button>
        </header>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
          {formError && <ErrorNotice title="Couldn't save">{formError}</ErrorNotice>}
          {def.fields.map((field) => (
            <FieldInput key={field.name} field={field} register={register} control={control} error={errorFor(field.name)} />
          ))}
        </div>

        <footer className="flex justify-end gap-2 border-t border-gray-200 px-5 py-3">
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="animate-spin" />}
            {row ? "Save changes" : `Add ${def.singular}`}
          </Button>
        </footer>
      </form>
    </div>
  );
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function FieldInput({
  field,
  register,
  control,
  error,
}: {
  field: FieldDef;
  register: ReturnType<typeof useForm<Record<string, unknown>>>["register"];
  control: ReturnType<typeof useForm<Record<string, unknown>>>["control"];
  error?: string;
}) {
  const id = `field-${field.name}`;
  const common = { id, "aria-invalid": !!error, placeholder: field.placeholder };

  let control_: React.ReactNode;
  switch (field.type) {
    case "textarea":
      control_ = <Textarea rows={4} {...common} {...register(field.name)} />;
      break;
    case "select":
      control_ = (
        <Select {...common} {...register(field.name)}>
          {field.options?.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </Select>
      );
      break;
    case "rating":
      control_ = (
        <Select {...common} {...register(field.name, { valueAsNumber: true })}>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? "star" : "stars"}
            </option>
          ))}
        </Select>
      );
      break;
    case "image":
      control_ = (
        <Controller
          control={control}
          name={field.name}
          render={({ field: f }) => (
            <ImageField
              value={typeof f.value === "string" ? f.value : ""}
              onChange={(img) => f.onChange(img?.url ?? "")}
              folder={field.folder ?? "misc"}
              aspect="aspect-[4/3]"
              className="max-w-xs"
              allowRemove
              invalid={!!error}
            />
          )}
        />
      );
      break;
    default:
      control_ = <Input {...common} {...register(field.name)} />;
  }

  return (
    <Field label={field.label} htmlFor={field.type === "image" ? undefined : id} required={field.required} hint={field.hint} error={error}>
      {control_}
    </Field>
  );
}
