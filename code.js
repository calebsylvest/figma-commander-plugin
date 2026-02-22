// code.js

figma.showUI(__html__, {
  width: 260,
  height: 480,
  title: 'Commander',
  themeColors: true
});

// Notify UI of selection changes
figma.on('selectionchange', () => {
  const info = getSelectionInfo();
  figma.ui.postMessage({ type: 'selection-changed', selection: info });
});

// Initial selection state
figma.ui.postMessage({ type: 'selection-changed', selection: getSelectionInfo() });

// ─── Message handler ─────────────────────────────────────────────────────────

figma.ui.onmessage = async (msg) => {
  if (msg.type === 'execute') {
    const result = await executeCommand(msg.parsed, msg.raw);
    figma.ui.postMessage({ type: 'command-result', success: result.success, message: result.message, raw: msg.raw });
  }
};

// ─── Selection info ───────────────────────────────────────────────────────────

function getSelectionInfo() {
  const sel = figma.currentPage.selection;
  if (sel.length === 0) return 'No selection';
  if (sel.length === 1) return `${sel[0].name} (${sel[0].type.toLowerCase()})`;
  return `${sel.length} nodes selected`;
}

// ─── Command executor ─────────────────────────────────────────────────────────

async function executeCommand(parsed, raw) {
  const selection = figma.currentPage.selection;

  if (selection.length === 0) {
    return { success: false, message: 'Nothing selected' };
  }

  try {
    switch (parsed.command) {
      case 'gap':
        return applyToAll(selection, node => setGap(node, parsed.value));

      case 'padding':
        return applyToAll(selection, node => setPadding(node, parsed.top, parsed.right, parsed.bottom, parsed.left));

      case 'padding-side':
        return applyToAll(selection, node => setPaddingSide(node, parsed.side, parsed.value));

      case 'direction':
        return applyToAll(selection, node => setDirection(node, parsed.value));

      case 'auto-layout':
        return applyToAll(selection, node => applyAutoLayout(node));

      case 'width':
        return applyToAll(selection, node => setSize(node, 'width', parsed.value, parsed.sizing));

      case 'height':
        return applyToAll(selection, node => setSize(node, 'height', parsed.value, parsed.sizing));

      case 'font-size':
        return await applyToAllAsync(selection, node => setFontSize(node, parsed.value));

      case 'font-weight':
        return await applyToAllAsync(selection, node => setFontWeight(node, parsed.value));

      case 'line-height':
        return await applyToAllAsync(selection, node => setLineHeight(node, parsed.value));

      case 'letter-spacing':
        return await applyToAllAsync(selection, node => setLetterSpacing(node, parsed.value));

      case 'opacity':
        return applyToAll(selection, node => setOpacity(node, parsed.value));

      case 'radius':
        return applyToAll(selection, node => setRadius(node, parsed.value));

      default:
        return { success: false, message: `Unknown command: ${parsed.command}` };
    }
  } catch (err) {
    return { success: false, message: err.message };
  }
}

// ─── Apply helpers ────────────────────────────────────────────────────────────

function applyToAll(nodes, fn) {
  let applied = 0;
  let errors = [];

  for (const node of nodes) {
    const result = fn(node);
    if (result.success) applied++;
    else errors.push(result.message);
  }

  if (applied === 0 && errors.length > 0) {
    return { success: false, message: errors[0] };
  }

  const noun = nodes.length === 1 ? 'node' : 'nodes';
  return { success: true, message: `Applied to ${applied}/${nodes.length} ${noun}` };
}

async function applyToAllAsync(nodes, fn) {
  let applied = 0;
  let errors = [];

  for (const node of nodes) {
    const result = await fn(node);
    if (result.success) applied++;
    else errors.push(result.message);
  }

  if (applied === 0 && errors.length > 0) {
    return { success: false, message: errors[0] };
  }

  return { success: true, message: `Applied to ${applied}/${nodes.length} node${nodes.length !== 1 ? 's' : ''}` };
}

// ─── Individual command implementations ───────────────────────────────────────

function requiresAutoLayout(node) {
  return node.type === 'FRAME' || node.type === 'COMPONENT' || node.type === 'INSTANCE';
}

function setGap(node, value) {
  if (value === null || value === undefined) return { success: false, message: 'Missing value' };
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support gap` };
  if (node.layoutMode === 'NONE') return { success: false, message: `${node.name} needs auto layout first (try: auto-layout)` };
  node.itemSpacing = value;
  return { success: true };
}

function setPadding(node, top, right, bottom, left) {
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support padding` };
  if (node.layoutMode === 'NONE') return { success: false, message: `${node.name} needs auto layout first` };
  if (top !== null) node.paddingTop = top;
  if (right !== null) node.paddingRight = right;
  if (bottom !== null) node.paddingBottom = bottom;
  if (left !== null) node.paddingLeft = left;
  return { success: true };
}

function setPaddingSide(node, side, value) {
  if (value === null) return { success: false, message: 'Missing value' };
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support padding` };
  if (node.layoutMode === 'NONE') return { success: false, message: `${node.name} needs auto layout first` };
  const propMap = { top: 'paddingTop', right: 'paddingRight', bottom: 'paddingBottom', left: 'paddingLeft' };
  node[propMap[side]] = value;
  return { success: true };
}

function setDirection(node, value) {
  if (!requiresAutoLayout(node)) return { success: false, message: `${node.type} doesn't support direction` };
  node.layoutMode = value; // 'HORIZONTAL' | 'VERTICAL'
  return { success: true };
}

function applyAutoLayout(node) {
  if (!requiresAutoLayout(node)) return { success: false, message: `Cannot apply auto layout to ${node.type}` };
  if (node.layoutMode !== 'NONE') return { success: true }; // already has it
  node.layoutMode = 'HORIZONTAL';
  return { success: true };
}

function setSize(node, dimension, value, sizing) {
  if ('layoutSizingHorizontal' in node && sizing) {
    // Use layout sizing for auto layout children
    if (dimension === 'width') {
      node.layoutSizingHorizontal = sizing; // 'FILL' | 'HUG' | 'FIXED'
    } else {
      node.layoutSizingVertical = sizing;
    }
    return { success: true };
  }

  if (value === null || value === undefined) return { success: false, message: 'Missing value' };

  if (dimension === 'width') {
    node.resize(value, node.height);
  } else {
    node.resize(node.width, value);
  }
  return { success: true };
}

async function setFontSize(node, value) {
  if (value === null) return { success: false, message: 'Missing value' };

  // Find text nodes (direct or nested)
  const textNodes = findTextNodes(node);
  if (textNodes.length === 0) return { success: false, message: 'No text layers in selection' };

  for (const textNode of textNodes) {
    await figma.loadFontAsync(textNode.fontName);
    textNode.fontSize = value;
  }
  return { success: true };
}

async function setFontWeight(node, value) {
  if (!value) return { success: false, message: 'Unknown weight' };

  const textNodes = findTextNodes(node);
  if (textNodes.length === 0) return { success: false, message: 'No text layers in selection' };

  for (const textNode of textNodes) {
    const currentFont = textNode.fontName;
    if (typeof currentFont === 'symbol') continue; // mixed fonts — skip
    await figma.loadFontAsync({ family: currentFont.family, style: value });
    textNode.fontName = { family: currentFont.family, style: value };
  }
  return { success: true };
}

async function setLineHeight(node, value) {
  if (value === null) return { success: false, message: 'Missing value' };
  const textNodes = findTextNodes(node);
  for (const t of textNodes) {
    await figma.loadFontAsync(t.fontName);
    t.lineHeight = { value, unit: value < 5 ? 'PERCENT' : 'PIXELS' };
  }
  return textNodes.length > 0 ? { success: true } : { success: false, message: 'No text layers' };
}

async function setLetterSpacing(node, value) {
  if (value === null) return { success: false, message: 'Missing value' };
  const textNodes = findTextNodes(node);
  for (const t of textNodes) {
    await figma.loadFontAsync(t.fontName);
    t.letterSpacing = { value, unit: 'PIXELS' };
  }
  return textNodes.length > 0 ? { success: true } : { success: false, message: 'No text layers' };
}

function setOpacity(node, value) {
  if (value === null || value === undefined) return { success: false, message: 'Missing value' };
  node.opacity = Math.max(0, Math.min(100, value)) / 100;
  return { success: true };
}

function setRadius(node, value) {
  if (value === null || value === undefined) return { success: false, message: 'Missing value' };
  if (!('cornerRadius' in node)) return { success: false, message: `${node.type} doesn't support corner radius` };
  node.cornerRadius = value;
  return { success: true };
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function findTextNodes(node) {
  if (node.type === 'TEXT') return [node];
  if ('children' in node) {
    return node.children.flatMap(findTextNodes);
  }
  return [];
}
