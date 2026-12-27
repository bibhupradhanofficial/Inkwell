"use client";

import { useEffect, useRef, useState } from "react";
import { useEditorState, type Editor } from "@tiptap/react";
import {
  Bold,
  ChevronDown,
  Italic,
  List,
  ListOrdered,
  Redo2,
  Underline,
  Undo2,
} from "lucide-react";

type TextStyleValue = "paragraph" | "h1" | "h2" | "h3";

const STYLE_OPTIONS: {
  value: TextStyleValue;
  label: string;
  previewClass: string;
}[] = [
  { value: "paragraph", label: "Normal text", previewClass: "text-sm font-normal" },
  { value: "h1", label: "Heading 1", previewClass: "font-serif text-lg font-semibold" },
  { value: "h2", label: "Heading 2", previewClass: "font-serif text-base font-semibold" },
  { value: "h3", label: "Heading 3", previewClass: "font-serif text-sm font-semibold" },
];

type EditorToolbarProps = {
  editor: Editor | null;
  disabled?: boolean;
};

export function EditorToolbar({ editor, disabled = false }: EditorToolbarProps) {
  const [styleMenuOpen, setStyleMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement | null>(null);
  const styleTriggerRef = useRef<HTMLButtonElement | null>(null);

  const editorState = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      if (!current) {
        return {
          canUndo: false,
          canRedo: false,
          isBold: false,
          isItalic: false,
          isUnderline: false,
          isBulletList: false,
          isOrderedList: false,
          activeStyle: "paragraph" as TextStyleValue,
        };
      }

      let activeStyle: TextStyleValue = "paragraph";
      if (current.isActive("heading", { level: 1 })) {
        activeStyle = "h1";
      } else if (current.isActive("heading", { level: 2 })) {
        activeStyle = "h2";
      } else if (current.isActive("heading", { level: 3 })) {
        activeStyle = "h3";
      }

      return {
        canUndo: current.can().undo(),
        canRedo: current.can().redo(),
        isBold: current.isActive("bold"),
        isItalic: current.isActive("italic"),
        isUnderline: current.isActive("underline"),
        isBulletList: current.isActive("bulletList"),
        isOrderedList: current.isActive("orderedList"),
        activeStyle,
      };
    },
  });

  useEffect(() => {
    if (!styleMenuOpen) {
      return;
    }

    function handlePointerDown(event: MouseEvent) {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(event.target as Node)
      ) {
        setStyleMenuOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setStyleMenuOpen(false);
        styleTriggerRef.current?.focus();
        return;
      }

      if (
        (event.key === "ArrowDown" || event.key === "ArrowUp") &&
        menuContainerRef.current
      ) {
        const items = Array.from(
          menuContainerRef.current.querySelectorAll<HTMLButtonElement>(
            '[role="menuitemradio"]'
          )
        );
        if (items.length === 0) {
          return;
        }
        event.preventDefault();
        const currentIndex = items.findIndex(
          (item) => item === document.activeElement
        );
        const nextIndex =
          event.key === "ArrowDown"
            ? (currentIndex + 1) % items.length
            : (currentIndex - 1 + items.length) % items.length;
        items[nextIndex]?.focus();
      }
    }

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [styleMenuOpen]);

  const state = editorState ?? {
    canUndo: false,
    canRedo: false,
    isBold: false,
    isItalic: false,
    isUnderline: false,
    isBulletList: false,
    isOrderedList: false,
    activeStyle: "paragraph" as TextStyleValue,
  };

  const activeStyleLabel =
    STYLE_OPTIONS.find((opt) => opt.value === state.activeStyle)?.label ??
    "Normal text";

  function applyStyle(value: TextStyleValue) {
    if (!editor || disabled) {
      return;
    }
    if (value === "paragraph") {
      editor.chain().focus().setParagraph().run();
    } else {
      const level = value === "h1" ? 1 : value === "h2" ? 2 : 3;
      editor.chain().focus().setHeading({ level }).run();
    }
    setStyleMenuOpen(false);
  }

  function toolbarButtonClass(active: boolean) {
    return active
      ? "inline-flex h-8 w-8 items-center justify-center rounded-control bg-primary-soft text-primary transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40"
      : "inline-flex h-8 w-8 items-center justify-center rounded-control text-ink transition-colors duration-150 hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40";
  }

  return (
    <div className="sticky top-0 z-20 border-b border-border bg-surface">
      <div
        role="toolbar"
        aria-label="Formatting toolbar"
        className="mx-auto flex min-h-11 max-w-5xl flex-wrap items-center gap-1 px-4 py-1 sm:px-6"
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().undo().run()}
          disabled={disabled || !editor || !state.canUndo}
          aria-label="Undo"
          title="Undo (Ctrl+Z)"
          className={toolbarButtonClass(false)}
        >
          <Undo2 className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().redo().run()}
          disabled={disabled || !editor || !state.canRedo}
          aria-label="Redo"
          title="Redo (Ctrl+Y)"
          className={toolbarButtonClass(false)}
        >
          <Redo2 className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <span aria-hidden="true" className="mx-1.5 h-5 w-px shrink-0 bg-border" />

        <div ref={menuContainerRef} className="relative">
          <button
            ref={styleTriggerRef}
            type="button"
            disabled={disabled || !editor}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => setStyleMenuOpen((open) => !open)}
            aria-label="Text style"
            aria-haspopup="menu"
            aria-expanded={styleMenuOpen}
            title="Text style"
            className="inline-flex h-8 items-center gap-1.5 rounded-control px-2.5 text-sm font-medium text-ink transition-colors duration-150 hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="min-w-[84px] text-left">{activeStyleLabel}</span>
            <ChevronDown
              className="h-4 w-4 text-muted"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </button>

          {styleMenuOpen ? (
            <div
              role="menu"
              aria-label="Text style options"
              className="absolute left-0 top-full z-30 mt-1 w-44 rounded-card border border-border bg-surface py-1 shadow-md"
            >
              {STYLE_OPTIONS.map((option) => {
                const selected = state.activeStyle === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="menuitemradio"
                    aria-checked={selected}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => applyStyle(option.value)}
                    className={
                      selected
                        ? "flex w-full items-center bg-primary-soft px-3 py-2 text-left text-primary"
                        : "flex w-full items-center px-3 py-2 text-left text-ink hover:bg-canvas"
                    }
                  >
                    <span className={option.previewClass}>{option.label}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <span aria-hidden="true" className="mx-1.5 h-5 w-px shrink-0 bg-border" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().toggleBold().run()}
          disabled={disabled || !editor}
          aria-label="Bold"
          aria-pressed={state.isBold}
          title="Bold (Ctrl+B)"
          className={toolbarButtonClass(state.isBold)}
        >
          <Bold className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().toggleItalic().run()}
          disabled={disabled || !editor}
          aria-label="Italic"
          aria-pressed={state.isItalic}
          title="Italic (Ctrl+I)"
          className={toolbarButtonClass(state.isItalic)}
        >
          <Italic className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().toggleUnderline().run()}
          disabled={disabled || !editor}
          aria-label="Underline"
          aria-pressed={state.isUnderline}
          title="Underline (Ctrl+U)"
          className={toolbarButtonClass(state.isUnderline)}
        >
          <Underline
            className="h-[18px] w-[18px]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>

        <span aria-hidden="true" className="mx-1.5 h-5 w-px shrink-0 bg-border" />

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().toggleBulletList().run()}
          disabled={disabled || !editor}
          aria-label="Bulleted list"
          aria-pressed={state.isBulletList}
          title="Bulleted list (Ctrl+Shift+8)"
          className={toolbarButtonClass(state.isBulletList)}
        >
          <List className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => editor?.chain().focus().toggleOrderedList().run()}
          disabled={disabled || !editor}
          aria-label="Numbered list"
          aria-pressed={state.isOrderedList}
          title="Numbered list (Ctrl+Shift+7)"
          className={toolbarButtonClass(state.isOrderedList)}
        >
          <ListOrdered
            className="h-[18px] w-[18px]"
            strokeWidth={1.75}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
}
