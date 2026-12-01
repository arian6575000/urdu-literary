import React from 'react';
import { View } from 'react-native';
import { IconButton } from '../../components/design-system';
import { useTheme } from '../../hooks/useTheme';
import { ST } from './studio/strings';
import { boundsOf } from './arrange';
import { toolbarSpot } from './viewport';
import type { ViewportApi } from './Viewport';
import type { CardStore } from './store';
import type { DesignElement } from './elements';

export const TOOLBAR = { w: 6 * 44 + 16, h: 52 };

/** Quick actions floating next to the selected element (Canva / Figma style): no panel round-trip for the common things. */
export function FloatingToolbar({ el, api, box, store, onEdit, onRemoved }: { el: DesignElement; api: ViewportApi; box: { w: number; h: number }; store: CardStore; onEdit: () => void; onRemoved: () => void }) {
  const { c } = useTheme();
  const b = boundsOf(el); const p = api.toScreen(b.x, b.y);
  const spot = toolbarSpot({ x: p.x, y: p.y, w: b.w * api.scale, h: b.h * api.scale }, TOOLBAR, box);
  const s = store.getState();
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: spot.x, top: spot.y, width: TOOLBAR.w, height: TOOLBAR.h, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: 26, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, shadowColor: '#000', shadowOpacity: 0.22, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 8 }}>
      <IconButton icon="options-outline" label={ST.sec.transform} onPress={onEdit} />
      <IconButton icon="copy-outline" label={ST.act.duplicate} onPress={() => { s.duplicateElement(el.id); }} />
      <IconButton icon={el.locked ? 'lock-closed' : 'lock-open-outline'} active={el.locked} label={el.locked ? ST.act.unlock : ST.act.lock} onPress={() => s.patchElement(el.id, { locked: !el.locked })} />
      <IconButton icon="arrow-up-circle-outline" label={ST.act.front} onPress={() => s.reorderElement(el.id, 'front')} />
      <IconButton icon="arrow-down-circle-outline" label={ST.act.back} onPress={() => s.reorderElement(el.id, 'back')} />
      <IconButton icon="trash-outline" color={c.danger} disabled={el.locked} label={ST.act.delete} onPress={() => { s.removeElement(el.id); onRemoved(); }} />
    </View>
  );
}
