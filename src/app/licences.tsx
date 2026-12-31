import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useT } from '../i18n';
import licences from '../licences.json';
import { IconButton, Txt } from '../ui/components';
import { useTheme } from '../ui/theme';

export default function Licences() {
  const t = useT();
  const theme = useTheme();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 8 }}>
        <IconButton icon="chevron-back" label={t('back')} onPress={() => router.back()} />
        <Txt display size={20}>
          {t('licences')}
        </Txt>
      </View>
      <FlatList
        data={licences}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={{ padding: 20, gap: 4 }}
        renderItem={({ item, index }) => (
          <Pressable onPress={() => setOpen(open === index ? null : index)} style={{ paddingVertical: 10 }}>
            <Txt bold>
              {item.name} {item.version}
            </Txt>
            <Txt size={12} muted>
              {item.licence}
            </Txt>
            {open === index && (
              <Txt size={12} muted>
                {item.text}
              </Txt>
            )}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}
