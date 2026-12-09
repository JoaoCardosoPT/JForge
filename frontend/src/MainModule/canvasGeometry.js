// Node positions and the view's center use workflow coordinates 
export const NODE_WIDTH = 252;
export const NODE_HEIGHT = 76;
export const CONNECTOR_LENGTH = 84;
export const MIN_ZOOM = 0.25;
export const MAX_ZOOM = 2;

export function pointOnCanvas(clientX, clientY, bounds, view) {
  return {
    x: view.x + (clientX - bounds.left - bounds.width / 2) / view.zoom,
    y: view.y + (clientY - bounds.top - bounds.height / 2) / view.zoom,
  };
}

export function nextNodePosition(nodes, view) {
  let x = view.x;
  const y = view.y;
  while (nodes.some(({ position }) =>
    Math.abs(position.x - x) < NODE_WIDTH + CONNECTOR_LENGTH + 20 && Math.abs(position.y - y) < NODE_HEIGHT + 16
  )) {
    x += NODE_WIDTH + CONNECTOR_LENGTH + 40;
  }
  return { x, y };
}

export function childPosition(nodes, source) {
  const x = source.position.x + NODE_WIDTH + CONNECTOR_LENGTH + 48;
  let y = source.position.y;
  while (nodes.some(({ position }) =>
    Math.abs(position.x - x) < NODE_WIDTH + CONNECTOR_LENGTH + 20 && Math.abs(position.y - y) < NODE_HEIGHT + 16
  )) {
    y += NODE_HEIGHT + 48;
  }
  return { x, y };
}

// Pan only as far as needed to expose the new node and its add button.
export function revealNode(position, view, bounds) {
  const halfWidth = bounds.width / (2 * view.zoom);
  const halfHeight = bounds.height / (2 * view.zoom);
  const margin = 12 / view.zoom;
  const minX = position.x + NODE_WIDTH / 2 + CONNECTOR_LENGTH + margin - halfWidth;
  const maxX = position.x - NODE_WIDTH / 2 - margin + halfWidth;
  return {
    ...view,
    x: Math.max(minX, Math.min(maxX, view.x)),
    y: Math.max(position.y + NODE_HEIGHT / 2 + margin - halfHeight,
      Math.min(position.y - NODE_HEIGHT / 2 - margin + halfHeight, view.y)),
  };
}

export function fitNodes(nodes, bounds) {
  if (!nodes.length) return { x: 0, y: 0, zoom: 1 };

  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const { position } of nodes) {
    left = Math.min(left, position.x - NODE_WIDTH / 2 - 13);
    right = Math.max(right, position.x + NODE_WIDTH / 2 + CONNECTOR_LENGTH);
    top = Math.min(top, position.y - NODE_HEIGHT / 2);
    bottom = Math.max(bottom, position.y + NODE_HEIGHT / 2);
  }

  // Keep the bottom controls clear of nodes, including on a short canvas.
  const padding = 24;
  const controls = Math.min(80, bounds.height / 3);
  const width = Math.max(1, bounds.width - 2 * padding);
  const height = Math.max(1, bounds.height - 2 * padding - controls);
  const zoom = Math.min(1, width / (right - left), height / (bottom - top));
  return { x: (left + right) / 2, y: (top + bottom) / 2 + controls / (2 * zoom), zoom };
}
