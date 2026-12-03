import WorkflowEditor from './MainModule/WorkflowEditor';
import WorkflowIcon from './MainModule/WorkflowIcon';
import './MainModule/workflow.css';
import WorkflowMenu from './workflowdashboard/WorkflowMenu';
import useWorkflowDrafts from './features/workflows/useWorkflowDrafts';
import { useWorkflowId, workflowHref, workflowMenuHref } from './workflowRoutes';

export default function App() {
  const workflowId = useWorkflowId();
  const { drafts, saveDraft, storageError } = useWorkflowDrafts();
  const workflow = drafts.find((draft) => draft.id === workflowId);

  function createWorkflow(name) {
    const draft = { id: crypto.randomUUID(), name, nodes: [] };
    saveDraft(draft);
    window.location.hash = workflowHref(draft.id);
  }

  return (
    <div className="workflow-app">
      <header className="app-header">
        <nav aria-label="Main navigation" className="app-nav">
          <a href={workflowMenuHref} aria-current={workflow ? 'location' : 'page'}><WorkflowIcon name="workflows" />Workflows</a>
          <button type="button" disabled><WorkflowIcon name="play" />Executions</button>
          <button type="button" disabled><WorkflowIcon name="settings" />Settings</button>
        </nav>
        <div className="app-links">
          <a href="https://github.com/JoaoCardosoPT/JForge" aria-label="JForge on GitHub">
            <WorkflowIcon name="github" size={24} />
          </a>
          <button type="button" aria-label="Account" disabled>
            <WorkflowIcon name="account" size={24} />
          </button>
        </div>
      </header>
      {workflow ? (
        <WorkflowEditor key={workflow.id} workflow={workflow}
          onNodesChange={(nodes) => saveDraft({ ...workflow, nodes })} />
      ) : (
        <WorkflowMenu workflows={drafts} onCreate={createWorkflow} missingWorkflow={Boolean(workflowId)} />
      )}
      {storageError && (
        <p className="workflow-storage-error" role="alert">
          Some draft changes could only be saved in this tab. Keep it open to retain them.
        </p>
      )}
    </div>
  );
}
