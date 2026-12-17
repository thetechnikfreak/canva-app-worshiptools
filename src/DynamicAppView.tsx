import React, { useMemo } from "react";
import {
  Accordion,
  AccordionItem,
  Alert,
  Button,
  Checkbox,
  Column,
  Columns,
  FormField,
  MultilineInput,
  NumberInput,
  Rows,
  SegmentedControl,
  Select,
  Switch,
  TextInput,
} from "@canva/app-ui-kit";
import type { ServiceItem, StreamItem } from "./api";
import { useAppMessages, type Locale } from "./i18n";
import { MESSAGES } from "./messages";
import {
  buildFieldOptions,
  evaluateShowWhen,
  resolveLocalizedText,
  type DynamicFieldValues,
  type GatewayAction,
  type GatewayField,
  type GatewayUiSchema,
} from "./schema";

export interface DynamicAppViewProps {
  schema: GatewayUiSchema;
  locale: Locale;
  services: ServiceItem[];
  streams: StreamItem[];
  values: DynamicFieldValues;
  autoFilledFields: Record<string, boolean>;
  autoMatchedFields: Record<string, boolean>;
  detectedDesignTitle?: string;
  busyActionId: string | null;
  onChangeField: (field: GatewayField, value: string | number | boolean) => void;
  onTriggerAction: (action: GatewayAction) => void;
}

function isFieldFilled(value: string | number | boolean | undefined): boolean {
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return Number.isFinite(value);
  return Boolean(value);
}

function clampNumber(field: GatewayField, raw: number): number {
  let next = raw;
  if (field.min !== undefined && next < field.min) next = field.min;
  if (field.max !== undefined && next > field.max) next = field.max;
  if (field.step !== undefined && field.step >= 1) {
    next = Math.round(next);
  }
  return next;
}

export function DynamicAppView({
  schema,
  locale,
  services,
  streams,
  values,
  autoFilledFields,
  autoMatchedFields,
  detectedDesignTitle = "",
  busyActionId,
  onChangeField,
  onTriggerAction,
}: DynamicAppViewProps): React.JSX.Element {
  const { formatMessage } = useAppMessages();
  const { topFields, sections } = useMemo(() => {
    const top: GatewayField[] = [];
    const grouped = new Map<string, GatewayField[]>();

    for (const field of schema.fields) {
      if (!evaluateShowWhen(field.showWhen, values)) {
        continue;
      }
      const sectionLabel = resolveLocalizedText(field.section, locale).trim();
      if (!sectionLabel) {
        top.push(field);
      } else {
        const list = grouped.get(sectionLabel) || [];
        list.push(field);
        grouped.set(sectionLabel, list);
      }
    }

    return {
      topFields: top,
      sections: Array.from(grouped.entries()).map(([title, fields]) => ({ title, fields })),
    };
  }, [locale, schema.fields, values]);

  const actionRows = useMemo(() => {
    const visible = schema.actions.filter((action) =>
      evaluateShowWhen(action.showWhen, values),
    );
    const rows: Array<GatewayAction[]> = [];
    let i = 0;
    while (i < visible.length) {
      const current = visible[i];
      if (current.group === "row" && i + 1 < visible.length && visible[i + 1].group === "row") {
        rows.push([current, visible[i + 1]]);
        i += 2;
      } else {
        rows.push([current]);
        i += 1;
      }
    }
    return rows;
  }, [schema.actions, values]);

  const renderField = (field: GatewayField): React.JSX.Element => {
    const label = resolveLocalizedText(field.label, locale);
    const placeholder = resolveLocalizedText(field.placeholder, locale);
    const rawDesc = resolveLocalizedText(field.description, locale);
    const currentValue = values[field.id];
    const isDesignTitleField = field.autoFill === "designTitle";
    const resolvedPlaceholder =
      (isDesignTitleField && detectedDesignTitle) || placeholder || undefined;
    const description =
      rawDesc ||
      (autoFilledFields[field.id]
        ? formatMessage(MESSAGES.titlePrefilled)
        : isDesignTitleField &&
            typeof currentValue === "string" &&
            !currentValue.trim() &&
            detectedDesignTitle
          ? formatMessage(MESSAGES.titleUsesDesignDefault, { title: detectedDesignTitle })
          : autoMatchedFields[field.id]
            ? formatMessage(MESSAGES.autoMatched)
            : undefined);

    if (field.type === "info") {
      return (
        <Alert
          key={field.id}
          tone={field.tone || "info"}
          title={label || undefined}
        >
          {rawDesc || placeholder || ""}
        </Alert>
      );
    }

    if (field.type === "checkbox") {
      return (
        <Checkbox
          key={field.id}
          label={label || field.id}
          checked={Boolean(currentValue)}
          onChange={(_, checked) => onChangeField(field, checked)}
        />
      );
    }

    if (field.type === "switch") {
      return (
        <Switch
          key={field.id}
          label={label || field.id}
          description={rawDesc || undefined}
          value={Boolean(currentValue)}
          onChange={(checked) => onChangeField(field, checked)}
        />
      );
    }

    if (field.type === "textarea") {
      return (
        <FormField
          key={field.id}
          label={label || field.id}
          description={description}
          control={(props) => (
            <MultilineInput
              id={props.id}
              error={props.error}
              autoGrow
              minRows={2}
              maxRows={6}
              value={typeof currentValue === "string" ? currentValue : ""}
              placeholder={resolvedPlaceholder}
              onChange={(val) => onChangeField(field, val)}
            />
          )}
        />
      );
    }

    if (field.type === "number") {
      const numericVal =
        typeof currentValue === "number" && Number.isFinite(currentValue)
          ? currentValue
          : field.min !== undefined
            ? field.min
            : 0;
      return (
        <FormField
          key={field.id}
          label={label || field.id}
          description={description}
          control={(props) => (
            <NumberInput
              id={props.id}
              error={props.error}
              min={field.min}
              max={field.max}
              step={field.step}
              value={numericVal}
              onChange={(val) => {
                if (typeof val === "number" && Number.isFinite(val)) {
                  onChangeField(field, clampNumber(field, val));
                }
              }}
            />
          )}
        />
      );
    }

    if (field.type === "segmented" || field.type === "select") {
      const options = buildFieldOptions(field, services, streams, locale);
      const stringVal = typeof currentValue === "string" ? currentValue : "";

      if (field.type === "segmented" && options.length >= 2 && options.length <= 4) {
        return (
          <FormField
            key={field.id}
            label={label || field.id}
            description={description}
            control={(props) => (
              <SegmentedControl
                id={props.id}
                value={stringVal}
                options={options.map((o) => ({ value: o.value, label: o.label }))}
                onChange={(val) => onChangeField(field, val)}
              />
            )}
          />
        );
      }

      return (
        <FormField
          key={field.id}
          label={label || field.id}
          description={description}
          control={(props) => (
            <Select
              id={props.id}
              error={props.error}
              stretch
              options={options.map((o) => ({ value: o.value, label: o.label }))}
              value={stringVal}
              onChange={(val) => onChangeField(field, val)}
            />
          )}
        />
      );
    }

    return (
      <FormField
        key={field.id}
        label={label || field.id}
        description={description}
        control={(props) => (
          <TextInput
            id={props.id}
            error={props.error}
            value={typeof currentValue === "string" ? currentValue : ""}
            placeholder={resolvedPlaceholder}
            onChange={(val) => onChangeField(field, val)}
          />
        )}
      />
    );
  };

  const renderActionButton = (action: GatewayAction): React.JSX.Element => {
    const isThisBusy = busyActionId === action.id;
    const isMissingRequired = (action.requiresFields || []).some(
      (fieldId) => !isFieldFilled(values[fieldId]),
    );
    const label = isThisBusy
      ? resolveLocalizedText(action.loadingLabel, locale) ||
        resolveLocalizedText(action.label, locale)
      : resolveLocalizedText(action.label, locale);

    if (action.variant === "secondary" && action.size === "small") {
      return (
        <Button
          key={action.id}
          variant="secondary"
          size="small"
          stretch
          loading={isThisBusy}
          disabled={busyActionId !== null || isMissingRequired}
          onClick={() => onTriggerAction(action)}
        >
          {label}
        </Button>
      );
    }

    return (
      <Button
        key={action.id}
        variant={action.variant || "primary"}
        size="medium"
        stretch
        loading={isThisBusy}
        disabled={busyActionId !== null || isMissingRequired}
        onClick={() => onTriggerAction(action)}
      >
        {label}
      </Button>
    );
  };

  return (
    <Rows spacing="1.5u">
      {topFields.map(renderField)}

      {sections.length > 0 && (
        <Accordion>
          {sections.map((section) => (
            <AccordionItem key={section.title} title={section.title}>
              <Rows spacing="1.5u">{section.fields.map(renderField)}</Rows>
            </AccordionItem>
          ))}
        </Accordion>
      )}

      {actionRows.map((row, idx) =>
        row.length === 2 ? (
          <Columns key={`row-${idx}`} spacing="1u">
            <Column width="1/2">{renderActionButton(row[0])}</Column>
            <Column width="1/2">{renderActionButton(row[1])}</Column>
          </Columns>
        ) : (
          renderActionButton(row[0])
        ),
      )}
    </Rows>
  );
}
