import { useId, useRef, useState } from 'react';
import WorkflowIcon from '../MainModule/WorkflowIcon';
import { workflowHref } from '../workflowRoutes';
import './workflowmenu.css';

function WorkflowRow({ workflow, onDelete, newWorkflowButton }) {
  const { id, name, nodes, status } = workflow;
  const actionsId = useId();
  const actions = useRef(null);

  function positionActions(event) {
    const { top, left, width, bottom } = event.currentTarget.getBoundingClientRect();
    const spaceBelow = window.innerHeight - bottom;
    const openAbove = spaceBelow < 64;
    actions.current.style.setProperty('--actions-center', `${left + width / 2}px`);
    Object.assign(actions.current.style, {
      top: openAbove ? 'auto' : `${bottom + 6}px`,
      bottom: openAbove ? `${window.innerHeight - top + 6}px` : 'auto',
    });
  }

  function deleteWorkflow(event) {
    const row = event.currentTarget.closest('tr');
    actions.current.hidePopover();
    if (!window.confirm(`Permanently delete “${name}”?`) || !onDelete(id)) return;

    const adjacentRow = row.nextElementSibling ?? row.previousElementSibling;
    const nextControl = adjacentRow?.querySelector('.workflow-row-trigger') ?? newWorkflowButton.current;
    nextControl.focus();
  }

  return (
    <tr>
      <th scope="row">
        <a href={workflowHref(id)} className="workflow-name">
          <span className="workflow-diagram" aria-hidden="true"><span /><span /><span /></span>
          {name}
        </a>
      </th>
      <td><span className="workflow-status-label">{status}</span></td>
      <td>{nodes.length}</td>
      <td aria-label="No runs">—</td>
      <td className="workflow-row-actions">
        <button type="button" className="workflow-row-trigger" aria-label={`Actions for ${name}`}
          popoverTarget={actionsId} onClick={positionActions}>
          <span className="workflow-ellipsis" aria-hidden="true" />
        </button>
        <div id={actionsId} className="workflow-actions-popover" ref={actions} popover="auto">
          <button type="button" aria-label={`Delete ${name}`} onClick={deleteWorkflow}>Delete</button>
        </div>
      </td>
    </tr>
  );
}

export default function WorkflowMenu({ workflows, onCreate, onDelete, missingWorkflow }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [deleteError, setDeleteError] = useState(false);
  const createDialog = useRef(null);
  const newWorkflowButton = useRef(null);
  const search = query.trim().toLowerCase();
  const rows = workflows.map((workflow) => ({ ...workflow, status: 'Draft' }))
    .filter((workflow) => (!status || workflow.status === status) && workflow.name.toLowerCase().includes(search))
    .sort((a, b) => a.name.localeCompare(b.name));

  function openCreateDialog(event) {
    const dialog = createDialog.current;
    dialog.querySelector('form').reset();
    event.currentTarget.focus();
    dialog.showModal();
  }

  function create(event) {
    event.preventDefault();
    const name = event.currentTarget.elements.workflowName.value.trim();
    if (!name) return;
    createDialog.current.close();
    onCreate(name);
  }

  function removeDraft(id) {
    const deleted = onDelete(id);
    setDeleteError(!deleted);
    return deleted;
  }

  function closeActionsOnScroll(event) {
    event.currentTarget.querySelector('.workflow-actions-popover:popover-open')?.hidePopover();
  }

  return (
    <main className="workflow-menu" aria-labelledby="menu-title" onScrollCapture={closeActionsOnScroll}>
      <div className="workflow-menu-content">
        <header className="workflow-menu-header">
          <h1 id="menu-title">Workflows</h1>
          <button type="button" className="editor-button primary workflow-new" ref={newWorkflowButton}
            onClick={openCreateDialog}>
            <WorkflowIcon name="plus" size={17} />New workflow
          </button>
        </header>
        <div className="workflow-filters">
          <label className="workflow-search">
            <WorkflowIcon name="search" size={18} />
            <input type="search" aria-label="Search workflows" placeholder="Search workflows" value={query}
              onChange={(event) => setQuery(event.target.value)} />
          </label>
          <div className="workflow-filter-status">
            <select aria-label="Workflow status" value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              <option value="Draft">Draft</option>
            </select>
            <WorkflowIcon name="down" size={15} />
          </div>
        </div>
        {missingWorkflow && <p className="workflow-menu-notice" role="status">This workflow is unavailable in this browser.</p>}
        {deleteError && <p className="workflow-delete-error" role="alert">Could not delete the workflow. Try again.</p>}
        <div className="workflow-table-frame">
          <table className="workflow-table" aria-label="Saved workflows">
            <colgroup><col /><col /><col /><col /><col /></colgroup>
            <thead>
              <tr>
                <th scope="col">Name</th><th scope="col">Status</th><th scope="col">Nodes</th><th scope="col">Last run</th>
                <th scope="col" aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((workflow) => (
                <WorkflowRow key={workflow.id} workflow={workflow} onDelete={removeDraft} newWorkflowButton={newWorkflowButton} />
              ))}
            </tbody>
          </table>
          {!rows.length && (
            <p className="workflow-menu-empty" role="status">
              {workflows.length ? 'No workflows match your filters.' : 'No workflows yet.'}
            </p>
          )}
        </div>
      </div>
      <dialog className="workflow-create-dialog" ref={createDialog} aria-labelledby="workflow-create-title">
        <form className="workflow-create" onSubmit={create}>
          <h2 id="workflow-create-title">New workflow</h2>
          <label htmlFor="workflow-name">Workflow name</label>
          <input id="workflow-name" name="workflowName" required pattern={'.*\\S.*'}
            title="Enter a workflow name containing more than whitespace" placeholder="e.g. Release announcements" />
          <div className="workflow-create-actions">
            <button type="button" className="editor-button" onClick={() => createDialog.current.close()}>Cancel</button>
            <button type="submit" className="editor-button primary">Create workflow</button>
          </div>
        </form>
      </dialog>
    </main>
  );
}
