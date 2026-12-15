"use client";

import { useMemo, type ChangeEvent } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  useFieldArray,
  useForm,
  useWatch,
  type FieldErrors,
} from "react-hook-form";
import {
  ChevronDown,
  FolderTree,
  Hash,
  Link2,
  ListChecks,
  LoaderCircle,
  Lock,
  Plus,
  Trash2,
} from "lucide-react";

import { ModuleIcon } from "@/components/ui/module-icon";

import type { ManagedMenu } from "../menus.types";
import {
  createMenuFormSchema,
  type MenuFormComponentValues,
  type MenuFormValues,
} from "../menus.validation";
import {
  getNextComponentOrder,
  getNextModuleOrder,
  getParentOptions,
  slugifyKey,
} from "../menus.utils";

const ICON_OPTIONS = [
  { value: "menu", label: "Menu" },
  { value: "dashboard", label: "Dashboard" },
  { value: "users", label: "Users" },
  { value: "user", label: "User" },
  { value: "role", label: "Roles" },
  { value: "permission", label: "Permissions" },
  { value: "doctor", label: "Doctor" },
  { value: "patient", label: "Patient" },
  { value: "calendar", label: "Calendar" },
  { value: "prescription", label: "Prescription" },
  { value: "medicine", label: "Medicine" },
  { value: "stock", label: "Stock" },
  { value: "package", label: "Package" },
  { value: "billing", label: "Billing" },
  { value: "component", label: "Component" },
  { value: "document", label: "Document" },
  { value: "settings", label: "Settings" },
  { value: "clinic", label: "Clinic" },
  { value: "activity", label: "Activity" },
];

type MenuFormProps = {
  mode: "create" | "edit";
  menus: ManagedMenu[];
  menuId?: string;
  defaultValues?: Partial<MenuFormValues>;
  submitting: boolean;
  error: string | null;
  onSubmit: (values: MenuFormValues) => Promise<void>;
  onCancel: () => void;
  onDeleteComponent?: (component: MenuFormComponentValues) => void;
  deletingComponentId?: string | null;
};

const inputClassName =
  "h-11 w-full rounded-xl border border-slate-200 bg-white text-sm text-slate-950 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";

const paddedInputClassName = `${inputClassName} px-3.5`;

const selectClassName = `${inputClassName} appearance-none pl-3.5 pr-10`;

const selectChevronClassName =
  "pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400";

export function MenuForm({
  mode,
  menus,
  menuId,
  defaultValues,
  submitting,
  error,
  onSubmit,
  onCancel,
  onDeleteComponent,
  deletingComponentId = null,
}: MenuFormProps) {
  const schema = useMemo(() => createMenuFormSchema(), []);
  const fallbackComponents: MenuFormComponentValues[] = [
    { componentName: "", componentKey: "", componentOrder: "1" },
  ];

  const {
    register,
    control,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors },
  } = useForm<MenuFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      moduleName: defaultValues?.moduleName ?? "",
      moduleKey: defaultValues?.moduleKey ?? "",
      moduleUrl: defaultValues?.moduleUrl ?? "",
      moduleIcon: defaultValues?.moduleIcon ?? "menu",
      menuType: defaultValues?.menuType ?? "primary",
      parentModuleId: defaultValues?.parentModuleId ?? "",
      moduleOrder:
        defaultValues?.moduleOrder ??
        String(getNextModuleOrder(menus, null, menuId)),
      components:
        defaultValues?.components && defaultValues.components.length > 0
          ? defaultValues.components
          : fallbackComponents,
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: "components",
  });

  const menuType = useWatch({
    control,
    name: "menuType",
    defaultValue: defaultValues?.menuType ?? "primary",
  });
  const parentModuleId = useWatch({
    control,
    name: "parentModuleId",
    defaultValue: defaultValues?.parentModuleId ?? "",
  });
  const moduleIcon = useWatch({
    control,
    name: "moduleIcon",
    defaultValue: defaultValues?.moduleIcon ?? "menu",
  });
  const components = useWatch({
    control,
    name: "components",
    defaultValue:
      defaultValues?.components && defaultValues.components.length > 0
        ? defaultValues.components
        : fallbackComponents,
  });

  const iconOptions = useMemo(() => {
    if (ICON_OPTIONS.some((option) => option.value === moduleIcon)) {
      return ICON_OPTIONS;
    }

    return [...ICON_OPTIONS, { value: moduleIcon, label: moduleIcon }];
  }, [moduleIcon]);

  const parentOptions = useMemo(() => {
    const options = getParentOptions(menus, menuId);
    const currentParentId = defaultValues?.parentModuleId;

    if (
      currentParentId &&
      !options.some((menu) => menu._id === currentParentId)
    ) {
      const currentParent = menus.find((menu) => menu._id === currentParentId);

      if (currentParent) {
        options.push(currentParent);
      }
    }

    return options;
  }, [defaultValues?.parentModuleId, menuId, menus]);

  const childCount = useMemo(
    () =>
      menuId
        ? menus.filter((menu) => menu.parentModuleId === menuId).length
        : 0,
    [menuId, menus],
  );
  const typeLocked = mode === "edit" && childCount > 0;

  const suggestedOrder = getNextModuleOrder(
    menus,
    menuType === "secondary" ? parentModuleId || null : null,
    menuId,
  );

  const componentErrors = errors.components as
    | Array<FieldErrors<MenuFormComponentValues> | undefined>
    | undefined;

  function handleMenuNameChange(event: ChangeEvent<HTMLInputElement>) {
    if (getValues("moduleKey").trim().length === 0) {
      setValue("moduleKey", slugifyKey(event.target.value));
    }
  }

  function handleMenuTypeChange(event: ChangeEvent<HTMLSelectElement>) {
    if (event.target.value === "primary") {
      setValue("parentModuleId", "");
    }

    if (mode === "create") {
      setValue(
        "moduleOrder",
        String(
          getNextModuleOrder(
            menus,
            event.target.value === "secondary" ? parentModuleId || null : null,
            menuId,
          ),
        ),
      );
    }
  }

  function handleParentChange(event: ChangeEvent<HTMLSelectElement>) {
    if (mode === "create") {
      setValue(
        "moduleOrder",
        String(
          getNextModuleOrder(menus, event.target.value || null, menuId),
        ),
      );
    }
  }

  function handleComponentNameChange(
    index: number,
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const currentName = components?.[index]?.componentName ?? "";
    const currentKey = components?.[index]?.componentKey ?? "";
    const nextName = event.target.value;

    // Auto-generate key from name while key is empty or still matches the auto-slugged name.
    // Uses watched (pre-change) values to avoid RHF getValues timing issues.
    if (!currentKey.trim() || currentKey === slugifyKey(currentName)) {
      setValue(`components.${index}.componentKey`, slugifyKey(nextName), {
        shouldDirty: true,
        shouldTouch: true,
        shouldValidate: true,
      });
    }
  }

  function handleAddComponent() {
    append({
      componentName: "",
      componentKey: "",
      componentOrder: String(getNextComponentOrder(components ?? [])),
    });
  }

  return (
    <form
      className="space-y-5"
      onSubmit={handleSubmit(async (values) => {
        await onSubmit(values);
      })}
      noValidate
    >
      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm leading-6 text-rose-700"
        >
          {error}
        </div>
      ) : null}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2">
          <FolderTree className="size-4.5 text-teal-700" />
          <h2 className="text-sm font-semibold text-slate-950">Menu details</h2>
        </div>

        <div className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="moduleName"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu name
              </label>
              <input
                id="moduleName"
                type="text"
                placeholder="e.g. Role Management"
                aria-invalid={errors.moduleName ? "true" : "false"}
                className={paddedInputClassName}
                {...register("moduleName", {
                  onChange: handleMenuNameChange,
                })}
              />
              {errors.moduleName ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.moduleName.message}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="moduleKey"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu key
              </label>
              <input
                id="moduleKey"
                type="text"
                placeholder="role_management"
                aria-invalid={errors.moduleKey ? "true" : "false"}
                className={`${paddedInputClassName} font-mono text-[13px]`}
                {...register("moduleKey")}
              />
              {errors.moduleKey ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.moduleKey.message}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Lowercase letters, numbers, _ or - only.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="moduleUrl"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu URL
              </label>
              <div className="relative">
                <Link2
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="moduleUrl"
                  type="text"
                  placeholder="/role"
                  className={`${inputClassName} pl-11 pr-4 font-mono text-[13px]`}
                  {...register("moduleUrl")}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Optional. Frontend routes can still be overridden by module key.
              </p>
            </div>

            <div>
              <label
                htmlFor="moduleIcon"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu icon
              </label>
              <div className="flex items-center gap-2">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600">
                  <ModuleIcon name={moduleIcon} className="size-5" />
                </span>
                <div className="relative flex-1">
                  <select
                    id="moduleIcon"
                    className={selectClassName}
                    {...register("moduleIcon")}
                  >
                    {iconOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className={selectChevronClassName}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label
                htmlFor="menuType"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu type
              </label>
              {typeLocked ? (
                <>
                  <input type="hidden" {...register("menuType")} />
                  <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-600">
                    <Lock className="size-4 text-slate-400" />
                    {menuType === "secondary" ? "Sub menu" : "Primary menu"}
                  </div>
                  <p className="mt-2 text-xs leading-5 text-slate-400">
                    This menu has sub menus. Change their parent before changing
                    the type.
                  </p>
                </>
              ) : (
                <div className="relative">
                  <select
                    id="menuType"
                    className={selectClassName}
                    {...register("menuType", {
                      onChange: handleMenuTypeChange,
                    })}
                  >
                    <option value="primary">Primary menu</option>
                    <option value="secondary">
                      Sub menu (inside a primary)
                    </option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className={selectChevronClassName}
                  />
                </div>
              )}
            </div>

            {menuType === "secondary" ? (
              <div>
                <label
                  htmlFor="parentModuleId"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Parent menu
                </label>
                <div className="relative">
                  <select
                    id="parentModuleId"
                    aria-invalid={errors.parentModuleId ? "true" : "false"}
                    className={selectClassName}
                    {...register("parentModuleId", {
                      onChange: handleParentChange,
                    })}
                  >
                    <option value="">Select a primary menu</option>
                    {parentOptions.map((menu) => (
                      <option key={menu._id} value={menu._id}>
                        {menu.moduleName}
                        {menu.isActive ? "" : " (inactive)"}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    className={selectChevronClassName}
                  />
                </div>
                {errors.parentModuleId ? (
                  <p className="mt-2 text-xs font-medium text-rose-600">
                    {errors.parentModuleId.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            <div>
              <label
                htmlFor="moduleOrder"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Menu order
              </label>
              <div className="relative">
                <Hash
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  id="moduleOrder"
                  type="text"
                  inputMode="numeric"
                  aria-invalid={errors.moduleOrder ? "true" : "false"}
                  className={`${inputClassName} pl-11 pr-4`}
                  {...register("moduleOrder")}
                />
              </div>
              {errors.moduleOrder ? (
                <p className="mt-2 text-xs font-medium text-rose-600">
                  {errors.moduleOrder.message}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-400">
                  Next available under this parent: {suggestedOrder}
                </p>
              )}
            </div>
          </div>

          {typeLocked ? null : (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-xs leading-5 text-slate-500">
              Sub menus appear inside a primary menu in the sidebar. A menu
              needs at least one enabled component before it becomes visible to
              a role.
            </p>
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ListChecks className="size-4.5 text-teal-700" />
            <h2 className="text-sm font-semibold text-slate-950">
              Components
            </h2>
          </div>
          <button
            type="button"
            onClick={handleAddComponent}
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="size-4" />
            Add component
          </button>
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-400">
          Components are the individual pieces of the screen, such as the table,
          cards, add button, or row actions.
        </p>

        <div className="mt-5 space-y-3">
          {fields.map((field, index) => (
            <div
              key={field.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Component {index + 1}
                </p>
                {(() => {
                  const isSaved = Boolean(field._id);
                  const isDeleting =
                    isSaved && deletingComponentId === field._id;
                  const disabled = isSaved
                    ? !onDeleteComponent || submitting || Boolean(deletingComponentId)
                    : submitting || fields.length === 1;

                  return (
                    <button
                      type="button"
                      onClick={() => {
                        if (isSaved) {
                          if (field._id && onDeleteComponent) {
                            onDeleteComponent({
                              _id: field._id,
                              componentName:
                                getValues(`components.${index}.componentName`) ?? "",
                              componentKey:
                                getValues(`components.${index}.componentKey`) ?? "",
                              componentOrder:
                                getValues(`components.${index}.componentOrder`) ?? String(index + 1),
                            });
                          }
                          return;
                        }

                        remove(index);
                      }}
                      disabled={disabled}
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-40"
                      aria-label={
                        isSaved
                          ? `Delete component ${index + 1}`
                          : `Remove component ${index + 1}`
                      }
                      title={
                        isSaved
                          ? "Delete component"
                          : fields.length === 1
                            ? "A menu needs at least one component"
                            : "Remove component"
                      }
                    >
                      {isDeleting ? (
                        <LoaderCircle className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </button>
                  );
                })()}
              </div>

              {field._id ? (
                <input
                  type="hidden"
                  {...register(`components.${index}._id`)}
                />
              ) : null}

              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1.4fr_0.6fr]">
                <div>
                  <label
                    htmlFor={`components-${index}-name`}
                    className="mb-1.5 block text-xs font-medium text-slate-600"
                  >
                    Name
                  </label>
                  <input
                    id={`components-${index}-name`}
                    type="text"
                    placeholder="e.g. Role Table"
                    aria-invalid={
                      componentErrors?.[index]?.componentName
                        ? "true"
                        : "false"
                    }
                    className={paddedInputClassName}
                    {...register(`components.${index}.componentName`, {
                      onChange: (event) =>
                        handleComponentNameChange(index, event),
                    })}
                  />
                  {componentErrors?.[index]?.componentName ? (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {componentErrors[index]?.componentName?.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor={`components-${index}-key`}
                    className="mb-1.5 block text-xs font-medium text-slate-600"
                  >
                    Key
                  </label>
                  <input
                    id={`components-${index}-key`}
                    type="text"
                    placeholder="role_table"
                    aria-invalid={
                      componentErrors?.[index]?.componentKey
                        ? "true"
                        : "false"
                    }
                    className={`${paddedInputClassName} font-mono text-[13px]`}
                    {...register(`components.${index}.componentKey`)}
                  />
                  {componentErrors?.[index]?.componentKey ? (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {componentErrors[index]?.componentKey?.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label
                    htmlFor={`components-${index}-order`}
                    className="mb-1.5 block text-xs font-medium text-slate-600"
                  >
                    Order
                  </label>
                  <input
                    id={`components-${index}-order`}
                    type="text"
                    inputMode="numeric"
                    aria-invalid={
                      componentErrors?.[index]?.componentOrder
                        ? "true"
                        : "false"
                    }
                    className={paddedInputClassName}
                    {...register(`components.${index}.componentOrder`)}
                  />
                  {componentErrors?.[index]?.componentOrder ? (
                    <p className="mt-1.5 text-xs font-medium text-rose-600">
                      {componentErrors[index]?.componentOrder?.message}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>

        {components && components.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-700">
            Add at least one component before saving.
          </p>
        ) : null}
      </section>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={onCancel}
          disabled={submitting}
          className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {submitting ? <LoaderCircle className="size-4 animate-spin" /> : null}
          {submitting
            ? "Saving..."
            : mode === "create"
              ? "Create menu"
              : "Save changes"}
        </button>
      </div>
    </form>
  );
}
