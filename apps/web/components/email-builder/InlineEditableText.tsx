'use client';

import React, { useState, useRef, useEffect } from 'react';

interface InlineEditableTextProps {
  value: string;
  onChange: (nextValue: string) => void;
  onFocusField?: () => void;
  multiline?: boolean;
  disabled?: boolean;
  isParentSelected?: boolean;
  isFocused?: boolean;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  as?: 'span' | 'p' | 'h1' | 'h2' | 'h3' | 'div';
}

/**
 * Figma-like direct-on-canvas text node:
 * - Hover highlights the text element gently so users know every surface is interactive.
 * - Single click selects the section & focuses the corresponding inspector control;
 *   clicking again while parent is selected (or double-clicking anytime) opens
 *   seamless inline editing matching the canvas typography cleanly.
 */
export function InlineEditableText({
  value,
  onChange,
  onFocusField,
  multiline = false,
  disabled = false,
  isParentSelected = false,
  isFocused = false,
  placeholder = 'Click to edit...',
  className = '',
  style,
  as = 'div',
}: InlineEditableTextProps) {
  const [isEditing, setIsEditing] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      const len = inputRef.current.value.length;
      inputRef.current.setSelectionRange(len, len);
    }
  }, [isEditing]);

  // Auto-resize multiline textarea height cleanly to match text lines
  useEffect(() => {
    if (
      isEditing &&
      multiline &&
      inputRef.current instanceof HTMLTextAreaElement
    ) {
      const el = inputRef.current;
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [isEditing, multiline, value]);

  // Exit edit mode automatically if parent becomes unselected or read-only
  useEffect(() => {
    if (!isParentSelected || disabled) {
      setIsEditing(false);
    }
  }, [isParentSelected, disabled]);

  const enterEditMode = (e: React.MouseEvent) => {
    if (disabled) return;
    onFocusField?.();
    if (isParentSelected) {
      e.stopPropagation();
      setIsEditing(true);
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (disabled) return;
    e.stopPropagation();
    onFocusField?.();
    setIsEditing(true);
  };

  if (isEditing && !disabled) {
    const sharedEditorClass = `w-full bg-transparent outline-none ring-2 ring-blue-500/80 rounded-[3px] px-1 -mx-1 py-0.5 -my-0.5 resize-none selection:bg-blue-500/20 ${className}`;

    if (multiline) {
      return (
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={value}
          rows={1}
          onClick={e => e.stopPropagation()}
          onChange={e => {
            onChange(e.target.value);
            e.target.style.height = 'auto';
            e.target.style.height = `${e.target.scrollHeight}px`;
          }}
          onBlur={() => setIsEditing(false)}
          onKeyDown={e => {
            if (
              e.key === 'Escape' ||
              (e.key === 'Enter' && (e.metaKey || e.ctrlKey))
            ) {
              e.preventDefault();
              setIsEditing(false);
            }
          }}
          placeholder={placeholder}
          className={sharedEditorClass}
          style={style}
        />
      );
    }

    return (
      <input
        ref={inputRef as React.RefObject<HTMLInputElement>}
        type="text"
        value={value}
        onClick={e => e.stopPropagation()}
        onChange={e => onChange(e.target.value)}
        onBlur={() => setIsEditing(false)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === 'Escape') {
            e.preventDefault();
            setIsEditing(false);
          }
        }}
        placeholder={placeholder}
        className={sharedEditorClass}
        style={style}
      />
    );
  }

  const Tag = as;
  return (
    <Tag
      onClick={enterEditMode}
      onDoubleClick={handleDoubleClick}
      title={
        disabled
          ? undefined
          : isParentSelected
            ? 'Click to edit inline'
            : 'Click to select, double-click to edit inline'
      }
      style={style}
      className={`transition-shadow duration-100 rounded-[3px] ${
        !disabled
          ? 'cursor-text hover:outline hover:outline-dashed hover:outline-blue-400/70'
          : ''
      } ${
        isFocused ? 'outline outline-blue-500/75 bg-blue-500/4' : ''
      } ${multiline ? 'whitespace-pre-wrap' : ''} ${className}`}
    >
      {value || (
        <span className="opacity-45 italic font-normal">{placeholder}</span>
      )}
    </Tag>
  );
}
