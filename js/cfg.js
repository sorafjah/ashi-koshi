// 調整値はここにまとめる
export const VERSION = '2026-12-29d';
export const CFG = {
  SAVE: true,                        // 続けた日を この端末の中に記録する（とふぃさん OK 2026-12-29）
  reps: [4, 6, 8, 10, 12, 14, 16, 20], sets: [1, 2, 3, 4, 5], rest: [10, 20, 30, 45, 60, 90, 120], hold: [10, 15, 20, 30, 45, 60],
  beat: { fast: 1.0, mid: 1.2, slow: 1.5 },   // 1カウントの秒数
  start: { reps: 8, sets: 2, rest: 30, hold: 20, tempo: 'mid', coach: 'woman', voice: 'oneesan', music: true, cool: true },
  gapBeats: 2,                       // 回と回の間（拍）
  vol: { voice: 1.0, music: 0.20, sfx: 0.35 },
  fov: 26, pixelRatio: 2,
};
