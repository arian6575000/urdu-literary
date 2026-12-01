import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View } from 'react-native';
import { clampPan, clampZoom, dist, mid, pinch, type Pt, type View as VP } from './viewport';

export interface ViewportApi { m: number; scale: number; toScreen: (cx: number, cy: number) => Pt; gesturing: boolean; reset: () => void; zoomBy: (k: number) => void }
interface Props {
  box: { w: number; h: number };
  /** Scale at which the whole card fits the viewport (design px -> screen px at zoom 1). */
  fit: number;
  /** Card size in design px. */
  design: { w: number; h: number };
  /** Changing this (e.g. the canvas ratio) resets the view to "fit". */
  resetKey?: string;
  /** Renders the card at the given on-screen scale (fit x zoom). Re-called only when the zoom is committed, never per frame. */
  children: (scale: number) => React.ReactNode;
  /** Screen-space overlay (floating toolbar...), not transformed. */
  overlay?: (api: ViewportApi) => React.ReactNode;
  onZoomChange?: (m: number) => void;
}
const ID: VP = { m: 1, x: 0, y: 0 };

/**
 * Pinch-to-zoom + two-finger pan around the card. While fingers are down only a cheap transform moves (no re-layout); when they lift
 * the zoom is committed and the card re-renders crisp at its new scale, so element handles and drag maths stay in real pixels.
 * One finger is left alone on purpose: it moves/selects elements.
 */
export function Viewport({ box, fit, design, resetKey, children, overlay, onZoomChange }: Props) {
  const [view, setView] = useState<VP>(ID);
  const [live, setLive] = useState<{ k: number; x: number; y: number } | null>(null);
  const L = useRef({ view, box, fit, design, origin: { x: 0, y: 0 } as Pt }); L.current = { ...L.current, view, box, fit, design };
  const host = useRef<React.ComponentRef<typeof View>>(null);
  const g = useRef<{ v: VP; mid: Pt; d: number } | null>(null);
  const liveRef = useRef<{ k: number; x: number; y: number } | null>(null);
  const onZ = useRef(onZoomChange); onZ.current = onZoomChange;

  useEffect(() => { setView(ID); setLive(null); }, [resetKey]);
  useEffect(() => { onZ.current?.(view.m); }, [view.m]);

  const touches = (e: any): Pt[] => (e.nativeEvent.touches ?? []).map((t: any) => ({ x: t.pageX, y: t.pageY }));
  const target = (ts: Pt[]) => { const s = g.current!; const c = L.current; return pinch(s, { mid: mid(ts[0], ts[1]), d: dist(ts[0], ts[1]) }, { x: c.origin.x + c.box.w / 2, y: c.origin.y + c.box.h / 2 }); };
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => false,
    onMoveShouldSetPanResponderCapture: (e) => (e.nativeEvent.touches?.length ?? 0) >= 2,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: (e) => {
      const ts = touches(e);
      host.current?.measure((_x: number, _y: number, _w: number, _h: number, px: number, py: number) => { L.current.origin = { x: px, y: py }; });
      if (ts.length >= 2) g.current = { v: L.current.view, mid: mid(ts[0], ts[1]), d: dist(ts[0], ts[1]) };
    },
    onPanResponderMove: (e) => {
      const ts = touches(e);
      if (ts.length < 2) return; // a lifted finger ends the gesture on release
      if (!g.current) g.current = { v: L.current.view, mid: mid(ts[0], ts[1]), d: dist(ts[0], ts[1]) };
      const t = target(ts); const c = L.current; const cur = c.view;
      const lv = { k: t.m / cur.m, x: t.x - cur.x, y: t.y - cur.y }; liveRef.current = lv; setLive(lv);
    },
    onPanResponderRelease: () => finish(), onPanResponderTerminate: () => finish(),
  })).current;
  function finish() {
    const c = L.current, lv = liveRef.current;
    if (g.current && lv) { // commit the last live transform
      const m = clampZoom(c.view.m * lv.k);
      setView(clampPan({ m, x: c.view.x + lv.x, y: c.view.y + lv.y }, { w: c.design.w * c.fit, h: c.design.h * c.fit }, c.box));
    }
    g.current = null; liveRef.current = null; setLive(null);
  }

  const scale = fit * view.m;
  const api = useMemo<ViewportApi>(() => ({
    m: view.m, scale, gesturing: !!live,
    toScreen: (cx, cy) => ({ x: box.w / 2 + view.x - (design.w * scale) / 2 + cx * scale, y: box.h / 2 + view.y - (design.h * scale) / 2 + cy * scale }),
    reset: () => setView(ID),
    zoomBy: (k) => setView((v) => { const m = clampZoom(v.m * k); return clampPan({ m, x: v.x * (m / v.m), y: v.y * (m / v.m) }, { w: design.w * fit, h: design.h * fit }, box); }),
  }), [view, scale, live, box, design, fit]);

  const t = live ?? { k: 1, x: 0, y: 0 };
  return (
    <View ref={host} {...responder.panHandlers} collapsable={false} style={{ flex: 1, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ transform: [{ translateX: view.x + t.x }, { translateY: view.y + t.y }, { scale: t.k }] }}>{children(scale)}</View>
      {overlay ? <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>{overlay(api)}</View> : null}
    </View>
  );
}
