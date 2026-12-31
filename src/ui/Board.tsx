import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { arePeers, DIGITS, findConflicts, type Pos } from '../game/engine';
import { isGiven, type Game } from '../game/session';
import type { Settings } from '../state/store';
import { FONT, useTheme } from './theme';

const BOXES = [0, 1, 2];

function BoardView({
  game,
  selected,
  settings,
  size,
  onSelect,
}: {
  game: Game;
  selected: Pos | null;
  settings: Settings;
  size: number;
  onSelect: (pos: Pos) => void;
}) {
  const theme = useTheme();
  const cell = (size - 8) / 9; // 2px border each side plus two 2px box gaps
  const conflicts = settings.highlightConflicts ? findConflicts(game.board) : new Set<number>();
  const selectedValue = selected ? game.board[selected.row][selected.col] : null;

  const renderCell = (row: number, col: number) => {
    const value = game.board[row][col];
    const given = isGiven(game, { row, col });
    const isSelected = selected?.row === row && selected.col === col;
    const wrong = settings.autoCheck && value !== null && value !== game.solution[row][col];
    const conflict = conflicts.has(row * 9 + col);

    let background = theme.surface;
    if (selected && settings.highlightAreas && arePeers(selected, { row, col })) background = theme.peer;
    if (settings.highlightSame && value !== null && value === selectedValue) background = theme.same;
    if (conflict) background = theme.conflict;
    if (isSelected) background = theme.selected;

    const notes = game.notes[row][col];
    return (
      <Pressable
        key={col}
        onPress={() => onSelect({ row, col })}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={`${row + 1}, ${col + 1}: ${value ?? notes.join(' ')}`}
        style={[
          styles.cell,
          { width: cell, height: cell, backgroundColor: background, borderColor: theme.line },
          col % 3 !== 0 && styles.left,
          row % 3 !== 0 && styles.top,
        ]}>
        {value !== null ? (
          <Text
            allowFontScaling={false}
            style={{
              fontSize: cell * 0.62,
              fontFamily: given ? FONT.semi : FONT.regular,
              color: wrong ? theme.danger : given ? theme.ink : theme.primary,
              // Errors are also underlined, so they do not rely on colour alone.
              textDecorationLine: wrong ? 'underline' : 'none',
            }}>
            {value}
          </Text>
        ) : (
          notes.length > 0 && (
            <View style={styles.notes}>
              {DIGITS.map((d) => (
                <Text
                  key={d}
                  allowFontScaling={false}
                  style={{
                    width: '33.33%',
                    height: '33.33%',
                    textAlign: 'center',
                    includeFontPadding: false,
                    fontSize: cell * 0.23,
                    lineHeight: cell * 0.31,
                    color: d === selectedValue ? theme.ink : theme.muted,
                    fontFamily: d === selectedValue ? FONT.bold : FONT.regular,
                  }}>
                  {notes.includes(d) ? d : ''}
                </Text>
              ))}
            </View>
          )
        )}
      </Pressable>
    );
  };

  return (
    <View style={[styles.board, { width: size, height: size, backgroundColor: theme.boxLine, borderColor: theme.boxLine }]}>
      {BOXES.map((band) => (
        <View key={band} style={[styles.band, band > 0 && styles.bandGap]}>
          {BOXES.map((r) => (
            <View key={r} style={styles.row}>
              {DIGITS.map((_, col) => (
                <View key={col} style={col % 3 === 0 && col > 0 ? styles.boxGap : undefined}>
                  {renderCell(band * 3 + r, col)}
                </View>
              ))}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

// The clock changes `game` every second; only redraw when the grid itself changes.
export const Board = memo(
  BoardView,
  (a, b) =>
    a.game.board === b.game.board &&
    a.game.notes === b.game.notes &&
    a.game.puzzle === b.game.puzzle &&
    a.selected === b.selected &&
    a.settings === b.settings &&
    a.size === b.size,
);

const styles = StyleSheet.create({
  board: { borderWidth: 2, borderRadius: 16, overflow: 'hidden' },
  band: { flex: 1 },
  bandGap: { borderTopWidth: 2, borderColor: 'transparent' },
  row: { flex: 1, flexDirection: 'row' },
  boxGap: { marginLeft: 2 },
  cell: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  left: { borderLeftWidth: StyleSheet.hairlineWidth },
  top: { borderTopWidth: StyleSheet.hairlineWidth },
  notes: { width: '100%', height: '100%', flexDirection: 'row', flexWrap: 'wrap', padding: 1 },
});
