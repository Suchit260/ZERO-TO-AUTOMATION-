import { useEffect, useRef } from 'react'
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api'
import 'monaco-editor/esm/vs/basic-languages/python/python.contribution'
import 'monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController'
import 'monaco-editor/esm/vs/editor/contrib/hover/browser/hoverContribution'
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker'
import { api } from './campaign'
self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
monaco.editor.defineTheme('pip', {
  base: 'vs-dark',
  inherit: true,
  rules: [
    { token: 'comment', foreground: '8495ac' },
    { token: 'identifier', foreground: '82ceff' },
    { token: 'string', foreground: 'b9e686' },
    { token: 'keyword', foreground: 'd39eff' },
    { token: 'number', foreground: 'ffab75' },
    { token: 'delimiter', foreground: 'f7dc78' },
  ],
  colors: {
    'editor.background': '#10141d',
    'editor.foreground': '#e3e9f4',
    'editorLineNumber.foreground': '#66728a',
    'editorLineNumber.activeForeground': '#d1d9e9',
    'editor.lineHighlightBackground': '#181f2c',
    'editor.lineHighlightBorder': '#00000000',
    'editorCursor.foreground': '#ffa340',
    'editor.selectionBackground': '#324767',
    'editorIndentGuide.background1': '#252e3c',
  },
})
monaco.languages.registerCompletionItemProvider('python', {
  provideCompletionItems: (m, p) => {
    const w = m.getWordUntilPosition(p)
    return {
      suggestions: Object.entries(api).map(([label, text]) => ({
        label,
        insertText: label + text.split('|')[0],
        kind: monaco.languages.CompletionItemKind.Function,
        detail: text.split('|')[1],
        range: new monaco.Range(p.lineNumber, w.startColumn, p.lineNumber, w.endColumn),
      })),
    }
  },
})
type Props = {
  code: string
  onEdit: (s: string) => void
  cursor: (p: monaco.Position) => void
  run: () => void
  line?: number
  bad?: boolean
  lock: boolean
  font: number
  suggest: boolean
  preferences: { theme: string; family: string; tabSize: number; numbering: boolean; wrap: boolean }
}
export default function Editor(p: Props) {
  const root = useRef<HTMLDivElement>(null),
    ref = useRef<monaco.editor.IStandaloneCodeEditor | null>(null)
  const props = useRef(p)
  props.current = p
  useEffect(() => {
    const ed = (ref.current = monaco.editor.create(root.current!, {
      value: p.code,
      language: 'python',
      theme: 'pip',
      automaticLayout: true,
      minimap: { enabled: false },
      fontSize: p.font,
      fontFamily: '"IBM Plex Mono", monospace',
      lineHeight: p.font + 11,
      tabSize: 4,
      folding: false,
      scrollBeyondLastLine: false,
      renderLineHighlight: 'all',
      roundedSelection: false,
      wordWrap: 'on',
      lineNumbersMinChars: 3,
      lineDecorationsWidth: 19,
      padding: { top: 19, bottom: 12 },
      contextmenu: false,
      accessibilitySupport: 'auto',
      ariaLabel: 'Python editor',
      bracketPairColorization: { enabled: true },
      scrollbar: { verticalScrollbarSize: 7 },
      overviewRulerLanes: 0,
      hideCursorInOverviewRuler: true,
      quickSuggestions: p.suggest,
    }))
    ed.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => props.current.run())
    const edit = (ev: Event) => {
      if (ed.hasTextFocus()) ed.trigger('desktop', (ev as CustomEvent).detail, null)
    }
    window.addEventListener('zta-edit', edit)
    ed.onDidChangeModelContent(() => props.current.onEdit(ed.getValue()))
    ed.onDidChangeCursorPosition((e) => props.current.cursor(e.position))
    document.fonts.ready.then(() => monaco.editor.remeasureFonts())
    return () => {
      const model = ed.getModel()
      window.removeEventListener('zta-edit', edit)
      ed.dispose()
      model?.dispose()
    }
  }, [])
  useEffect(() => {
    const { family, theme, numbering, wrap, tabSize } = p.preferences
    monaco.editor.setTheme(theme)
    ref.current?.getModel()?.updateOptions({ tabSize, indentSize: tabSize, insertSpaces: true })
    ref.current?.updateOptions({
      fontFamily: '"' + family + '", monospace',
      wordWrap: wrap ? 'on' : 'off',
      lineNumbers: numbering ? 'on' : 'off',
    })
  }, [p.preferences])
  useEffect(() => {
    ref.current?.updateOptions({
      readOnly: p.lock,
      fontSize: p.font,
      lineHeight: p.font + 11,
      quickSuggestions: p.suggest,
    })
  }, [p.lock, p.font, p.suggest])
  useEffect(() => {
    const ed = ref.current!
    const d = ed.createDecorationsCollection()
    if (p.line) {
      d.set([
        {
          range: new monaco.Range(p.line, 1, p.line, 1),
          options: { isWholeLine: true, className: p.bad ? 'errline' : 'runline' },
        },
      ])
      ed.revealLineInCenterIfOutsideViewport(p.line)
    }
    return () => d.clear()
  }, [p.line, p.bad])
  return <div className="editor" ref={root} />
}
