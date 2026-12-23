import { z } from "zod";
import type { BuilderDocument, BuilderField, WorkspaceDocumentV3, FieldConditionGroup } from "./index";
import { BUILDER_FIELD_TYPES } from "./field-types";

export const BuilderFieldSchema = z.looseObject({
  id: z.string().trim().min(1),
  label: z.string(),
  type: z.enum(BUILDER_FIELD_TYPES),
  behavior: z.lazy(() => z.object({
    validations: z.array(z.object({ id: z.string(), message: z.string(), validWhen: FieldConditionGroupSchema, translations: z.record(z.string(), z.string()).optional() })).optional(),
    optionRules: z.array(z.object({ value: z.string(), showWhen: FieldConditionGroupSchema.optional(), disableWhen: FieldConditionGroupSchema.optional() })).optional(),
  })).optional(),
});

export const BuilderFieldsSchema = z.array(BuilderFieldSchema);

/** Incomplete mappings stay editable; the OSCAR transport planner reports them. */
export const OscarExportSettingsSchema = z.object({
  version: z.literal(1).default(1),
  profileId: z.enum(["portable", "juno", "carlos"]).default("portable"),
  measurementMappings: z.array(z.object({
    fieldId: z.string(),
    measurementType: z.string(),
    measuringInstruction: z.string(),
    commentsFieldId: z.string().optional(),
  })).default([]),
});

const EpicCodingSchema = z.object({ system: z.string(), code: z.string(), display: z.string().optional() });
const EpicUnitSchema = z.object({ code: z.string(), display: z.string().optional() });
const EpicAnswerMappingSchema = z.object({ value: z.string(), code: z.string(), system: z.string().optional(), display: z.string().optional() });
/** Local configuration only. Incomplete rows stay editable and are rejected by export review. */
export const EpicExportSettingsSchema = z.object({
  version: z.literal(1).default(1),
  site: z.object({
    issuer: z.string(), clientId: z.string(), redirectUri: z.string(),
    authorizationOrigins: z.array(z.string()).default([]),
    scopeVersion: z.enum(['v1', 'v2']).default('v1'),
    launchMode: z.enum(['ehr', 'standalone', 'both']).default('both'),
    allowLoopbackHttp: z.boolean().optional(), observationNoteLimit: z.union([z.literal(60), z.literal(254)]).optional(),
  }),
  readMappings: z.array(z.object({
    fieldId: z.string(), source: z.enum(['patient', 'encounter', 'observation']), path: z.string(),
    coding: EpicCodingSchema.optional(), identifierSystem: z.string().optional(),
    unit: EpicUnitSchema.optional(), answers: z.array(EpicAnswerMappingSchema).optional(),
  })).default([]),
  observationMappings: z.array(z.object({
    fieldId: z.string(), coding: EpicCodingSchema, valueType: z.enum(['quantity', 'string', 'coding', 'time', 'blood-pressure']), diastolicFieldId: z.string().optional(),
    unit: EpicUnitSchema.optional(), answers: z.array(EpicAnswerMappingSchema).optional(), commentsFieldId: z.string().optional(),
    template: z.object({ system: z.string(), value: z.string() }).optional(),
  })).default([]),
  note: z.object({ enabled: z.boolean(), type: EpicCodingSchema, docStatus: z.enum(['preliminary', 'final']), fieldIds: z.array(z.string()) }),
  questionnaire: z.object({
    enabled: z.boolean(), canonical: z.string(), status: z.enum(['in-progress', 'completed']),
    questions: z.array(z.object({
      fieldId: z.string(), linkId: z.string(), answerType: z.enum(['string', 'decimal', 'boolean', 'date', 'time', 'quantity']),
      unit: EpicUnitSchema.optional(), answers: z.array(EpicAnswerMappingSchema).optional(),
    })),
  }),
});

export const BuilderDocumentSchema = z.looseObject({
  name: z.string(),
  fields: BuilderFieldsSchema,
  design: z.record(z.string(), z.unknown()),
  identityType: z.enum(["ACTIVITY", "ATTACHMENT", "CALCULATOR", "FLOWSHEET", "TESTFORM", "WEBCLIENT", "TEST"]),
  identityCode: z.string(),
  oscarExport: OscarExportSettingsSchema.nullable().optional(),
  epicExport: EpicExportSettingsSchema.nullable().optional(),
  identityMetadata: z.object({
    title: z.string().optional(),
    author: z.string().optional(),
    owner: z.string().optional(),
    publisher: z.string().optional(),
    validationMessage: z.string().optional(),
  description: z.string().optional(),
    globalIdentifier: z.string().optional(),
    version: z.object({ major: z.number().int().nonnegative(), minor: z.number().int().nonnegative(), patch: z.number().int().nonnegative() }).optional(),
    requiredFormViewerVersion: z.object({ major: z.number().int().nonnegative(), minor: z.number().int().nonnegative(), patch: z.number().int().nonnegative() }).optional(),
    requiredMoisVersion: z.object({ major: z.number().int().nonnegative(), minor: z.number().int().nonnegative(), patch: z.number().int().nonnegative() }).optional(),
    isEncounterRequired: z.boolean().optional(),
  }).optional(),
  lifecycle: z.object({
    status: z.enum(["draft", "published", "retired"]),
    approvalDate: z.string().optional(),
    lastReviewDate: z.string().optional(),
    effectiveStart: z.string().optional(),
    effectiveEnd: z.string().optional(),
    changeLog: z.array(z.object({
      at: z.string(),
      status: z.enum(["draft", "published", "retired"]),
      version: z.string().optional(),
      by: z.string().optional(),
      note: z.string().optional(),
    })).optional(),
  }).optional(),
  drafts: z.array(z.unknown()),
  branchingRules: z.record(z.string(), z.unknown()),
  paginationEnabled: z.boolean(),
  pageCount: z.number().int().positive(),
  pageAssignments: z.record(z.string(), z.number().int().nullable()),
  // Lenient on purpose: a document must stay loadable while an author is
  // mid-way through defining a condition or a page flow (empty groups etc.).
  conditions: z.array(z.looseObject({
    id: z.string().min(1),
    name: z.string(),
    description: z.string().optional(),
    group: z.looseObject({
      match: z.enum(["all", "any"]),
      conditions: z.array(z.unknown()),
      conditionRef: z.string().optional(),
    }),
  })).optional(),
  pageFlow: z.looseObject({
    enabled: z.boolean(),
    pages: z.array(z.union([z.looseObject({}), z.null()])).optional(),
  }).nullable().optional(),
});

const FieldLinkConditionSchema = z.looseObject({
  valueFieldId: z.string().optional(),
  compareFieldId: z.string().optional(),
  type: z.enum([
    "boolean-yes",
    "boolean-no",
    "choice-selected",
    "choice-not-selected",
    "number-gt",
    "number-gte",
    "number-lt",
    "number-lte",
    "number-equals",
    "equals",
    "not-equals",
    "filled",
    "empty",
  ]),
  optionValues: z.array(z.string()).optional(),
  value: z.union([z.string(), z.number(), z.boolean(), z.null()]).optional(),
});

function conditionGroupSchema(depth: number): z.ZodType<FieldConditionGroup> {
  const leaf = z.object({ controllerFieldId: z.string().min(1), condition: FieldLinkConditionSchema });
  return z.object({
    match: z.enum(["all", "any"]),
    conditions: z.array(depth < 8 ? z.union([z.lazy(() => conditionGroupSchema(depth + 1)), leaf]) : leaf).min(1).max(100),
    conditionRef: z.string().optional(),
  });
}
export const FieldConditionGroupSchema = conditionGroupSchema(0);

export const FieldLinkRuleSchema = z.looseObject({
  cernerInactivePageBehavior: z.enum(["disable", "hide"]).optional(),
  conditionGroup: FieldConditionGroupSchema.optional(),
  copyPolicy: z.enum(["when-empty", "until-edited", "always"]).optional(),
  id: z.string(),
  controllerFieldId: z.string(),
  condition: FieldLinkConditionSchema,
  additionalConditions: z.array(z.looseObject({
    controllerFieldId: z.string(),
    condition: FieldLinkConditionSchema,
  })).optional(),
  conditionMatch: z.enum(["all", "any"]).optional(),
  targetFieldIds: z.array(z.string()),
  action: z.enum([
    "show",
    "hide",
    "copy-value",
    "set-required",
    "clear-required",
    "set-readonly",
    "clear-readonly",
    "invalid",
  ]),
  protectionMode: z.enum(["readOnly", "disabled", "both"]).optional(),
  copyFromFieldId: z.string().optional(),
  validationMessage: z.string().optional(),
  description: z.string().optional(),
});

export const WorkspaceDocumentV3Schema = z.object({
  version: z.literal(3),
  document: BuilderDocumentSchema,
  fieldLinkRules: z.array(FieldLinkRuleSchema),
  preview: z.unknown().optional(),
  extensions: z.record(z.string(), z.unknown()).optional(),
});

function formatIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((issue) => `${issue.path.join(".") || "value"}: ${issue.message}`)
    .join("; ");
}

export function parseBuilderFields(value: unknown): BuilderField[] {
  const parsed = BuilderFieldsSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`Invalid builder fields: ${formatIssues(parsed.error)}`);
  }
  return parsed.data as BuilderField[];
}

export function parseBuilderDocument<TLayoutDraft = unknown>(
  value: unknown,
): BuilderDocument<TLayoutDraft> {
  const parsed = BuilderDocumentSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`Invalid builder document: ${formatIssues(parsed.error)}`);
  }
  return parsed.data as unknown as BuilderDocument<TLayoutDraft>;
}

export function parseWorkspaceDocumentV3<
  TLayoutDraft = unknown,
  TPreviewSettings = unknown,
>(value: unknown): WorkspaceDocumentV3<TLayoutDraft, TPreviewSettings> {
  const parsed = WorkspaceDocumentV3Schema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`Invalid workspace document: ${formatIssues(parsed.error)}`);
  }
  return parsed.data as unknown as WorkspaceDocumentV3<TLayoutDraft, TPreviewSettings>;
}
