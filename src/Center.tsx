import { Server, Check, FileCode2 } from 'lucide-react'
import { chapter, type Assignment } from './operations'
import './center.css'
export function Center({
  task,
  portfolio,
  active,
  open,
  busy,
  results,
  exportFile,
}: {
  task: Assignment
  portfolio: Record<string, string>
  active: string
  open: () => void
  busy: boolean
  results?: { passed: number; failed: boolean }
  exportFile: () => void
}) {
  const { name, group } = chapter(task)
  const saved = !results && !!portfolio[task.name]
  const passed = results?.passed ?? (saved ? task.cases.length : 0)
  return (
    <section className="center" aria-label={name}>
      <div className="centerHead">
        <Server />
        {name}
        <small>
          {group.filter((a) => portfolio[a.name]).length} / {group.length} online
        </small>
      </div>
      <div className="systems">
        {group.map((a) => (
          <div
            title={a.title}
            key={a.name}
            className={portfolio[a.name] ? 'online' : a === task ? 'current' : ''}
          >
            {portfolio[a.name] ? <Check size={15} /> : <i />}
            {a.fn}
          </div>
        ))}
      </div>
      <div className="workCard">
        <div className="centerHead">
          <FileCode2 />
          {task.name}
          <small>
            {saved ? 'Saved · ' : ''}
            {passed} / {task.cases.length} checks
          </small>
        </div>
        <div className="caseTrack" aria-label="Check results">
          {task.cases.map((_, i) => (
            <i
              key={i}
              className={i < passed ? 'pass' : results?.failed && i === results.passed ? 'miss' : ''}
            />
          ))}
        </div>
        <h3>{task.signature}</h3>
        <p>{task.brief}</p>
        <pre>{task.example}</pre>
        {results?.failed && (
          <p className="retryPrompt">
            Check {results.passed + 1} needs another look. Compare the result in Terminal.
          </p>
        )}
        {portfolio[task.name] ? (
          <>
            <button className="primary" onClick={exportFile}>
              Export passing version
            </button>
            <p className="target">
              <b>Bonus</b> {task.target}
            </p>
          </>
        ) : (
          <details>
            <summary>Stretch goal</summary>
            <p className="target">{task.target}</p>
          </details>
        )}
        {active !== task.name ? (
          <button className="primary" disabled={busy} onClick={open}>
            Open {task.name}
          </button>
        ) : (
          !portfolio[task.name] && <small>Run Code checks your Python and saves passing work.</small>
        )}
      </div>
    </section>
  )
}
