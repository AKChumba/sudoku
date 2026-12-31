import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../ads/AdBanner';
import { useT } from '../i18n';
import { DISPLAY_FONT, useTheme } from './theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];
export const Icon = Ionicons;

export function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, pressed && { opacity: 0.5 }]}>
      <Ionicons name={icon} size={24} color={theme.ink} />
    </Pressable>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'plain';
  icon?: IconName;
}) {
  const theme = useTheme();
  const colour = variant === 'primary' ? theme.onPrimary : theme.primary;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && { backgroundColor: theme.primary },
        variant === 'secondary' && { borderWidth: 1.5, borderColor: theme.primary },
        pressed && { opacity: 0.75 },
      ]}>
      {icon && <Ionicons name={icon} size={20} color={colour} />}
      <Text style={[styles.buttonText, { color: colour }]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const theme = useTheme();
  const style = [styles.card, { backgroundColor: theme.surface, borderColor: theme.line }];
  if (!onPress) return <View style={style}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [style, pressed && { opacity: 0.75 }]}>
      {children}
    </Pressable>
  );
}

export function Txt({
  children,
  size = 16,
  muted,
  display,
  bold,
  center,
  colour,
}: {
  children: ReactNode;
  size?: number;
  muted?: boolean;
  display?: boolean;
  bold?: boolean;
  center?: boolean;
  colour?: string;
}) {
  const theme = useTheme();
  return (
    <Text
      style={{
        fontSize: size,
        color: colour ?? (muted ? theme.muted : theme.ink),
        fontFamily: display ? DISPLAY_FONT : undefined,
        fontWeight: bold ? '700' : undefined,
        textAlign: center ? 'center' : undefined,
      }}>
      {children}
    </Text>
  );
}

/** A scrolling page with a title bar and, on menu screens, a banner below the content. */
export function Screen({ title, banner, children }: { title?: string; banner?: boolean; children: ReactNode }) {
  const theme = useTheme();
  const t = useT();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      {title && (
        <View style={styles.header}>
          <IconButton icon="chevron-back" label={t('back')} onPress={() => router.back()} />
          <Txt display size={22}>
            {title}
          </Txt>
          <View style={styles.iconButton} />
        </View>
      )}
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.column}>{children}</View>
      </ScrollView>
      {banner && <AdBanner />}
    </SafeAreaView>
  );
}

export function Dialog({
  visible,
  title,
  body,
  children,
  onDismiss,
}: {
  visible: boolean;
  title: string;
  body?: string;
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const theme = useTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss} statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={[styles.dialog, { backgroundColor: theme.surface }]}>
          <Txt display size={24} center>
            {title}
          </Txt>
          {body && (
            <Txt muted center>
              {body}
            </Txt>
          )}
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  iconButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  button: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 17, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  scroll: { flexGrow: 1, padding: 20, alignItems: 'center' },
  column: { width: '100%', maxWidth: 520, gap: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,14,18,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 24, gap: 14 },
});
