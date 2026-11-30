import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Muted, Row, Sheet, UText } from '../../components/design-system';
import { useTheme } from '../../hooks/useTheme';
import { confirmDialog, toast } from '../../stores/ui';
import { urduDigits, excerpt } from '../../utils/text';
import { readVersions } from '../../services/cardVersions';
import { ageOf, VT, type Version } from './versions';
import { BASE_DESIGN } from './templates';
import type { CardStore } from './store';

/** Lists the snapshots kept at each save; tapping one restores it as a single undoable step. */
export function VersionsSheet({ visible, onClose, id, store }: { visible: boolean; onClose: () => void; id: string; store: CardStore }) {
  const { c } = useTheme();
  const [list, setList] = useState<Version[] | null>(null);
  useEffect(() => { if (visible) { setList(null); readVersions(id).then(setList); } }, [visible, id]);
  const label = (at: number) => { const a = ageOf(at, Date.now()); return a.unit === 'now' ? VT.now : `${urduDigits(a.n)} ${VT[a.unit]}`; };
  const restore = async (v: Version) => {
    if (!(await confirmDialog(VT.ask, { okLabel: VT.restore }))) return;
    store.getState().setDesign({ ...BASE_DESIGN, ...v.design }); onClose(); toast(VT.done, 'ok');
  };
  return (
    <Sheet visible={visible} onClose={onClose} title={VT.title}>
      {list === null ? null : list.length === 0 ? <Muted center>{VT.empty}</Muted> : (
        <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 8 }}>
          {list.map((v) => (
            <Pressable key={v.at} accessibilityRole="button" accessibilityLabel={`${VT.restore} ${label(v.at)}`} onPress={() => restore(v)} style={({ pressed }) => ({ borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.surface, padding: 12, gap: 4, opacity: pressed ? 0.7 : 1 })}>
              <Row gap={8} style={{ justifyContent: 'space-between' }}>
                <UText size={13} color={c.primary} spacing={1.5}>{label(v.at)}</UText>
                <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: v.design.bg.kind === 'solid' ? v.design.bg.color : v.design.bg.from, borderWidth: 1, borderColor: c.line }} />
              </Row>
              <UText size={15} lines={2} spacing={1.6}>{excerpt(v.design.text, 60) || v.design.title}</UText>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </Sheet>
  );
}
