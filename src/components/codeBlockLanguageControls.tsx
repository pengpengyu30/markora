import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { getLanguageId } from '@blocknote/core'
import type { useCreateBlockNote } from '@blocknote/react'
import { createTolariaCodeBlockOptions } from './codeBlockOptions'
import { BLOCK_CONTAINER_SELECTOR, blockElementById } from './tolariaBlockNoteDom'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './ui/select'

type CodeBlockLanguageEditor = ReturnType<typeof useCreateBlockNote>

type CodeBlockLanguageTarget = {
  blockId: string
  editable: boolean
  host: HTMLElement
  language: string
}

type CodeBlockLanguageBlock = {
  props?: { language?: unknown }
  type?: unknown
}

const CODE_BLOCK_SELECTOR = '.bn-block-content[data-content-type="codeBlock"]'
const CODE_BLOCK_OPTIONS = createTolariaCodeBlockOptions()
const LANGUAGE_OPTIONS = Object.entries(
  CODE_BLOCK_OPTIONS.supportedLanguages ?? {},
).map(([id, language]) => ({ id, name: language.name }))

function blockLanguage(editor: CodeBlockLanguageEditor, blockId: string): string | null {
  try {
    const block = editor.getBlock(blockId) as CodeBlockLanguageBlock | undefined
    if (block?.type !== 'codeBlock') return null
    const language = block.props?.language
    // Resolve fence aliases only for display, leaving the source spelling intact.
    return typeof language === 'string'
      ? getLanguageId(CODE_BLOCK_OPTIONS, language.toLowerCase()) ?? 'text'
      : 'text'
  } catch {
    return null
  }
}

function codeBlockLanguageTargetForId(
  editor: CodeBlockLanguageEditor,
  blockId: string,
): CodeBlockLanguageTarget | null {
  const root: HTMLElement | undefined = editor.domElement
  if (!root) return null
  const block = blockElementById(root, blockId)
  const host = block?.querySelector<HTMLElement>(`${CODE_BLOCK_SELECTOR} > div[contenteditable="false"]`)
  if (!host) return null
  const language = blockLanguage(editor, blockId)
  if (!language) return null
  return {
    blockId,
    editable: editor.isEditable && root.getAttribute('contenteditable') !== 'false',
    host,
    language,
  }
}

function blockIdFromElement(element: Element | null): string | null {
  return element?.closest(CODE_BLOCK_SELECTOR)
    ?.closest(BLOCK_CONTAINER_SELECTOR)
    ?.getAttribute('data-id') ?? null
}

function blockIdFromTarget(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null
  return blockIdFromElement(target)
}

function languagePickerSurfaceTarget(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null
  return target.closest('.editor__code-block-language-overlay, [data-slot="select-content"]')
}

function sameTarget(
  current: CodeBlockLanguageTarget | null,
  next: CodeBlockLanguageTarget | null,
): boolean {
  if (current === next) return true
  if (!current || !next) return false
  return current.blockId === next.blockId
    && current.editable === next.editable
    && current.host === next.host
    && current.language === next.language
}

function useCodeBlockLanguageTargets(editor: CodeBlockLanguageEditor) {
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null)
  const [target, setTarget] = useState<CodeBlockLanguageTarget | null>(null)

  useEffect(() => {
    let refreshFrame: number | null = null
    const refresh = () => {
      if (refreshFrame !== null) return
      refreshFrame = requestAnimationFrame(() => {
        refreshFrame = null
        const nextTarget = activeBlockId === null
          ? null
          : codeBlockLanguageTargetForId(editor, activeBlockId)
        setTarget((current) => sameTarget(current, nextTarget) ? current : nextTarget)
      })
    }
    const handlePointerOver = (event: PointerEvent) => {
      const nextBlockId = blockIdFromTarget(event.target)
      if (nextBlockId) setActiveBlockId(nextBlockId)
    }
    const handlePointerOut = (event: PointerEvent) => {
      // A modal Select can redirect the pointer to <html> while its list has focus.
      if (languagePickerSurfaceTarget(document.activeElement)) return
      const relatedTarget = event.relatedTarget
      if (languagePickerSurfaceTarget(relatedTarget) || blockIdFromTarget(relatedTarget) !== null) return
      if (languagePickerSurfaceTarget(event.target) || blockIdFromTarget(event.target) !== null) {
        setActiveBlockId(null)
      }
    }
    const handleFocusIn = (event: FocusEvent) => {
      const nextBlockId = blockIdFromTarget(event.target)
      if (nextBlockId) setActiveBlockId(nextBlockId)
    }
    const handleFocusOut = (event: FocusEvent) => {
      const relatedTarget = event.relatedTarget
      if (languagePickerSurfaceTarget(relatedTarget) || blockIdFromTarget(relatedTarget) !== null) return
      if (languagePickerSurfaceTarget(event.target) || blockIdFromTarget(event.target) !== null) {
        setActiveBlockId(null)
      }
    }
    const editorStateObserver = new MutationObserver((mutations) => {
      if (mutations.some((mutation) => (
        mutation.target instanceof Element && mutation.target.closest('.bn-editor') !== null
      ))) refresh()
    })
    editorStateObserver.observe(document.body, {
      attributeFilter: ['contenteditable'],
      attributes: true,
      subtree: true,
    })
    document.addEventListener('pointerover', handlePointerOver, true)
    document.addEventListener('pointerout', handlePointerOut, true)
    document.addEventListener('focusin', handleFocusIn, true)
    document.addEventListener('focusout', handleFocusOut, true)
    const unsubscribe = editor.onChange?.(refresh) ?? (() => {})
    refresh()

    return () => {
      if (refreshFrame !== null) cancelAnimationFrame(refreshFrame)
      editorStateObserver.disconnect()
      document.removeEventListener('pointerover', handlePointerOver, true)
      document.removeEventListener('pointerout', handlePointerOut, true)
      document.removeEventListener('focusin', handleFocusIn, true)
      document.removeEventListener('focusout', handleFocusOut, true)
      unsubscribe()
    }
  }, [activeBlockId, editor])

  return target
}

function updateCodeBlockLanguage(
  editor: CodeBlockLanguageEditor,
  blockId: string,
  language: string,
): void {
  if (!editor.isEditable) return

  try {
    const block = editor.getBlock(blockId)
    if (!block || block.type !== 'codeBlock') return
    editor.updateBlock(blockId, { props: { language } })
  } catch {
    // BlockNote can remove a block between the picker opening and selection.
  }
}

function CodeBlockLanguagePicker({
  blockId,
  editable,
  editor,
  language,
}: {
  blockId: string
  editable: boolean
  editor: CodeBlockLanguageEditor
  language: string
}) {
  return (
    <Select
      disabled={!editable}
      value={language}
      onValueChange={(nextLanguage) => updateCodeBlockLanguage(editor, blockId, nextLanguage)}
    >
      <SelectTrigger
        size="sm"
        className="editor__code-block-language-trigger h-7 max-w-72 border-transparent bg-transparent px-2 py-0 text-xs text-muted-foreground shadow-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-1"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        {LANGUAGE_OPTIONS.map(({ id, name }) => (
          <SelectItem key={id} value={id}>{name}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function CodeBlockLanguageControls({ editor }: { editor: CodeBlockLanguageEditor }) {
  const target = useCodeBlockLanguageTargets(editor)
  if (!target) return null

  return createPortal(
    <div
      className="editor__code-block-language-overlay"
      data-code-block-id={target.blockId}
    >
      <CodeBlockLanguagePicker
        blockId={target.blockId}
        editable={target.editable}
        editor={editor}
        language={target.language}
      />
    </div>,
    target.host,
    target.blockId,
  )
}
