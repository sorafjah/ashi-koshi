// ひざの まわりだけで曲がるように、もも と すね の重みの まざる幅を せまくする（パーカーの女性の 太いジーンズが ゴムのように しなるため）
// joints・weights は 頂点ごとに 4つずつの配列。upper・lower は 骨の番号の組 [[もも, すね], …]。weights を書きかえる
export function sharpenKnees(joints, weights, pairs, k = 2.4) {
  for (let i = 0; i < weights.length; i += 4) for (const [u, l] of pairs) {
    let a = 0, b = 0, iu = -1, il = -1;
    for (let j = 0; j < 4; j++) { if (joints[i + j] === u) { a += weights[i + j]; iu = j; } else if (joints[i + j] === l) { b += weights[i + j]; il = j; } }
    const sum = a + b; if (!(a > 0 && b > 0)) continue;
    let t = Math.max(0, Math.min(1, (b / sum - 0.5) * k + 0.5)); t = t * t * (3 - 2 * t) * 0.5 + t * 0.5;
    weights[i + iu] = sum * (1 - t); weights[i + il] = sum * t;
  }
}
