import { EditorView } from "@codemirror/view";

/**
 * Gives the editable CodeMirror surface an accessible name and an explicit tab stop, so screen
 * readers announce what the editor is for and axe recognises the scroll area as keyboard-reachable.
 * (Press Esc then Tab to move focus out of the editor; Tab inside it indents.)
 */
export const editorLabel = (label: string) => EditorView.contentAttributes.of({ "aria-label": label, tabindex: "0" });
