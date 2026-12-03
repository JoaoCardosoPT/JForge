import WorkflowIcon from './WorkflowIcon';
import { workflowMenuHref } from '../workflowRoutes';

export default function WorkflowToolbar({ name, onTest, canTest, isTesting, showLiveTest, channelId, feedback }) {
  return (
    <header className="workflow-toolbar">
      <div className="workflow-heading">
        <a href={workflowMenuHref} className="icon-button" aria-label="Back to workflows">
          <WorkflowIcon name="back" />
        </a>
        <h1 id="workflow-title" title={name}>{name}</h1>
        <span aria-hidden="true">/</span>
        <span className="workflow-status">Draft</span>
      </div>
      <div className="workflow-actions">
        {showLiveTest && <div className="workflow-test-info">
          {canTest && (
            <span id="test-destination">Live test destination · <strong>{channelId}</strong></span>
          )}
          <p role="status">{feedback}</p>
        </div>}
        {showLiveTest && <button type="button" className="editor-button test-button" onClick={onTest}
          disabled={!canTest || isTesting} aria-describedby={canTest ? 'test-destination' : undefined}>
          <WorkflowIcon name="play" />{isTesting ? 'Sending…' : 'Send live test'}
        </button>}
        <button type="button" className="editor-button primary" disabled><WorkflowIcon name="play" />Turn On</button>
      </div>
    </header>
  );
}
