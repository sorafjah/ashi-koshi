# 筋トレしよう

https://sorafjah.github.io/ashi-koshi/

3Dのトレーナーの お手本と声に合わせて、足腰をきたえるアプリ。先生は お姉さんか 黒スーツのおじさん（声はなく、吹き出しで話す）。手は素手（`tools/bare_hands.py`）。先生は設定で切りかえる。

- 運動：ワイドスクワット、スプリットスクワット、バックランジ、サイドランジ、ヒップリフト、カーフレイズ、ウォールシット
- `js/cfg.js` 調整値、`js/ex.js` 運動の一覧、`js/lines.js` 声の言葉、`js/plan.js` 声と動きの予定表、`js/stage.js` 3D
- `model/trainer.glb` は [threejs](https://github.com/sorafjah/threejs) の trainer.glb に、`tools/moves.js` で作った動きを足したもの。運動の動きは「時刻 = 深さ 0〜1」
- `model/ojisan.glb` は [black-suits](https://github.com/sorafjah/black-suits) の man.glb（`tools/man_base.glb`）に、トレーナーの動きを `tools/retarget.js` で写したもの（`tools/bake_ojisan.mjs`）
- `voice/yamato.*` は いまは使っていない
- `voice/` は chibi-tts で作った声。言葉を変えたら `tools/voice.mjs` → `tools/pack.mjs` で作り直す

- 続けた日の記録は localStorage（キー `ashikoshi`）。端末の中だけに残り、どこにも送らない。`CFG.SAVE` で切れる

## クレジット
- 声：chibi-tts / chibi-runtime（Copyright 2026 Sakasegawa、simulacra-inc、Apache License 2.0）、Irodori-TTS（Aratako、MIT License）
- 立つ・話す動き：Quaternius「Universal Animation Library」（CC0）
- three.js（MIT License）
