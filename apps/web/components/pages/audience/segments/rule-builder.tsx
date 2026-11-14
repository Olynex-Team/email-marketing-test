"use client";

import React from "react";
import { Plus, Trash2, Tag as TagIcon, ListFilter } from "lucide-react";
import { Button } from "@repo/ui/components/button";
import { Input } from "@repo/ui/components/input";
import { Badge } from "@repo/ui/components/badge";
import type {
  SegmentRules,
  FilterOptionsResponse,
  SegmentCondition,
} from "../../../../types/segments";

interface RuleBuilderProps {
  rules: SegmentRules;
  onChange: (rules: SegmentRules) => void;
  filterOptions: FilterOptionsResponse;
  readOnly?: boolean;
}

const FIELD_OPTIONS: Array<{
  label: string;
  value: SegmentCondition["field"];
}> = [
  { label: "Email", value: "email" },
  { label: "First Name", value: "firstName" },
  { label: "Last Name", value: "lastName" },
  { label: "Company", value: "company" },
  { label: "Phone", value: "phone" },
  { label: "Status", value: "status" },
  { label: "List Membership", value: "list" },
  { label: "Tag", value: "tag" },
  { label: "Created Date", value: "createdAt" },
  { label: "Last Engaged Date", value: "lastEngagedAt" },
  { label: "Campaign Activity", value: "campaignActivity" },
  { label: "Custom Field", value: "customField" },
];

const TEXT_OPERATORS: Array<{
  label: string;
  value: SegmentCondition["operator"];
}> = [
  { label: "contains", value: "CONTAINS" },
  { label: "does not contain", value: "NOT_CONTAINS" },
  { label: "equals", value: "EQUALS" },
  { label: "does not equal", value: "NOT_EQUALS" },
  { label: "starts with", value: "STARTS_WITH" },
  { label: "ends with", value: "ENDS_WITH" },
  { label: "is empty", value: "IS_EMPTY" },
  { label: "is not empty", value: "IS_NOT_EMPTY" },
];

const STATUS_OPERATORS: Array<{
  label: string;
  value: SegmentCondition["operator"];
}> = [
  { label: "is", value: "EQUALS" },
  { label: "is not", value: "NOT_EQUALS" },
];

const STATUS_VALUES = [
  { label: "Subscribed", value: "SUBSCRIBED" },
  { label: "Unsubscribed", value: "UNSUBSCRIBED" },
  { label: "Bounced", value: "BOUNCED" },
  { label: "Complained", value: "COMPLAINED" },
  { label: "Pending", value: "PENDING" },
] as const;

const LIST_OPERATORS: Array<{
  label: string;
  value: SegmentCondition["operator"];
}> = [
  { label: "is in list", value: "IN_LIST" },
  { label: "is not in list", value: "NOT_IN_LIST" },
];

const TAG_OPERATORS: Array<{
  label: string;
  value: SegmentCondition["operator"];
}> = [
  { label: "has tag", value: "HAS_TAG" },
  { label: "does not have tag", value: "DOES_NOT_HAVE_TAG" },
];

const DATE_OPERATORS: Array<{
  label: string;
  value: SegmentCondition["operator"];
}> = [
  { label: "within last N days", value: "WITHIN_LAST_DAYS" },
  { label: "before date", value: "BEFORE" },
  { label: "after date", value: "AFTER" },
  { label: "is empty", value: "IS_EMPTY" },
  { label: "is not empty", value: "IS_NOT_EMPTY" },
];

const ACTIVITY_OPERATORS: Array<{
  label: string;
  value: SegmentCondition["operator"];
}> = [
  { label: "opened any email", value: "OPENED_ANY" },
  { label: "clicked any link", value: "CLICKED_ANY" },
  { label: "opened specific campaign", value: "OPENED_CAMPAIGN" },
  { label: "did not open campaign", value: "NOT_OPENED_CAMPAIGN" },
  { label: "clicked specific campaign", value: "CLICKED_CAMPAIGN" },
];

export function RuleBuilder({
  rules,
  onChange,
  filterOptions,
  readOnly = false,
}: RuleBuilderProps) {
  const handleMatchTypeChange = (matchType: "AND" | "OR") => {
    onChange({
      ...rules,
      matchType,
    });
  };

  const handleAddCondition = () => {
    const newCondition: SegmentCondition = {
      field: "email",
      operator: "CONTAINS",
      value: "",
    };
    onChange({
      ...rules,
      conditions: [...rules.conditions, newCondition],
    });
  };

  const handleRemoveCondition = (index: number) => {
    if (rules.conditions.length <= 1) return;
    const newConditions = rules.conditions.filter((_, i) => i !== index);
    onChange({
      ...rules,
      conditions: newConditions,
    });
  };

  const handleConditionChange = (
    index: number,
    updated: Partial<SegmentCondition>,
  ) => {
    const newConditions = [...rules.conditions];
    const current = newConditions[index];
    if (!current) return;

    const nextCondition: SegmentCondition = { ...current, ...updated };

    // If field changed, set smart default operator and default value
    if (updated.field && updated.field !== current.field) {
      if (updated.field === "status") {
        nextCondition.operator = "EQUALS";
        nextCondition.value = "SUBSCRIBED";
      } else if (updated.field === "list") {
        nextCondition.operator = "IN_LIST";
        nextCondition.value = filterOptions.lists[0]?.id || "";
      } else if (updated.field === "tag") {
        nextCondition.operator = "HAS_TAG";
        nextCondition.value = filterOptions.tags[0]?.id || "";
      } else if (
        updated.field === "createdAt" ||
        updated.field === "lastEngagedAt"
      ) {
        nextCondition.operator = "WITHIN_LAST_DAYS";
        nextCondition.value = "30";
      } else if (updated.field === "campaignActivity") {
        nextCondition.operator = "OPENED_ANY";
        nextCondition.value = "";
      } else if (updated.field === "customField") {
        nextCondition.operator = "EQUALS";
        nextCondition.customFieldKey = "";
        nextCondition.value = "";
      } else {
        nextCondition.operator = "CONTAINS";
        nextCondition.value = "";
      }
    }

    newConditions[index] = nextCondition;
    onChange({
      ...rules,
      conditions: newConditions,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Match Type Bar */}
      <div className="flex items-center gap-2 bg-muted/40 p-3 rounded-lg border">
        <span className="text-base font-medium text-foreground">
          Contacts must match:
        </span>
        {readOnly ? (
          <Badge variant="secondary" className="font-semibold">
            {rules.matchType === "AND" ? "ALL rules (AND)" : "ANY rule (OR)"}
          </Badge>
        ) : (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="sm"
              variant={rules.matchType === "AND" ? "default" : "outline"}
              className="h-8 text-sm font-semibold"
              onClick={() => handleMatchTypeChange("AND")}
            >
              ALL rules (AND)
            </Button>
            <Button
              type="button"
              size="sm"
              variant={rules.matchType === "OR" ? "default" : "outline"}
              className="h-8 text-sm font-semibold"
              onClick={() => handleMatchTypeChange("OR")}
            >
              ANY rule (OR)
            </Button>
          </div>
        )}
      </div>

      {/* Conditions List */}
      <div className="flex flex-col gap-3">
        {rules.conditions.map((condition, index) => {
          const isTextField = [
            "email",
            "firstName",
            "lastName",
            "company",
            "phone",
            "customField",
          ].includes(condition.field);
          const isStatusField = condition.field === "status";
          const isListField = condition.field === "list";
          const isTagField = condition.field === "tag";
          const isDateField =
            condition.field === "createdAt" ||
            condition.field === "lastEngagedAt";
          const isActivityField = condition.field === "campaignActivity";
          const isCustomField = condition.field === "customField";
          const isNoValueOperator =
            condition.operator === "IS_EMPTY" ||
            condition.operator === "IS_NOT_EMPTY" ||
            condition.operator === "OPENED_ANY" ||
            condition.operator === "CLICKED_ANY";

          return (
            <div
              key={index}
              className="flex flex-col sm:flex-row items-start sm:items-center gap-2 p-3 bg-card border rounded-lg shadow-xs"
            >
              {/* Field Selector */}
              <div className="w-full sm:w-44 shrink-0">
                {readOnly ? (
                  <div className="font-medium text-sm px-2.5 py-1.5 bg-muted rounded border">
                    {FIELD_OPTIONS.find((f) => f.value === condition.field)
                      ?.label || condition.field}
                  </div>
                ) : (
                  <select
                    value={condition.field}
                    onChange={(e) =>
                      handleConditionChange(index, {
                        field: e.target.value as SegmentCondition["field"],
                      })
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {FIELD_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Operator Selector */}
              <div className="w-full sm:w-44 shrink-0">
                {readOnly ? (
                  <div className="text-sm px-2.5 py-1.5 text-muted-foreground bg-muted/60 rounded border">
                    {condition.operator.toLowerCase().replace(/_/g, " ")}
                  </div>
                ) : (
                  <select
                    value={condition.operator}
                    onChange={(e) =>
                      handleConditionChange(index, {
                        operator: e.target
                          .value as SegmentCondition["operator"],
                      })
                    }
                    className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {isTextField &&
                      TEXT_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}

                    {isStatusField &&
                      STATUS_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}

                    {isListField &&
                      LIST_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}

                    {isTagField &&
                      TAG_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}

                    {isDateField &&
                      DATE_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}

                    {isActivityField &&
                      ACTIVITY_OPERATORS.map((op) => (
                        <option key={op.value} value={op.value}>
                          {op.label}
                        </option>
                      ))}
                  </select>
                )}
              </div>

              {/* Value Field */}
              <div className="flex-1 w-full">
                {isNoValueOperator ? (
                  <div className="text-sm text-muted-foreground italic px-2.5 py-1.5 bg-muted/30 rounded border border-dashed">
                    No value required
                  </div>
                ) : isStatusField ? (
                  readOnly ? (
                    <Badge variant="outline" className="text-sm">
                      {condition.value}
                    </Badge>
                  ) : (
                    <select
                      value={condition.value || "SUBSCRIBED"}
                      onChange={(e) =>
                        handleConditionChange(index, {
                          value: e.target.value,
                        })
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {STATUS_VALUES.map((st) => (
                        <option key={st.value} value={st.value}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                  )
                ) : isListField ? (
                  readOnly ? (
                    <div className="flex items-center gap-1.5 text-sm font-medium bg-muted/50 px-2.5 py-1 rounded border">
                      <ListFilter className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>
                        {filterOptions.lists.find(
                          (l) => l.id === condition.value,
                        )?.name ||
                          condition.value ||
                          "Unknown List"}
                      </span>
                    </div>
                  ) : (
                    <select
                      value={condition.value || ""}
                      onChange={(e) =>
                        handleConditionChange(index, {
                          value: e.target.value,
                        })
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {filterOptions.lists.length === 0 ? (
                        <option value="" disabled>
                          No lists available
                        </option>
                      ) : (
                        filterOptions.lists.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))
                      )}
                    </select>
                  )
                ) : isTagField ? (
                  readOnly ? (
                    <div className="flex items-center gap-1.5 text-sm font-medium bg-muted/50 px-2.5 py-1 rounded border">
                      <TagIcon className="h-3.5 w-3.5 text-muted-foreground" />
                      {(() => {
                        const t = filterOptions.tags.find(
                          (tag) => tag.id === condition.value,
                        );
                        return (
                          <span className="flex items-center gap-1.5">
                            {t?.color && (
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: t.color }}
                              />
                            )}
                            <span>
                              {t?.name || condition.value || "Unknown Tag"}
                            </span>
                          </span>
                        );
                      })()}
                    </div>
                  ) : (
                    <select
                      value={condition.value || ""}
                      onChange={(e) =>
                        handleConditionChange(index, {
                          value: e.target.value,
                        })
                      }
                      className="flex h-9 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    >
                      {filterOptions.tags.length === 0 ? (
                        <option value="" disabled>
                          No tags available
                        </option>
                      ) : (
                        filterOptions.tags.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.name}
                          </option>
                        ))
                      )}
                    </select>
                  )
                ) : readOnly ? (
                  <div className="text-sm font-medium px-2.5 py-1.5 bg-muted/40 rounded border truncate">
                    {isCustomField && condition.customFieldKey
                      ? `${condition.customFieldKey}: "${condition.value || ""}"`
                      : `"${condition.value}"`}
                  </div>
                ) : isCustomField ? (
                  <div className="flex gap-2">
                    <Input
                      className="h-9 text-sm font-mono w-36 shrink-0"
                      placeholder="Field key..."
                      value={condition.customFieldKey || ""}
                      onChange={(e) =>
                        handleConditionChange(index, {
                          customFieldKey: e.target.value,
                        })
                      }
                    />
                    <Input
                      className="h-9 text-sm flex-1"
                      placeholder="Value..."
                      value={condition.value || ""}
                      onChange={(e) =>
                        handleConditionChange(index, { value: e.target.value })
                      }
                    />
                  </div>
                ) : isDateField && condition.operator !== "WITHIN_LAST_DAYS" ? (
                  <Input
                    type="date"
                    className="h-9 text-sm"
                    value={condition.value || ""}
                    onChange={(e) =>
                      handleConditionChange(index, { value: e.target.value })
                    }
                  />
                ) : (
                  <Input
                    type={
                      isDateField && condition.operator === "WITHIN_LAST_DAYS"
                        ? "number"
                        : "text"
                    }
                    min={isDateField ? 1 : undefined}
                    className="h-9 text-sm"
                    placeholder={
                      isActivityField
                        ? "Campaign ID..."
                        : isDateField
                          ? "Days (e.g. 30)"
                          : "Enter value..."
                    }
                    value={condition.value || ""}
                    onChange={(e) =>
                      handleConditionChange(index, { value: e.target.value })
                    }
                  />
                )}
              </div>

              {/* Remove Button */}
              {!readOnly && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 text-muted-foreground hover:text-destructive shrink-0"
                  disabled={rules.conditions.length <= 1}
                  onClick={() => handleRemoveCondition(index)}
                  title="Remove rule"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          );
        })}
      </div>

      {/* Add Condition Button */}
      {!readOnly && (
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-sm gap-1.5"
            onClick={handleAddCondition}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Condition
          </Button>
        </div>
      )}
    </div>
  );
}
