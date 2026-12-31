import Ionicons from '@expo/vector-icons/Ionicons';
import { router, usePathname } from 'expo-router';
import type { ComponentProps, ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdBanner } from '../ads/AdBanner';
import { useT, type Key } from '../i18n';
import { FONT, useTheme } from './theme';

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
        fontFamily: display ? FONT.bold : bold ? FONT.semi : FONT.regular,
        textAlign: center ? 'center' : undefined,
      }}>
      {children}
    </Text>
  );
}

/** A panel that slides up from the bottom. */
export function Sheet({
  visible,
  title,
  children,
  onDismiss,
}: {
  visible: boolean;
  title: string;
  children: ReactNode;
  onDismiss: () => void;
}) {
  const theme = useTheme();
  const t = useT();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onDismiss} statusBarTranslucent>
      <View style={styles.sheetBackdrop}>
        <Pressable style={{ flex: 1 }} onPress={onDismiss} accessibilityLabel={t('cancel')} />
        <SafeAreaView edges={['bottom']} style={[styles.sheet, { backgroundColor: theme.surface }]}>
          <View style={[styles.grabber, { backgroundColor: theme.line }]} />
          <Txt display size={22} center>
            {title}
          </Txt>
          <ScrollView>{children}</ScrollView>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/** A tappable list line with a leading icon, as used in Settings and the new game sheet. */
export function Row({
  icon,
  label,
  onPress,
  right,
}: {
  icon: ReactNode;
  label: string;
  onPress?: () => void;
  right?: ReactNode;
}) {
  const theme = useTheme();
  const content = (
    <>
      {icon}
      <View style={{ flex: 1 }}>
        <Txt size={17}>{label}</Txt>
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={20} color={theme.muted} />)}
    </>
  );
  const style = [styles.listRow, { borderColor: theme.line }];
  if (!onPress) return <View style={style}>{content}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [style, pressed && { opacity: 0.5 }]}>
      {content}
    </Pressable>
  );
}

const TABS = [
  { href: '/', label: 'tabHome', icon: 'home' },
  { href: '/daily', label: 'tabDaily', icon: 'calendar' },
  { href: '/stats', label: 'stats', icon: 'stats-chart' },
] as const;

function TabBar() {
  const theme = useTheme();
  const t = useT();
  const path = usePathname();
  return (
    <View style={[styles.tabs, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      {TABS.map(({ href, label, icon }) => {
        const active = path === href;
        const colour = active ? theme.primary : theme.muted;
        return (
          <Pressable
            key={href}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            style={styles.tab}
            onPress={() => {
              if (active) return;
              if (href === '/') router.dismissTo('/');
              else if (path === '/') router.push(href);
              else router.replace(href);
            }}>
            <Ionicons name={active ? icon : `${icon}-outline`} size={24} color={colour} />
            <Text style={{ fontSize: 12, fontFamily: active ? FONT.semi : FONT.regular, color: colour }}>{t(label as Key)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * A scrolling page with a title bar. The banner sits at the top so that it is
 * never next to the tab bar, where it would invite accidental taps.
 */
export function Screen({
  title,
  banner,
  tabs,
  children,
}: {
  title?: string;
  banner?: boolean;
  tabs?: boolean;
  children: ReactNode;
}) {
  const theme = useTheme();
  const t = useT();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      {banner && <AdBanner />}
      {title !== undefined && (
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
      {tabs && <TabBar />}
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
    borderRadius: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 17, fontFamily: FONT.semi, flexShrink: 1, textAlign: 'center' },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, gap: 8 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8 },
  scroll: { flexGrow: 1, padding: 20, alignItems: 'center' },
  column: { flexGrow: 1, width: '100%', maxWidth: 520, gap: 14 },
  backdrop: { flex: 1, backgroundColor: 'rgba(8,14,18,0.6)', alignItems: 'center', justifyContent: 'center', padding: 24 },
  dialog: { width: '100%', maxWidth: 380, borderRadius: 24, padding: 24, gap: 14 },
  sheetBackdrop: { flex: 1, backgroundColor: 'rgba(8,14,18,0.55)' },
  sheet: { maxHeight: '85%', borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, gap: 8 },
  grabber: { alignSelf: 'center', width: 44, height: 5, borderRadius: 3 },
  listRow: { minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  tabs: { flexDirection: 'row', borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, paddingBottom: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 2 },
});
