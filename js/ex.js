// 運動の一覧。clip = 動き、alt = 左右こうご、swap = 半分で足を入れかえ、up = 上げてから下げる、hold = 同じ姿勢でがまん
// 左右は「鏡のように、画面と同じ側」で言う（トレーナーの左足 = 見ている人の右足）
// view = いちばん見やすい角度（0 正面、90 横）、box = 画面に入れる広さ（中心 x,y,z と 幅・高さ・奥行き）
export const EX = [
  { id: 'wide', name: 'ワイドスクワット', part: '内もも・おしり', clip: ['WideSquat'], view: 12, box: [0, 0.83, 0, 1.15, 1.72, 0.6], reach: 0.15 },
  { id: 'split', name: 'スプリットスクワット', part: '太もも・おしり', clip: ['SplitSquat', 'SplitSquat_R'], swap: true, side: ['右足が前', '左足が前'], view: 52, box: [0, 0.83, 0, 0.8, 1.72, 1.1] },
  { id: 'back', name: 'バックランジ', part: '太もも・おしり', clip: ['BackLunge', 'BackLunge_R'], alt: true, side: ['右足を後ろへ', '左足を後ろへ'], view: 55, box: [0, 0.83, -0.27, 0.8, 1.72, 1.15] },
  { id: 'side', name: 'サイドランジ', part: 'おしり・内もも', clip: ['SideLunge', 'SideLunge_R'], alt: true, side: ['右足を横へ', '左足を横へ'], view: 0, box: [0, 0.83, 0, 1.98, 1.72, 0.6] },
  { id: 'hip', name: 'ヒップリフト', part: 'おしり・ももの後ろ', clip: ['HipLift'], up: true, lie: true, view: 68, elev: 9, box: [0, 0.3, -0.1, 0.9, 0.9, 1.75] },
  { id: 'calf', name: 'カーフレイズ', part: 'ふくらはぎ', clip: ['CalfRaise'], up: true, view: 62, box: [0, 0.86, 0, 0.8, 1.8, 0.6] },
  { id: 'wall', name: 'ウォールシット', part: '太もも', clip: ['WallSit'], hold: true, wall: true, view: 55, box: [0, 0.83, 0.2, 0.8, 1.72, 0.95] },
];
export const byId = (id) => EX.find((e) => e.id === id);
