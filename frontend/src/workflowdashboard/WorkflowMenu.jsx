import WorkflowIcon from '../MainModule/WorkflowIcon';
import { workflowHref } from '../workflowRoutes';
import './workflowmenu.css';

export default function WorkflowMenu({ workflows, onCreate, missingWorkflow }) {
  function create(event) {
    event.preventDefault();
    onCreate(event.currentTarget.elements.workflowName.value.trim());
  }

  const sorted = [...workflows].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <main className="workflow-menu" aria-labelledby="menu-title">
      <div className="workflow-menu-content">
        <header className="workflow-menu-header">
          <h1 id="menu-title">Workflows</h1>
          <form className="workflow-create" onSubmit={create}>
            <label htmlFor="workflow-name">New workflow name</label>
            <div className="workflow-create-controls">
              <input id="workflow-name" name="workflowName" required pattern={'.*\\S.*'}
                placeholder="e.g. Release announcements" />
              <button type="submit" className="editor-button primary">
                <WorkflowIcon name="plus" size={16} />Create workflow
              </button>
            </div>
          </form>
        </header>
        {missingWorkflow && <p role="status">This workflow is unavailable in this browser.</p>}
        {sorted.length ? (
          <ul className="workflow-list" aria-label="Saved workflows">
            {sorted.map(({ id, name, nodes }) => (
              <li key={id}>
                <a href={workflowHref(id)} className="workflow-row">
                  <WorkflowIcon name="workflows" />
                  <strong>{name}</strong>
                  <span className="workflow-node-count">{nodes.length} {nodes.length === 1 ? 'node' : 'nodes'}</span>
                  <span className="workflow-status">Draft</span>
                  <WorkflowIcon name="right" size={16} />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="workflow-menu-empty">No workflows yet. Create your first workflow above.</p>
        )}
      </div>
    </main>
  );
}
