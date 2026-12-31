import { View } from 'react-native';

import { useT, type Key } from '../i18n';
import { Card, Screen, Txt } from '../ui/components';
import { useTheme } from '../ui/theme';

const RULES: Key[] = ['rule1', 'rule2', 'rule3', 'rule4', 'rule5'];

export default function HowTo() {
  const t = useT();
  const theme = useTheme();
  return (
    <Screen title={t('howTo')}>
      {RULES.map((rule, i) => (
        <Card key={rule}>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            <Txt display size={28} colour={theme.accent}>
              {i + 1}
            </Txt>
            <View style={{ flex: 1 }}>
              <Txt>{t(rule)}</Txt>
            </View>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
