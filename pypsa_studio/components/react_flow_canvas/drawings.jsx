function drawingDashArray(lineStyle) {
  if (lineStyle === "dashed") return "10 7";
  if (lineStyle === "dotted") return "2 6";
  return undefined;
}

function drawingRgba(color, opacity) {
  const match = String(color || "").match(/^#([0-9a-f]{6})$/i);
  if (!match) return `rgba(37, 99, 235, ${opacity})`;
  const value = Number.parseInt(match[1], 16);
  return `rgba(${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}, ${opacity})`;
}

function DrawingElement({
  drawing,
  selected,
  onMouseDown,
  onResizeMouseDown,
  onEndpointMouseDown,
  onContextMenu,
}) {
  const flowWidth = Math.max(24, Number(drawing.width || 160));
  const flowHeight = Math.max(20, Number(drawing.height || 40));
  const rect = drawing.rect || drawing;
  const width = Math.max(1, Number(rect.width || flowWidth));
  const height = Math.max(1, Number(rect.height || flowHeight));
  const scale = width / flowWidth;
  const color = drawing.color || "#2563eb";
  const opacity = Math.max(0, Math.min(1, Number(drawing.opacity ?? 1)));
  const commonProps = {
    className: "canvas-drawing",
    "data-kind": drawing.kind,
    "data-selected": selected ? "true" : "false",
    onMouseDown: (event) => onMouseDown(event, drawing),
    onContextMenu: (event) => onContextMenu(event, drawing),
    style: {
      left: `${Number(rect.x || 0)}px`,
      top: `${Number(rect.y || 0)}px`,
      width: `${width}px`,
      height: `${height}px`,
    },
  };

  if (drawing.kind === "text") {
    return (
      <div
        {...commonProps}
        role="button"
        tabIndex={0}
        style={{
          ...commonProps.style,
          color,
          fontSize: `${Number(drawing.font_size || 16) * scale}px`,
        }}
      >
        {drawing.text || "Text"}
        {selected ? (
          <button
            type="button"
            className="canvas-drawing-resize-handle"
            aria-label="Resize text box"
            onMouseDown={(event) => onResizeMouseDown(event, drawing)}
          />
        ) : null}
      </div>
    );
  }

  if (drawing.kind === "rectangle") {
    return (
      <div
        {...commonProps}
        role="button"
        tabIndex={0}
        style={{
          ...commonProps.style,
          borderColor: color,
          background: drawingRgba(color, opacity),
        }}
      >
        {selected ? (
          <button
            type="button"
            className="canvas-drawing-resize-handle"
            aria-label="Resize rectangle"
            onMouseDown={(event) => onResizeMouseDown(event, drawing)}
          />
        ) : null}
      </div>
    );
  }

  const markerId = `drawing-arrow-${drawing.id}`;
  const arrowType = drawing.arrow_type || "end";
  const points = drawing.screenPoints || {
    x1: 8,
    y1: height / 2,
    x2: width - 8,
    y2: height / 2,
  };
  return (
    <svg
      {...commonProps}
      role="button"
      tabIndex={0}
      aria-label="Arrow drawing"
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
    >
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M 0 0 L 10 5 L 0 10 z" fill={color} opacity={opacity} />
        </marker>
      </defs>
      <line
        x1={points.x1}
        y1={points.y1}
        x2={points.x2}
        y2={points.y2}
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={drawingDashArray(drawing.line_style)}
        opacity={opacity}
        markerStart={arrowType === "start" || arrowType === "both" ? `url(#${markerId})` : undefined}
        markerEnd={arrowType === "end" || arrowType === "both" ? `url(#${markerId})` : undefined}
      />
      {selected ? (
        <>
          <circle
            className="canvas-arrow-endpoint-handle"
            cx={points.x1}
            cy={points.y1}
            r="6"
            onMouseDown={(event) => onEndpointMouseDown(event, drawing, 1)}
          />
          <circle
            className="canvas-arrow-endpoint-handle"
            cx={points.x2}
            cy={points.y2}
            r="6"
            onMouseDown={(event) => onEndpointMouseDown(event, drawing, 2)}
          />
        </>
      ) : null}
    </svg>
  );
}

function DrawingLayer({
  drawings,
  selectedDrawingId,
  onMouseDown,
  onResizeMouseDown,
  onEndpointMouseDown,
  onContextMenu,
}) {
  return (
    <div className="canvas-drawing-layer">
      {(drawings || []).map((drawing) => (
        <DrawingElement
          key={drawing.id}
          drawing={drawing}
          selected={selectedDrawingId === drawing.id}
          onMouseDown={onMouseDown}
          onResizeMouseDown={onResizeMouseDown}
          onEndpointMouseDown={onEndpointMouseDown}
          onContextMenu={onContextMenu}
        />
      ))}
    </div>
  );
}
