"use client";

import React, { useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Plus,
  ImageIcon,
  Star,
} from "lucide-react";
import type { BuilderSection, BuilderSettings, SectionType } from "@repo/validation";
import { sanitizeHtml } from "@repo/validation";
import { InlineEditableText } from "./InlineEditableText";
import { EMAIL_SECTION_CATALOG, getSectionLabel } from "./constants";

interface CanvasBlockRendererProps {
  section: BuilderSection;
  settings: BuilderSettings;
  index: number;
  totalCount: number;
  isSelected: boolean;
  focusedField: string | null;
  disabled: boolean;
  onSelect: (field?: string | null) => void;
  onUpdate: (updated: BuilderSection) => void;
  onDelete: () => void;
  onDuplicate: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onInsertAfter: (type: SectionType) => void;
}

export function CanvasBlockRenderer({
  section,
  settings,
  index,
  totalCount,
  isSelected,
  focusedField,
  disabled,
  onSelect,
  onUpdate,
  onDelete,
  onDuplicate,
  onMoveUp,
  onMoveDown,
  onInsertAfter,
}: CanvasBlockRendererProps) {
  const [quickInsertOpen, setQuickInsertOpen] = useState(false);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: section.id,
    disabled,
  });

  const sortableStyle: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.35 : 1,
  };

  const label = getSectionLabel(section.type);
  const surfaceBg = settings.contentBackgroundColor || "#ffffff";

  return (
    <div
      id={`canvas-section-${section.id}`}
      ref={setNodeRef}
      style={sortableStyle}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(null);
      }}
      className={`group/block relative transition-all duration-100 ${
        isSelected
          ? "z-20 outline outline-2 outline-blue-600 -outline-offset-1"
          : "hover:z-10 hover:outline hover:outline-1 hover:outline-blue-500/70 -outline-offset-1"
      }`}
    >
      {/* Figma Corner Handles on Selected Block */}
      {isSelected && (
        <>
          <span className="pointer-events-none absolute -top-1 -left-1 h-2 w-2 bg-white border-[1.5px] border-blue-600 rounded-[1px] z-30" />
          <span className="pointer-events-none absolute -top-1 -right-1 h-2 w-2 bg-white border-[1.5px] border-blue-600 rounded-[1px] z-30" />
          <span className="pointer-events-none absolute -bottom-1 -left-1 h-2 w-2 bg-white border-[1.5px] border-blue-600 rounded-[1px] z-30" />
          <span className="pointer-events-none absolute -bottom-1 -right-1 h-2 w-2 bg-white border-[1.5px] border-blue-600 rounded-[1px] z-30" />
        </>
      )}

      {/* Floating Top-Left Element Pill Badge */}
      <div
        className={`pointer-events-none absolute left-2 -top-3 z-30 flex items-center gap-1 rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold tracking-tight text-white shadow-sm transition-opacity ${
          isSelected ? "opacity-100" : "opacity-0 group-hover/block:opacity-100"
        }`}
      >
        <span>{label}</span>
        {isSelected && focusedField && (
          <span className="opacity-80 font-normal">• {focusedField}</span>
        )}
      </div>

      {/* Floating Top-Right Quick Action Bar */}
      {!disabled && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute right-2 -top-3.5 z-30 flex items-center gap-0.5 rounded-md border border-blue-600/20 bg-slate-900/95 px-1 py-0.5 text-white shadow-md backdrop-blur-xs transition-opacity ${
            isSelected
              ? "opacity-100"
              : "opacity-0 group-hover/block:opacity-100"
          }`}
        >
          <button
            type="button"
            {...attributes}
            {...listeners}
            className="p-1 rounded hover:bg-white/15 cursor-grab active:cursor-grabbing"
            title="Drag to reorder"
          >
            <GripVertical className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            className="p-1 rounded hover:bg-white/15 disabled:opacity-35"
            title="Move up"
          >
            <ArrowUp className="h-3 w-3" />
          </button>
          <button
            type="button"
            disabled={index === totalCount - 1}
            onClick={onMoveDown}
            className="p-1 rounded hover:bg-white/15 disabled:opacity-35"
            title="Move down"
          >
            <ArrowDown className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onDuplicate}
            className="p-1 rounded hover:bg-white/15"
            title="Duplicate (Ctrl+D)"
          >
            <Copy className="h-3 w-3" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1 rounded hover:bg-red-500/80 text-red-300 hover:text-white"
            title="Delete (Del)"
          >
            <Trash2 className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Email Section Surface */}
      <SectionCanvasBody
        section={section}
        surfaceBg={surfaceBg}
        isSelected={isSelected}
        focusedField={focusedField}
        disabled={disabled}
        onSelect={onSelect}
        onUpdate={onUpdate}
      />

      {/* Quick-Add Block Trigger Between Sections */}
      {!disabled && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`relative z-30 flex items-center justify-center transition-opacity ${
            quickInsertOpen
              ? "opacity-100"
              : "opacity-0 group-hover/block:opacity-100"
          }`}
        >
          <div className="pointer-events-none absolute inset-x-0 -bottom-px h-[2px] bg-blue-500/60" />
          <button
            type="button"
            onClick={() => setQuickInsertOpen((o) => !o)}
            className="absolute -bottom-3 flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm hover:bg-blue-700 transition-transform hover:scale-105"
            title="Insert block below"
          >
            <Plus className="h-2.5 w-2.5" />
            <span>Insert</span>
          </button>

          {quickInsertOpen && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-50 w-72 rounded-xl border bg-popover p-2 text-popover-foreground shadow-xl">
              <div className="flex items-center justify-between px-2 pb-1.5 mb-1.5 border-b">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Insert Below
                </span>
                <button
                  type="button"
                  onClick={() => setQuickInsertOpen(false)}
                  className="text-[11px] text-muted-foreground hover:text-foreground"
                >
                  Close
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-56 overflow-y-auto">
                {EMAIL_SECTION_CATALOG.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => {
                        onInsertAfter(item.type);
                        setQuickInsertOpen(false);
                      }}
                      className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-muted transition-colors"
                    >
                      <Icon className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="truncate font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Section Visual Body with Direct Inline Click-to-Edit Sub-Targets
// ---------------------------------------------------------------------------

function SectionCanvasBody({
  section,
  surfaceBg,
  isSelected,
  focusedField,
  disabled,
  onSelect,
  onUpdate,
}: {
  section: BuilderSection;
  surfaceBg: string;
  isSelected: boolean;
  focusedField: string | null;
  disabled: boolean;
  onSelect: (field?: string | null) => void;
  onUpdate: (updated: BuilderSection) => void;
}) {
  switch (section.type) {
    case "header":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            color: section.textColor,
            borderBottom: section.showBorderBottom ? "1px solid #e2e8f0" : "none",
          }}
          className="px-7 py-4 flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {section.logoUrl ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect("logoUrl");
                }}
                className="shrink-0 rounded hover:ring-2 hover:ring-blue-500/60"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={section.logoUrl}
                  alt={section.logoAlt || section.brandName}
                  className="h-7 w-auto object-contain"
                />
              </button>
            ) : (
              <InlineEditableText
                as="span"
                value={section.brandName}
                onChange={(val) => onUpdate({ ...section, brandName: val })}
                onFocusField={() => onSelect("brandName")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "brandName"}
                disabled={disabled}
                placeholder="Brand Name"
                className="text-[17px] font-extrabold tracking-tight"
              />
            )}

            {(section.tagline || isSelected) && (
              <InlineEditableText
                as="span"
                value={section.tagline || ""}
                onChange={(val) => onUpdate({ ...section, tagline: val || null })}
                onFocusField={() => onSelect("tagline")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "tagline"}
                disabled={disabled}
                placeholder="+ Tagline"
                className="inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
                style={{
                  color: section.accentColor,
                  backgroundColor: `${section.accentColor}1A`,
                }}
              />
            )}
          </div>

          <div
            onClick={(e) => {
              e.stopPropagation();
              onSelect("links");
            }}
            className={`flex items-center gap-4 text-xs font-medium shrink-0 rounded px-1.5 py-0.5 ${
              isSelected && focusedField === "links"
                ? "outline outline-1 outline-blue-500 bg-blue-500/5"
                : "hover:outline hover:outline-1 hover:outline-dashed hover:outline-blue-400/70"
            }`}
          >
            {(section.links || []).map((link, idx) => (
              <span key={idx} className="opacity-80">
                {link.label || "Link"}
              </span>
            ))}
          </div>
        </div>
      );

    case "hero": {
      const heroBgStyle: React.CSSProperties = {
        backgroundColor: section.backgroundColor,
        backgroundImage: section.gradientEndColor
          ? `linear-gradient(135deg, ${section.backgroundColor} 0%, ${section.gradientEndColor} 100%)`
          : undefined,
        color: section.textColor,
        paddingTop: `${section.paddingY ?? 44}px`,
        paddingBottom: `${section.paddingY ?? 44}px`,
        textAlign: section.alignment,
      };
      return (
        <div style={heroBgStyle} className="px-8">
          {(section.eyebrow || isSelected) && (
            <div className="mb-3">
              <InlineEditableText
                as="span"
                value={section.eyebrow || ""}
                onChange={(val) =>
                  onUpdate({ ...section, eyebrow: val || null })
                }
                onFocusField={() => onSelect("eyebrow")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "eyebrow"}
                disabled={disabled}
                placeholder="+ Add eyebrow badge"
                className="inline-block rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider border border-white/25 bg-white/15"
                style={{ color: section.textColor }}
              />
            </div>
          )}

          <InlineEditableText
            as="h1"
            value={section.title}
            onChange={(val) => onUpdate({ ...section, title: val })}
            onFocusField={() => onSelect("title")}
            isParentSelected={isSelected}
            isFocused={isSelected && focusedField === "title"}
            disabled={disabled}
            placeholder="Hero Headline"
            className="text-[28px] font-extrabold leading-[1.2] tracking-tight mb-3"
            style={{ color: section.textColor, textAlign: section.alignment }}
          />

          <InlineEditableText
            as="p"
            multiline
            value={section.description}
            onChange={(val) => onUpdate({ ...section, description: val })}
            onFocusField={() => onSelect("description")}
            isParentSelected={isSelected}
            isFocused={isSelected && focusedField === "description"}
            disabled={disabled}
            placeholder="Supporting subheading copy..."
            className={`text-[15px] leading-relaxed opacity-92 mb-6 max-w-[500px] ${
              section.alignment === "center"
                ? "mx-auto"
                : section.alignment === "right"
                  ? "ml-auto"
                  : ""
            }`}
            style={{ color: section.textColor, textAlign: section.alignment }}
          />

          {(section.buttonText || isSelected) && (
            <div style={{ textAlign: section.alignment }}>
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect("button");
                }}
                style={{
                  backgroundColor: section.buttonBgColor,
                  color: section.buttonTextColor,
                  borderRadius: `${section.buttonBorderRadius ?? 8}px`,
                }}
                className={`inline-block px-6 py-3 text-sm font-bold shadow-xs ${
                  isSelected && focusedField === "button"
                    ? "ring-2 ring-white ring-offset-2 ring-offset-blue-600"
                    : ""
                }`}
              >
                <InlineEditableText
                  as="span"
                  value={section.buttonText}
                  onChange={(val) => onUpdate({ ...section, buttonText: val })}
                  onFocusField={() => onSelect("button")}
                  isParentSelected={isSelected}
                  isFocused={isSelected && focusedField === "button"}
                  disabled={disabled}
                  placeholder="Button Label"
                />
              </span>
            </div>
          )}

          {section.imageUrl && (
            <div
              onClick={(e) => {
                e.stopPropagation();
                onSelect("imageUrl");
              }}
              className={`mt-6 rounded-lg overflow-hidden ${
                isSelected && focusedField === "imageUrl"
                  ? "ring-2 ring-white"
                  : ""
              }`}
              style={{ textAlign: section.alignment }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={section.imageUrl}
                alt={section.imageAlt || section.title}
                className="inline-block w-full max-w-[520px] rounded-lg shadow-lg"
              />
            </div>
          )}
        </div>
      );
    }

    case "heading": {
      const sizeClass =
        section.level === "h1"
          ? "text-[26px]"
          : section.level === "h3"
            ? "text-[18px]"
            : "text-[22px]";
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            paddingTop: `${section.paddingY ?? 14}px`,
            paddingBottom: "8px",
            textAlign: section.alignment,
          }}
          className="px-7"
        >
          <InlineEditableText
            as={section.level}
            value={section.text}
            onChange={(val) => onUpdate({ ...section, text: val })}
            onFocusField={() => onSelect("text")}
            isParentSelected={isSelected}
            isFocused={isSelected && focusedField === "text"}
            disabled={disabled}
            placeholder="Heading text"
            className={`font-bold leading-tight tracking-tight ${sizeClass}`}
            style={{ color: section.textColor, textAlign: section.alignment }}
          />
        </div>
      );
    }

    case "paragraph":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            paddingTop: `${section.paddingY ?? 10}px`,
            paddingBottom: `${section.paddingY ?? 10}px`,
            textAlign: section.alignment,
          }}
          className="px-7"
        >
          <InlineEditableText
            as="p"
            multiline
            value={section.text}
            onChange={(val) => onUpdate({ ...section, text: val })}
            onFocusField={() => onSelect("text")}
            isParentSelected={isSelected}
            isFocused={isSelected && focusedField === "text"}
            disabled={disabled}
            placeholder="Write paragraph copy..."
            style={{
              color: section.textColor,
              fontSize: `${section.fontSize ?? 15}px`,
              lineHeight: section.lineHeight ?? 1.65,
              textAlign: section.alignment,
            }}
          />
        </div>
      );

    case "button":
      return (
        <div
          style={{
            backgroundColor: section.containerBgColor || surfaceBg,
            paddingTop: `${section.paddingY ?? 16}px`,
            paddingBottom: `${section.paddingY ?? 16}px`,
            textAlign: section.alignment,
          }}
          className="px-7"
        >
          <span
            onClick={(e) => {
              e.stopPropagation();
              onSelect("button");
            }}
            style={{
              backgroundColor: section.backgroundColor,
              color: section.textColor,
              borderRadius: `${section.borderRadius ?? 8}px`,
              display: section.fullWidth ? "block" : "inline-block",
              textAlign: "center",
            }}
            className="px-7 py-3 text-sm font-bold shadow-xs"
          >
            <InlineEditableText
              as="span"
              value={section.text}
              onChange={(val) => onUpdate({ ...section, text: val })}
              onFocusField={() => onSelect("button")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "button"}
              disabled={disabled}
              placeholder="CTA Button"
            />
          </span>
        </div>
      );

    case "image":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            textAlign: section.alignment,
          }}
          className="px-7 py-3"
        >
          <div
            onClick={(e) => {
              e.stopPropagation();
              onSelect("url");
            }}
            className="inline-block max-w-full cursor-pointer"
          >
            {section.url ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={section.url}
                alt={section.alt || ""}
                className="inline-block max-w-full object-cover"
                style={{
                  width: `${section.width}px`,
                  borderRadius: `${section.borderRadius ?? 10}px`,
                }}
              />
            ) : (
              <div className="h-36 w-80 bg-muted flex flex-col items-center justify-center gap-1.5 text-sm text-muted-foreground rounded-lg border border-dashed">
                <ImageIcon className="h-6 w-6 opacity-50" />
                <span>Click to configure Image URL</span>
              </div>
            )}
          </div>
          {(section.caption || isSelected) && (
            <div className="mt-2">
              <InlineEditableText
                as="p"
                value={section.caption || ""}
                onChange={(val) =>
                  onUpdate({ ...section, caption: val || null })
                }
                onFocusField={() => onSelect("caption")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "caption"}
                disabled={disabled}
                placeholder="+ Add optional caption"
                className="text-xs text-slate-500"
                style={{ textAlign: section.alignment }}
              />
            </div>
          )}
        </div>
      );

    case "columns": {
      const mediaFirst = section.mediaPosition !== "right";
      const mediaEl = (
        <div
          onClick={(e) => {
            e.stopPropagation();
            onSelect("imageUrl");
          }}
          className="sm:w-[46%] shrink-0 cursor-pointer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={section.imageUrl}
            alt={section.imageAlt}
            className="w-full h-44 sm:h-48 object-cover rounded-lg"
          />
        </div>
      );
      const copyEl = (
        <div className="flex-1 text-left space-y-2">
          {(section.eyebrow || isSelected) && (
            <InlineEditableText
              as="div"
              value={section.eyebrow || ""}
              onChange={(val) =>
                onUpdate({ ...section, eyebrow: val || null })
              }
              onFocusField={() => onSelect("eyebrow")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "eyebrow"}
              disabled={disabled}
              placeholder="+ EYEBROW"
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: section.buttonBgColor }}
            />
          )}
          <InlineEditableText
            as="h3"
            value={section.title}
            onChange={(val) => onUpdate({ ...section, title: val })}
            onFocusField={() => onSelect("title")}
            isParentSelected={isSelected}
            isFocused={isSelected && focusedField === "title"}
            disabled={disabled}
            placeholder="Column Headline"
            className="text-lg font-bold leading-snug"
            style={{ color: section.textColor }}
          />
          <InlineEditableText
            as="p"
            multiline
            value={section.description}
            onChange={(val) => onUpdate({ ...section, description: val })}
            onFocusField={() => onSelect("description")}
            isParentSelected={isSelected}
            isFocused={isSelected && focusedField === "description"}
            disabled={disabled}
            placeholder="Supporting description..."
            className="text-sm leading-relaxed opacity-85"
            style={{ color: section.textColor }}
          />
          {(section.buttonText || isSelected) && (
            <div className="pt-1">
              <span
                style={{
                  backgroundColor: section.buttonBgColor,
                  color: section.buttonTextColor,
                }}
                className="inline-block rounded-md px-4 py-2 text-xs font-semibold"
              >
                <InlineEditableText
                  as="span"
                  value={section.buttonText || ""}
                  onChange={(val) =>
                    onUpdate({ ...section, buttonText: val || null })
                  }
                  onFocusField={() => onSelect("button")}
                  isParentSelected={isSelected}
                  isFocused={isSelected && focusedField === "button"}
                  disabled={disabled}
                  placeholder="+ Button"
                />
              </span>
            </div>
          )}
        </div>
      );

      return (
        <div
          style={{ backgroundColor: section.backgroundColor || surfaceBg }}
          className="px-6 py-5"
        >
          <div className="flex flex-col sm:flex-row items-center gap-5">
            {mediaFirst ? (
              <>
                {mediaEl}
                {copyEl}
              </>
            ) : (
              <>
                {copyEl}
                {mediaEl}
              </>
            )}
          </div>
        </div>
      );
    }

    case "coupon":
      return (
        <div style={{ backgroundColor: surfaceBg }} className="px-7 py-5">
          <div
            style={{
              backgroundColor: section.backgroundColor,
              borderColor: section.borderColor,
              color: section.textColor,
            }}
            className="rounded-xl border-2 border-dashed p-6 text-center space-y-3"
          >
            <InlineEditableText
              as="div"
              value={section.eyebrow}
              onChange={(val) => onUpdate({ ...section, eyebrow: val })}
              onFocusField={() => onSelect("eyebrow")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "eyebrow"}
              disabled={disabled}
              placeholder="PROMO EYEBROW"
              className="text-[11px] font-bold uppercase tracking-widest"
              style={{ color: section.accentColor, textAlign: "center" }}
            />
            <InlineEditableText
              as="h2"
              value={section.headline}
              onChange={(val) => onUpdate({ ...section, headline: val })}
              onFocusField={() => onSelect("headline")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "headline"}
              disabled={disabled}
              placeholder="Offer Headline"
              className="text-[21px] font-extrabold"
              style={{ color: section.textColor, textAlign: "center" }}
            />
            <InlineEditableText
              as="p"
              multiline
              value={section.description}
              onChange={(val) => onUpdate({ ...section, description: val })}
              onFocusField={() => onSelect("description")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "description"}
              disabled={disabled}
              placeholder="Explain offer terms..."
              className="text-sm opacity-85 max-w-md mx-auto"
              style={{ color: section.textColor, textAlign: "center" }}
            />
            <div>
              <div
                style={{
                  color: section.accentColor,
                  borderColor: `${section.borderColor}55`,
                }}
                className="inline-block rounded-lg border bg-white px-6 py-2.5 font-mono text-xl font-extrabold tracking-widest shadow-xs"
              >
                <InlineEditableText
                  as="span"
                  value={section.code}
                  onChange={(val) => onUpdate({ ...section, code: val })}
                  onFocusField={() => onSelect("code")}
                  isParentSelected={isSelected}
                  isFocused={isSelected && focusedField === "code"}
                  disabled={disabled}
                  placeholder="PROMO10"
                />
              </div>
            </div>
            {(section.expiresText || isSelected) && (
              <InlineEditableText
                as="p"
                value={section.expiresText || ""}
                onChange={(val) =>
                  onUpdate({ ...section, expiresText: val || null })
                }
                onFocusField={() => onSelect("expiresText")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "expiresText"}
                disabled={disabled}
                placeholder="+ Add expiration note"
                className="text-xs opacity-70"
                style={{ color: section.textColor, textAlign: "center" }}
              />
            )}
            {(section.buttonText || isSelected) && (
              <div className="pt-1">
                <span
                  style={{ backgroundColor: section.accentColor }}
                  className="inline-block rounded-lg px-6 py-2.5 text-sm font-bold text-white"
                >
                  <InlineEditableText
                    as="span"
                    value={section.buttonText}
                    onChange={(val) =>
                      onUpdate({ ...section, buttonText: val })
                    }
                    onFocusField={() => onSelect("button")}
                    isParentSelected={isSelected}
                    isFocused={isSelected && focusedField === "button"}
                    disabled={disabled}
                    placeholder="Redeem Offer"
                  />
                </span>
              </div>
            )}
          </div>
        </div>
      );

    case "features": {
      const bg =
        section.backgroundColor && section.backgroundColor !== "transparent"
          ? section.backgroundColor
          : surfaceBg;
      const accent = section.accentColor || "#2563eb";
      const cols = Math.min(Math.max(section.columns || 3, 1), 4);
      const gridCols =
        cols === 1
          ? "grid-cols-1"
          : cols === 2
            ? "grid-cols-1 sm:grid-cols-2"
            : cols === 4
              ? "grid-cols-2 sm:grid-cols-4"
              : "grid-cols-1 sm:grid-cols-3";
      return (
        <div style={{ backgroundColor: bg }} className="px-6 py-5 space-y-3">
          {(section.sectionTitle || isSelected) && (
            <InlineEditableText
              as="h2"
              value={section.sectionTitle || ""}
              onChange={(val) =>
                onUpdate({ ...section, sectionTitle: val || null })
              }
              onFocusField={() => onSelect("sectionTitle")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "sectionTitle"}
              disabled={disabled}
              placeholder="+ Optional section title"
              className="text-lg font-bold px-1"
              style={{ color: section.textColor }}
            />
          )}
          <div className={`grid ${gridCols} gap-3`}>
            {(section.features || []).map((feat, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-white p-4 space-y-1.5 shadow-2xs"
              >
                <span
                  style={{ color: accent, backgroundColor: `${accent}18` }}
                  className="inline-block rounded-md px-2 py-0.5 text-[11px] font-bold"
                >
                  {feat.icon || `0${idx + 1}`}
                </span>
                <InlineEditableText
                  as="div"
                  value={feat.title}
                  onChange={(val) => {
                    const next = [...section.features];
                    next[idx] = { ...feat, title: val };
                    onUpdate({ ...section, features: next });
                  }}
                  onFocusField={() => onSelect(`feature-${idx}`)}
                  isParentSelected={isSelected}
                  disabled={disabled}
                  placeholder="Feature Title"
                  className="text-sm font-bold"
                  style={{ color: section.textColor }}
                />
                <InlineEditableText
                  as="div"
                  multiline
                  value={feat.description}
                  onChange={(val) => {
                    const next = [...section.features];
                    next[idx] = { ...feat, description: val };
                    onUpdate({ ...section, features: next });
                  }}
                  onFocusField={() => onSelect(`feature-${idx}`)}
                  isParentSelected={isSelected}
                  disabled={disabled}
                  placeholder="Description..."
                  className="text-xs leading-relaxed opacity-80"
                  style={{ color: section.textColor }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "testimonial":
      return (
        <div style={{ backgroundColor: surfaceBg }} className="px-7 py-5">
          <div
            style={{
              backgroundColor: section.backgroundColor,
              borderLeft: `4px solid ${section.accentColor}`,
              color: section.textColor,
            }}
            className="rounded-xl p-6 space-y-3"
          >
            <div className="flex items-center gap-0.5 text-amber-500">
              {Array.from({ length: section.rating || 5 }).map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-amber-400" />
              ))}
            </div>
            <InlineEditableText
              as="p"
              multiline
              value={section.quote}
              onChange={(val) => onUpdate({ ...section, quote: val })}
              onFocusField={() => onSelect("quote")}
              isParentSelected={isSelected}
              isFocused={isSelected && focusedField === "quote"}
              disabled={disabled}
              placeholder="Customer quote..."
              className="text-[15px] italic leading-relaxed"
              style={{ color: section.textColor }}
            />
            <div className="pt-1">
              <InlineEditableText
                as="div"
                value={section.authorName}
                onChange={(val) => onUpdate({ ...section, authorName: val })}
                onFocusField={() => onSelect("authorName")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "authorName"}
                disabled={disabled}
                placeholder="Author Name"
                className="text-xs font-bold"
                style={{ color: section.textColor }}
              />
              <InlineEditableText
                as="div"
                value={section.authorRole}
                onChange={(val) => onUpdate({ ...section, authorRole: val })}
                onFocusField={() => onSelect("authorRole")}
                isParentSelected={isSelected}
                isFocused={isSelected && focusedField === "authorRole"}
                disabled={disabled}
                placeholder="Role & Company"
                className="text-xs opacity-70"
                style={{ color: section.textColor }}
              />
            </div>
          </div>
        </div>
      );

    case "faq": {
      const bg =
        section.backgroundColor && section.backgroundColor !== "transparent"
          ? section.backgroundColor
          : surfaceBg;
      return (
        <div style={{ backgroundColor: bg }} className="px-7 py-5 space-y-3">
          {(section.sectionTitle || isSelected) && (
            <InlineEditableText
              as="h2"
              value={section.sectionTitle || ""}
              onChange={(val) =>
                onUpdate({ ...section, sectionTitle: val || null })
              }
              onFocusField={() => onSelect("sectionTitle")}
              isParentSelected={isSelected}
              disabled={disabled}
              placeholder="+ FAQ Title"
              className="text-lg font-bold"
              style={{ color: section.textColor }}
            />
          )}
          <div className="divide-y divide-slate-200">
            {(section.faqs || []).map((faq, idx) => (
              <div key={idx} className="py-3 space-y-1">
                <InlineEditableText
                  as="div"
                  value={faq.question}
                  onChange={(val) => {
                    const next = [...section.faqs];
                    next[idx] = { ...faq, question: val };
                    onUpdate({ ...section, faqs: next });
                  }}
                  onFocusField={() => onSelect(`faq-${idx}`)}
                  isParentSelected={isSelected}
                  disabled={disabled}
                  placeholder="Question"
                  className="text-sm font-bold"
                  style={{ color: section.textColor }}
                />
                <InlineEditableText
                  as="div"
                  multiline
                  value={faq.answer}
                  onChange={(val) => {
                    const next = [...section.faqs];
                    next[idx] = { ...faq, answer: val };
                    onUpdate({ ...section, faqs: next });
                  }}
                  onFocusField={() => onSelect(`faq-${idx}`)}
                  isParentSelected={isSelected}
                  disabled={disabled}
                  placeholder="Answer"
                  className="text-xs leading-relaxed opacity-80"
                  style={{ color: section.textColor }}
                />
              </div>
            ))}
          </div>
        </div>
      );
    }

    case "social":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            textAlign: section.alignment,
          }}
          className="px-7 py-5 space-y-2.5"
        >
          {(section.title || isSelected) && (
            <InlineEditableText
              as="p"
              value={section.title || ""}
              onChange={(val) => onUpdate({ ...section, title: val || null })}
              onFocusField={() => onSelect("title")}
              isParentSelected={isSelected}
              disabled={disabled}
              placeholder="+ Section title"
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: section.textColor, textAlign: section.alignment }}
            />
          )}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onSelect("links");
            }}
            className="flex flex-wrap gap-2"
            style={{
              justifyContent:
                section.alignment === "left"
                  ? "flex-start"
                  : section.alignment === "right"
                    ? "flex-end"
                    : "center",
            }}
          >
            {(section.links || []).map((link, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor: section.iconBgColor,
                  color: section.iconColor,
                }}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold border border-slate-200/70"
              >
                {link.label}
              </span>
            ))}
          </div>
        </div>
      );

    case "divider":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            paddingTop: `${section.margin}px`,
            paddingBottom: `${section.margin}px`,
          }}
          className="px-7"
        >
          <hr
            style={{
              border: 0,
              borderTop: `${section.thickness}px solid ${section.color}`,
            }}
          />
        </div>
      );

    case "spacer":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor || surfaceBg,
            height: `${section.height}px`,
          }}
          className="relative flex items-center justify-center"
        >
          <div className="opacity-0 group-hover/block:opacity-100 transition-opacity rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[10px] font-mono text-slate-600">
            Spacer · {section.height}px
          </div>
        </div>
      );

    case "footer":
      return (
        <div
          style={{
            backgroundColor: section.backgroundColor,
            color: section.textColor,
          }}
          className="border-t border-slate-200 px-7 py-7 text-center text-xs space-y-1.5"
        >
          <InlineEditableText
            as="p"
            value={section.companyName}
            onChange={(val) => onUpdate({ ...section, companyName: val })}
            onFocusField={() => onSelect("companyName")}
            isParentSelected={isSelected}
            disabled={disabled}
            placeholder="Company Name"
            className="font-bold text-slate-700 text-sm"
            style={{ textAlign: "center" }}
          />
          <InlineEditableText
            as="p"
            multiline
            value={section.address}
            onChange={(val) => onUpdate({ ...section, address: val })}
            onFocusField={() => onSelect("address")}
            isParentSelected={isSelected}
            disabled={disabled}
            placeholder="Mailing address..."
            className="text-xs"
            style={{ color: section.textColor, textAlign: "center" }}
          />
          {(section.secondaryText || isSelected) && (
            <InlineEditableText
              as="p"
              value={section.secondaryText || ""}
              onChange={(val) =>
                onUpdate({ ...section, secondaryText: val || null })
              }
              onFocusField={() => onSelect("secondaryText")}
              isParentSelected={isSelected}
              disabled={disabled}
              placeholder="+ Optional permission reminder"
              className="text-xs opacity-80"
              style={{ color: section.textColor, textAlign: "center" }}
            />
          )}
          <div className="pt-1">
            <InlineEditableText
              as="span"
              value={section.unsubscribeText}
              onChange={(val) =>
                onUpdate({ ...section, unsubscribeText: val })
              }
              onFocusField={() => onSelect("unsubscribeText")}
              isParentSelected={isSelected}
              disabled={disabled}
              placeholder="Unsubscribe"
              className="underline font-medium"
              style={{ color: section.textColor }}
            />
          </div>
        </div>
      );

    case "html":
      return (
        <div
          style={{ backgroundColor: surfaceBg }}
          className="px-7 py-3 text-sm"
          dangerouslySetInnerHTML={{
            __html: sanitizeHtml(section.content || ""),
          }}
        />
      );

    default:
      return null;
  }
}
