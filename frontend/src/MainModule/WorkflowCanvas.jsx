import { useRef, useState } from 'react';
import { CONNECTOR_LENGTH, fitNodes, MAX_ZOOM, MIN_ZOOM, NODE_HEIGHT, NODE_WIDTH, pointOnCanvas } from './canvasGeometry';
import { discordIntegration, getAction } from './discordIntegration';
import DiscordActionIcon from './DiscordActionIcon';
import DiscordActionPicker from './DiscordActionPicker';
import WorkflowIcon from './WorkflowIcon';

export default function WorkflowCanvas({ nodes, selectedId, enteringNodeId, view, targetZoom, surfaceRef,
  onSelect, onAdd, onAppend, onMove, onNodeEnterEnd, onViewChange, onAnimateView, onStopViewAnimation }) {
  const [picker, setPicker] = useState(null);
  const gestureRef = useRef(null);
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const source = nodesById.get(picker?.sourceId);

  function startGesture(event) {
    if (event.button !== 0 || !event.isPrimary || gestureRef.current || event.target.closest('.node-add')) return;
    onStopViewAnimation();
    const button = event.target.closest('[data-node-id]');
    const node = button && nodes.find((item) => item.id === button.dataset.nodeId);
    if (node) {
      onSelect(node.id);
      if (node.id === enteringNodeId) onNodeEnterEnd(node.id);
    }
    gestureRef.current = {
      pointerId: event.pointerId,
      clientX: event.clientX, clientY: event.clientY,
      view, node, moved: false,
    };
    (button ?? event.currentTarget).setPointerCapture(event.pointerId);
  }

  function moveGesture(event) {
    const drag = gestureRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const dx = event.clientX - drag.clientX;
    const dy = event.clientY - drag.clientY;
    if (!drag.moved && Math.hypot(dx, dy) < 3) return;
    drag.moved = true;
    const x = dx / drag.view.zoom;
    const y = dy / drag.view.zoom;
    if (drag.node) {
      onMove(drag.node.id, { x: drag.node.position.x + x, y: drag.node.position.y + y });
    } else {
      onViewChange({ ...drag.view, x: drag.view.x - x, y: drag.view.y - y });
    }
  }

  function endGesture(event) {
    const drag = gestureRef.current;
    if (drag?.pointerId !== event.pointerId) return;
    if (event.type === 'pointerup' && !drag.moved && !drag.node) onSelect(null);
    gestureRef.current = null;
  }

  function allowIntegrationDrop(event) {
    if (event.dataTransfer.types.includes(discordIntegration.dragType)) {
      event.preventDefault();
      event.dataTransfer.dropEffect = 'copy';
    }
  }

  function dropIntegration(event) {
    if (event.dataTransfer.getData(discordIntegration.dragType) !== discordIntegration.name) return;
    event.preventDefault();
    const bounds = surfaceRef.current.getBoundingClientRect();
    onAdd(pointOnCanvas(event.clientX, event.clientY, bounds, view));
  }

  function changeZoom(step) {
    if (gestureRef.current) return;
    onAnimateView((current) => ({
      ...current,
      zoom: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, current.zoom + step)),
    }));
  }

  function fitToView() {
    if (gestureRef.current) return;
    onAnimateView(fitNodes(nodes, surfaceRef.current.getBoundingClientRect()));
  }

  const offsetX = -view.x * view.zoom;
  const offsetY = -view.y * view.zoom;
  return (
    <section className="workflow-canvas" aria-label="Workflow canvas">
      <div ref={surfaceRef} className="canvas-surface"
        style={{
          backgroundSize: `${32 * view.zoom}px ${32 * view.zoom}px`,
          backgroundPosition: `calc(50% + ${offsetX}px) calc(50% + ${offsetY}px)`,
        }}
        onPointerDown={startGesture} onPointerMove={moveGesture} onPointerUp={endGesture}
        onPointerCancel={endGesture} onLostPointerCapture={endGesture}
        onDragOver={allowIntegrationDrop} onDrop={dropIntegration}>
        <div className="canvas-world" style={{
          transform: `translate(${offsetX}px, ${offsetY}px) scale(${view.zoom})`,
          '--node-width': `${NODE_WIDTH}px`, '--node-height': `${NODE_HEIGHT}px`,
          '--connector-width': `${CONNECTOR_LENGTH}px`,
        }}>
          <svg className="canvas-edges" width="1" height="1" aria-hidden="true">
            {nodes.map((node) => {
              const parent = nodesById.get(node.parentId);
              if (!parent) return null;
              const x1 = parent.position.x + NODE_WIDTH / 2 + CONNECTOR_LENGTH;
              const x2 = node.position.x - NODE_WIDTH / 2;
              const bend = Math.max(24, Math.abs(x2 - x1) / 2);
              return <path key={node.id} pathLength="1" data-entering={node.id === enteringNodeId ? '' : undefined}
                d={`M ${x1} ${parent.position.y} C ${x1 + bend} ${parent.position.y}, ${x2 - bend} ${node.position.y}, ${x2} ${node.position.y}`} />;
            })}
          </svg>
          {nodes.map((node) => {
            const action = getAction(node.config.action);
            const entrance = nodesById.has(node.parentId) ? 'connected' : 'standalone';
            return <div key={node.id} className="canvas-node-group" data-selected={node.id === selectedId}
              data-entering={node.id === enteringNodeId ? entrance : undefined}
              style={{ left: node.position.x, top: node.position.y }}
              onAnimationEnd={(event) => {
                if (event.target === event.currentTarget) onNodeEnterEnd(node.id);
              }}>
              <button id={`workflow-node-${node.id}`} type="button" className="workflow-node" data-node-id={node.id}
                aria-pressed={node.id === selectedId} onClick={() => onSelect(node.id)}>
                {action ? <DiscordActionIcon name={action.icon} size={28} /> : <WorkflowIcon name="discord" size={32} />}
                <span><strong>{node.name}</strong><small>{action ? 'Discord action' : node.kind === 'event' ? 'New message (Discord)' : node.config.action}</small></span>
              </button>
              <button type="button" className="node-add" aria-label={`Add Discord action after ${node.name}`}
                aria-haspopup="dialog" aria-expanded={source?.id === node.id}
                aria-controls={source?.id === node.id ? 'discord-action-picker' : undefined}
                onClick={(event) => {
                  onSelect(node.id);
                  setPicker(source?.id === node.id ? null : { sourceId: node.id, anchor: event.currentTarget });
                }}>
                <span className="node-arrow" aria-hidden="true" />
                <span className="node-plus"><WorkflowIcon name="plus" size={16} /></span>
              </button>
            </div>;
          })}
        </div>
      </div>
      {!nodes.length && <p className="canvas-empty">Add Discord to start your workflow.</p>}
      <div className="canvas-controls" role="group" aria-label="Canvas view">
        <button type="button" className="canvas-fit" aria-label="Fit workflow to view"
          disabled={!nodes.length} onClick={fitToView}>
          <WorkflowIcon name="fit" />
        </button>
        <div className="canvas-zoom">
          <button type="button" aria-label="Zoom out" disabled={targetZoom <= MIN_ZOOM} onClick={() => changeZoom(-0.25)}>
            <WorkflowIcon name="minus" />
          </button>
          <output aria-label="Zoom level">{Math.round(targetZoom * 100) || '<1'}%</output>
          <button type="button" aria-label="Zoom in" disabled={targetZoom >= MAX_ZOOM} onClick={() => changeZoom(0.25)}>
            <WorkflowIcon name="plus" />
          </button>
        </div>
      </div>
      {source && <DiscordActionPicker key={source.id} anchor={picker.anchor} view={view} position={source.position}
        onClose={() => setPicker(null)} onChoose={(action) => {
          const id = onAppend(source, action);
          setPicker(null);
          requestAnimationFrame(() => document.getElementById(`workflow-node-${id}`)?.focus({ preventScroll: true }));
        }} />}
    </section>
  );
}
