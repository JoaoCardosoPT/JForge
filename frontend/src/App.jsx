import WorkflowEditor from './MainModule/WorkflowEditor';
import WorkflowIcon from './MainModule/WorkflowIcon';
import './MainModule/workflow.css';
import WorkflowMenu from './workflowdashboard/WorkflowMenu';
import useWorkflowDrafts from './features/workflows/useWorkflowDrafts';
import { dashboardHref, useAppRoute, workflowHref, workflowMenuHref } from './workflowRoutes';

export default function App() {
  const { isDashboard, workflowId } = useAppRoute();
  const { drafts, saveDraft, deleteDraft, storageError } = useWorkflowDrafts();
  const workflow = drafts.find((draft) => draft.id === workflowId);

  function createWorkflow(name) {
    const draft = { id: crypto.randomUUID(), name, nodes: [] };
    saveDraft(draft);
    window.location.hash = workflowHref(draft.id);
  }

  return (
    <div className={workflow ? 'workflow-app' : 'workflow-app workflow-dashboard'}>
      <header className="app-header">
        <nav aria-label="Main navigation" className="app-nav">
          <a href={workflowMenuHref} aria-current={isDashboard ? undefined : workflow ? 'location' : 'page'}>
            <WorkflowIcon name="workflows" />Workflows
          </a>
          <a href={dashboardHref} aria-current={isDashboard ? 'page' : undefined}>Dashboard</a>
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
      {isDashboard ? (
        <main className="dashboard-coming-soon" aria-labelledby="dashboard-title">
          <div className="dashboard-clock" aria-hidden="true">??<span>:</span>??</div>
          <h1 id="dashboard-title">Coming soon</h1>
        </main>
      ) : workflow ? (
        <WorkflowEditor key={workflow.id} workflow={workflow}
          onNodesChange={(nodes) => saveDraft({ ...workflow, nodes })} />
      ) : (
        <WorkflowMenu workflows={drafts} onCreate={createWorkflow} onDelete={deleteDraft}
          missingWorkflow={Boolean(workflowId)} />
      )}
      {storageError && (
        <p className="workflow-storage-error" role="alert">
          Some draft changes could only be saved in this tab. Keep it open to retain them.
        </p>
      )}
    </div>
  );
}
