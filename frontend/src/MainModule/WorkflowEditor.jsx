import { useRef, useState } from 'react';
import { validateDiscordMessage } from '../features/discord/discordMessageRules';
import { sendMessage } from '../features/discord/sendMessage';
import { childPosition, nextNodePosition, revealNode } from './canvasGeometry';
import { previewConfig } from './discordIntegration';
import IntegrationPalette from './IntegrationPalette';
import NodeInspector from './NodeInspector';
import WorkflowCanvas from './WorkflowCanvas';
import WorkflowToolbar from './WorkflowToolbar';

export default function WorkflowEditor({ workflow, onNodesChange }) {
  const { name, nodes } = workflow;
  const [selectedId, setSelectedId] = useState(null);
  const surfaceRef = useRef(null);
  const [view, setView] = useState({ x: 0, y: 0, zoom: 1 });
  const [isTesting, setIsTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState('');
  const selectedNode = nodes.find((node) => node.id === selectedId);
  const legacyMessage = selectedNode && !selectedNode.kind;
  const canTest = legacyMessage && Object.keys(validateDiscordMessage(selectedNode.config)).length === 0;

  function addDiscordNode(dropPosition) {
    const position = dropPosition ?? nextNodePosition(nodes, view);
    const node = {
      id: crypto.randomUUID(),
      kind: 'event',
      name: 'Discord event',
      position,
      config: previewConfig(),
    };
    onNodesChange([...nodes, node]);
    setSelectedId(node.id);
    const bounds = surfaceRef.current.getBoundingClientRect();
    const startView = dropPosition ? view : {
      ...view, x: position.x + (bounds.width >= 600 ? bounds.width * 0.2 / view.zoom : 0), y: position.y,
    };
    setView(revealNode(position, startView, bounds));
  }

  function appendAction(source, action) {
    const node = {
      id: crypto.randomUUID(), kind: 'action', name: action.label, parentId: source.id,
      position: childPosition(nodes, source), config: previewConfig(action, source.config),
    };
    onNodesChange([...nodes, node]);
    setSelectedId(node.id);
    setView(revealNode(node.position, view, surfaceRef.current.getBoundingClientRect()));
    return node.id;
  }

  function moveNode(id, position) {
    onNodesChange(nodes.map((node) => node.id === id ? { ...node, position } : node));
  }

  function saveNodeConfig(id, config) {
    onNodesChange(nodes.map((node) => node.id === id ? { ...node, config } : node));
  }

  async function handleTest() {
    if (!canTest || isTesting) return;

    const { channelId, content } = selectedNode.config;
    const destination = `${selectedNode.name} → channel ${channelId}`;
    setIsTesting(true);
    setTestFeedback(`Sending ${destination}…`);
    try {
      const messageId = await sendMessage(channelId, content);
      setTestFeedback(`${destination} · Sent. Message ID ${messageId}.`);
    } catch (error) {
      setTestFeedback(`${destination} · Send failed. ${error.message}`);
    } finally {
      setIsTesting(false);
    }
  }

  return (
    <main className="workflow-editor" aria-labelledby="workflow-title">
      <WorkflowToolbar name={name} onTest={handleTest} canTest={canTest} isTesting={isTesting}
        showLiveTest={legacyMessage} channelId={selectedNode?.config.channelId} feedback={testFeedback} />
      <div className="editor-workspace">
        <IntegrationPalette onAdd={addDiscordNode} />
        <WorkflowCanvas nodes={nodes} selectedId={selectedId} view={view} surfaceRef={surfaceRef} onAppend={appendAction}
          onSelect={setSelectedId} onAdd={addDiscordNode} onMove={moveNode} onViewChange={setView} />
        <NodeInspector node={selectedNode} onSave={saveNodeConfig} />
      </div>
    </main>
  );
}
