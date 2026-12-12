import React, { useRef, useEffect, useCallback } from 'react';

interface DrawingCanvasProps {
  width: number;
  height: number;
  scale: number;
  strokeColor: string;
  strokeWidth: number;
  isActive: boolean;
  onDrawingComplete: (
    dataUrl: string,
    bounds: { x: number; y: number; width: number; height: number }
  ) => void;
}

const DrawingCanvas: React.FC<DrawingCanvasProps> = ({
  width,
  height,
  scale,
  strokeColor,
  strokeWidth,
  isActive,
  onDrawingComplete,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  // Bounding box du trait en cours, en pixels canvas (déjà scalés)
  const strokeBounds = useRef({ minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity });

  const trackPoint = useCallback((px: number, py: number) => {
    const b = strokeBounds.current;
    b.minX = Math.min(b.minX, px);
    b.minY = Math.min(b.minY, py);
    b.maxX = Math.max(b.maxX, px);
    b.maxY = Math.max(b.maxY, py);
  }, []);

  const getContext = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return canvas.getContext('2d');
  }, []);

  const getCanvasCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      return {
        x: (clientX - rect.left) / scale,
        y: (clientY - rect.top) / scale,
      };
    },
    [scale]
  );

  const startDrawing = useCallback(
    (clientX: number, clientY: number) => {
      if (!isActive) return;
      const ctx = getContext();
      if (!ctx) return;
      isDrawing.current = true;
      const { x, y } = getCanvasCoords(clientX, clientY);
      strokeBounds.current = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
      trackPoint(x * scale, y * scale);
      ctx.beginPath();
      ctx.moveTo(x * scale, y * scale);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    },
    [isActive, getContext, getCanvasCoords, scale, strokeColor, strokeWidth, trackPoint]
  );

  const draw = useCallback(
    (clientX: number, clientY: number) => {
      if (!isDrawing.current || !isActive) return;
      const ctx = getContext();
      if (!ctx) return;
      const { x, y } = getCanvasCoords(clientX, clientY);
      trackPoint(x * scale, y * scale);
      ctx.lineTo(x * scale, y * scale);
      ctx.stroke();
    },
    [isActive, getContext, getCanvasCoords, scale, trackPoint]
  );

  const stopDrawing = useCallback(() => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Recadre l'export à la bounding box du trait (+ marge pour l'épaisseur),
    // sinon l'annotation créée couvre toute la page et bloque les interactions.
    const b = strokeBounds.current;
    const pad = strokeWidth + 2;
    const x = Math.max(0, Math.floor(b.minX - pad));
    const y = Math.max(0, Math.floor(b.minY - pad));
    const width = Math.min(canvas.width, Math.ceil(b.maxX + pad)) - x;
    const height = Math.min(canvas.height, Math.ceil(b.maxY + pad)) - y;

    const ctx = canvas.getContext('2d');
    if (width > 0 && height > 0 && Number.isFinite(b.minX)) {
      const cropped = document.createElement('canvas');
      cropped.width = width;
      cropped.height = height;
      cropped.getContext('2d')!.drawImage(canvas, x, y, width, height, 0, 0, width, height);
      onDrawingComplete(cropped.toDataURL('image/png'), { x, y, width, height });
    }
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [onDrawingComplete, strokeWidth]);

  const handleMouseDown = useCallback(
    (e: MouseEvent) => {
      startDrawing(e.clientX, e.clientY);
    },
    [startDrawing]
  );

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      draw(e.clientX, e.clientY);
    },
    [draw]
  );

  const handleMouseUp = useCallback(() => {
    stopDrawing();
  }, [stopDrawing]);

  const handleTouchStart = useCallback(
    (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (touch) {
        startDrawing(touch.clientX, touch.clientY);
      }
    },
    [startDrawing]
  );

  const handleTouchMove = useCallback(
    (e: TouchEvent) => {
      e.preventDefault();
      const touch = e.touches[0];
      if (touch) {
        draw(touch.clientX, touch.clientY);
      }
    },
    [draw]
  );

  const handleTouchEnd = useCallback(
    (e: TouchEvent) => {
      e.preventDefault();
      stopDrawing();
    },
    [stopDrawing]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.addEventListener('mousedown', handleMouseDown);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('mouseleave', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: false });

    return () => {
      canvas.removeEventListener('mousedown', handleMouseDown);
      canvas.removeEventListener('mousemove', handleMouseMove);
      canvas.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('mouseleave', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchmove', handleTouchMove);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        pointerEvents: isActive ? 'auto' : 'none',
        cursor: isActive ? 'crosshair' : 'default',
        touchAction: 'none',
      }}
    />
  );
};

export default DrawingCanvas;
