const CANVAS_CONTEXT_MENU_ITEMS = [
  {
    id: "select",
    label: "Select",
    targetKinds: ["component", "branch", "edge"],
  },
  {
    id: "toggle_lock",
    label: (contextMenu) =>
      contextMenu?.isLocked ? "Unlock position" : "Lock in place",
    targetKinds: ["component"],
  },
  {
    id: "rotate_bus",
    label: "Rotate 90 degrees",
    targetKinds: ["component"],
    hidden: (contextMenu) => contextMenu?.component !== "buses",
  },
  {
    id: "hide",
    label: "Hide",
    targetKinds: ["component", "branch", "edge", "selection"],
  },
  {
    id: "reset_edge_offset",
    label: "Reset edge offset",
    targetKinds: ["edge"],
    hidden: (contextMenu) => !Boolean(contextMenu?.hasEdgeOffset),
  },
  {
    id: "lock_selection",
    label: "Lock all",
    targetKinds: ["selection"],
  },
  {
    id: "mark_regions",
    label: "Mark regions",
    targetKinds: ["selection"],
  },
  {
    id: "rename_region",
    label: "Rename",
    targetKinds: ["region"],
  },
  {
    id: "open_region_color",
    label: "Colour",
    targetKinds: ["region"],
  },
  {
    id: "drag_region_marker",
    label: "Drag region marker",
    targetKinds: ["region"],
  },
  {
    id: "drag_region_with_components",
    label: "Drag region with components",
    targetKinds: ["region"],
  },
  {
    id: "resize_region_marker",
    label: "Resize",
    targetKinds: ["region"],
  },
  {
    id: "zoom_to_region",
    label: "Zoom to region",
    targetKinds: ["region"],
  },
  {
    id: "hide_region_summary",
    label: "Hide all",
    targetKinds: ["region"],
    hidden: (contextMenu) => Boolean(contextMenu?.isSummary),
  },
  {
    id: "unhide_region_summary",
    label: "Unhide everything",
    targetKinds: ["region"],
    hidden: (contextMenu) => !Boolean(contextMenu?.isSummary),
  },
  {
    id: "delete",
    label: "Delete",
    targetKinds: ["component", "branch", "edge", "region", "drawing"],
  },
];

function canvasContextMenuItemsForTarget(contextMenu) {
  if (!contextMenu?.targetKind) return [];
  return CANVAS_CONTEXT_MENU_ITEMS.filter((item) =>
    item.targetKinds.includes(contextMenu.targetKind) &&
    !(typeof item.hidden === "function" && item.hidden(contextMenu)),
  );
}

function canvasContextTargetLabel(contextMenu) {
  if (!contextMenu?.targetKind) return "";
  if (contextMenu.targetKind === "selection") return "Selection";
  if (contextMenu.targetKind === "region") return "Region";
  if (contextMenu.targetKind === "drawing") return "Drawing";
  if (contextMenu.targetKind === "edge") return "Edge";
  return contextMenu.targetKind === "branch" ? "Branch" : "Component";
}

function DrawingContextMenu({ contextMenu, onAction }) {
  const drawing = contextMenu?.drawing || {};
  const [draft, setDraft] = useStateReactFlowCanvas(drawing);

  useEffectReactFlowCanvas(() => setDraft(drawing), [contextMenu?.drawingId]);

  const updateDraft = (key, value) => {
    setDraft((current) => ({ ...current, [key]: value }));
  };
  return (
    <form
      className="canvas-drawing-editor"
      onSubmit={(event) => {
        event.preventDefault();
        onAction("update_drawing", {
          ...contextMenu,
          drawing: draft,
        });
      }}
    >
      {drawing.kind === "text" ? (
        <>
          <label>
            Text
            <textarea
              value={draft.text || ""}
              onChange={(event) => updateDraft("text", event.target.value)}
              autoFocus
            />
          </label>
          <label>
            Font size
            <input
              type="number"
              min="8"
              max="96"
              value={String(draft.font_size || 16)}
              onChange={(event) => updateDraft("font_size", Number(event.target.value))}
            />
          </label>
        </>
      ) : null}
      <label>
        Colour
        <input
          type="color"
          value={draft.color || "#2563eb"}
          onChange={(event) => updateDraft("color", event.target.value)}
        />
      </label>
      {drawing.kind !== "text" ? (
        <label>
          Shading
          <select
            value={String(draft.opacity ?? 1)}
            onChange={(event) => updateDraft("opacity", Number(event.target.value))}
          >
            <option value="0">None</option>
            <option value="0.2">Light</option>
            <option value="0.5">Medium</option>
            <option value="1">Solid</option>
          </select>
        </label>
      ) : null}
      {drawing.kind === "arrow" ? (
        <>
          <label>
            Arrow type
            <select
              value={draft.arrow_type || "end"}
              onChange={(event) => updateDraft("arrow_type", event.target.value)}
            >
              <option value="none">Line</option>
              <option value="start">Start</option>
              <option value="end">End</option>
              <option value="both">Both</option>
            </select>
          </label>
          <label>
            Line style
            <select
              value={draft.line_style || "solid"}
              onChange={(event) => updateDraft("line_style", event.target.value)}
            >
              <option value="solid">Solid</option>
              <option value="dashed">Dashed</option>
              <option value="dotted">Dotted</option>
            </select>
          </label>
        </>
      ) : null}
      <div className="canvas-drawing-editor-actions">
        <button type="submit" className="canvas-context-menu-item">Apply</button>
        <button
          type="button"
          className="canvas-context-menu-item"
          onClick={() => onAction("delete", contextMenu)}
        >
          Delete
        </button>
      </div>
    </form>
  );
}

function CanvasContextMenu({ contextMenu, onAction }) {
  if (!contextMenu) return null;
  const menuItems = canvasContextMenuItemsForTarget(contextMenu);
  if (!menuItems.length && contextMenu.mode !== "color") return null;

  return (
    <div
      className="canvas-context-menu"
      role="menu"
      aria-label={`${canvasContextTargetLabel(contextMenu)} actions`}
      style={{
        left: `${contextMenu.x}px`,
        top: `${contextMenu.y}px`,
      }}
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
    >
      <div className="canvas-context-menu-title">
        {contextMenu.mode === "color" ? "Region colour" : canvasContextTargetLabel(contextMenu)}
      </div>
      {contextMenu.component === "buses" && contextMenu.mode !== "color" ? (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px" }}>
          <button
            type="button"
            className="canvas-context-menu-item"
            aria-label="Shrink busbar by 4 pixels"
            title="Shrink busbar by 4 pixels"
            onClick={(event) => {
              event.stopPropagation();
              onAction("resize_bus", { ...contextMenu, busLengthDelta: -4 });
            }}
          >
            −
          </button>
          <button
            type="button"
            className="canvas-context-menu-item"
            aria-label="Grow busbar by 4 pixels"
            title="Grow busbar by 4 pixels"
            onClick={(event) => {
              event.stopPropagation();
              onAction("resize_bus", { ...contextMenu, busLengthDelta: 4 });
            }}
          >
            +
          </button>
        </div>
      ) : null}
      {contextMenu.targetKind === "drawing" ? (
        <DrawingContextMenu contextMenu={contextMenu} onAction={onAction} />
      ) : contextMenu.mode === "color" ? (
        <div className="canvas-region-color-menu" role="group" aria-label="Region colour presets">
          {REGION_COLOR_OPTIONS.map((option) => (
            <button
              key={option.color}
              type="button"
              className="canvas-region-color-option"
              aria-label={option.label}
              title={option.label}
              style={{ background: option.color }}
              data-selected={(contextMenu.regionColor || DEFAULT_REGION_COLOR) === option.color ? "true" : "false"}
              onClick={(event) => {
                event.stopPropagation();
                onAction("set_region_color", {
                  ...contextMenu,
                  regionColor: option.color,
                });
              }}
            />
          ))}
          <button
            type="button"
            className="canvas-context-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              onAction("show_region_menu", { ...contextMenu, mode: "" });
            }}
          >
            Back
          </button>
        </div>
      ) : (
        menuItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className="canvas-context-menu-item"
            role="menuitem"
            onClick={(event) => {
              event.stopPropagation();
              onAction(item.id, contextMenu);
            }}
          >
            {typeof item.label === "function" ? item.label(contextMenu) : item.label}
          </button>
        ))
      )}
    </div>
  );
}
