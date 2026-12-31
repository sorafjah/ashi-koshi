// 先生の一覧。file = model/{file}.glb、pre = 運動カードの絵 img/{pre}*.webp の頭、
// voice = 声（null は 設定で選ぶ お姉さんの声、'yamato' は男の人の声、'none' は声なしで吹き出し）、head・breath = 息づかいで動かす骨、hair = ゆれる髪
export const COACHES = {
  woman: { name: 'お姉さん', file: 'trainer', pre: '', voice: null, head: 'Head', breath: ['spine_03', 'neck_01'], hair: ['hair_01', 'hair_02', 'hair_03'] },
  parka: { name: 'パーカー', file: 'parka', pre: 'p_', voice: null, head: 'Head', breath: ['Chest', 'Neck'], hair: [] },
  jersey: { name: '青ジャージ', file: 'jersey', pre: 'j_', voice: 'yamato', head: 'Head', breath: ['Chest', 'Neck'], hair: [] },
  ojisan: { name: 'おじさん', file: 'ojisan', pre: 'o_', voice: 'none', head: 'head', breath: ['chest', 'neck'], hair: [] },
};
