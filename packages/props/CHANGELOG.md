# @typestyles/props

## 0.4.52

### Patch Changes

- Updated dependencies [[`8371a32`](https://github.com/phthalo-dev/typestyles/commit/8371a32daa3f8600dee90b1d6c53a841e4550c64)]:
  - typestyles@0.40.0

## 0.4.51

### Patch Changes

- Updated dependencies [[`20cd76a`](https://github.com/phthalo-dev/typestyles/commit/20cd76a24158e81819fcdcdd8ebf4009f256fbab)]:
  - typestyles@0.39.1

## 0.4.50

### Patch Changes

- Updated dependencies [[`8f7ceb9`](https://github.com/phthalo-dev/typestyles/commit/8f7ceb9379d04cdbf9d87eebb376df73fcd63fef)]:
  - typestyles@0.39.0

## 0.4.49

### Patch Changes

- [#385](https://github.com/phthalo-dev/typestyles/pull/385) [`b314900`](https://github.com/phthalo-dev/typestyles/commit/b314900deb6f2874fa3901a5044744d5a4be10fd) Thanks [@dbanksdesign](https://github.com/dbanksdesign)! - Custom property keys (`--*`) are emitted verbatim instead of kebab-cased ([#383](https://github.com/phthalo-dev/typestyles/issues/383)). The production extract coverage check now matches recipes by name when the app and the extract entry reach them through different file paths, such as workspace `src` aliases vs. package `dist` ([#384](https://github.com/phthalo-dev/typestyles/issues/384)).
  
  Numeric values on custom properties no longer get a `px` suffix. `@typestyles/props` leaves `--*` names verbatim too. Coverage name matching ignores same-named recipes in other app modules; a same-named recipe in an unrelated package's `dist` can still mask a missing one.
- Updated dependencies [[`5d59b85`](https://github.com/phthalo-dev/typestyles/commit/5d59b85868c39ff689331edb549223a046eb3ddd), [`3784ed5`](https://github.com/phthalo-dev/typestyles/commit/3784ed5fe6312d0a71974dbccf3df36d843dddf5), [`dce5dc8`](https://github.com/phthalo-dev/typestyles/commit/dce5dc80213aee725f3416ecb24d389367c67960), [`62683e9`](https://github.com/phthalo-dev/typestyles/commit/62683e90c738cbdb1049b6e1514bc804646374f2), [`bb1f237`](https://github.com/phthalo-dev/typestyles/commit/bb1f23721f778c375334a98fc454ecbc4a4590ca), [`f58fa2a`](https://github.com/phthalo-dev/typestyles/commit/f58fa2ab20b7ae590ff58ece78e4eedc6b2fde1b), [`bacb89e`](https://github.com/phthalo-dev/typestyles/commit/bacb89e151753d716fa73f307f684488398b3378), [`436d3dd`](https://github.com/phthalo-dev/typestyles/commit/436d3dd81cdbee97547f54c9e19d228c3bc989dc), [`b314900`](https://github.com/phthalo-dev/typestyles/commit/b314900deb6f2874fa3901a5044744d5a4be10fd)]:
  - typestyles@0.38.0

## 0.4.48

### Patch Changes

- Updated dependencies [[`e72531e`](https://github.com/phthalo-dev/typestyles/commit/e72531e4b8599475b504abd63ebee9572ab0885b), [`55791d9`](https://github.com/phthalo-dev/typestyles/commit/55791d918743b80d15ba76da4030c91fa6dfa616), [`c3640c6`](https://github.com/phthalo-dev/typestyles/commit/c3640c6adc006f3a95245634427a9bb6d7629b3a), [`05b7e90`](https://github.com/phthalo-dev/typestyles/commit/05b7e9037af1e7c18b36d399cd6494982408bccc), [`e997f7d`](https://github.com/phthalo-dev/typestyles/commit/e997f7da082e943ff5b6bce1beeca40c2c71dd9b), [`2f20a5b`](https://github.com/phthalo-dev/typestyles/commit/2f20a5b5dedce9ac0e6aaf6ebebaae1ed2347aea), [`e997f7d`](https://github.com/phthalo-dev/typestyles/commit/e997f7da082e943ff5b6bce1beeca40c2c71dd9b), [`32d4349`](https://github.com/phthalo-dev/typestyles/commit/32d4349426a8128ac35f45fe62074c7afffabdba), [`97d0634`](https://github.com/phthalo-dev/typestyles/commit/97d0634ee4c768c82951055c6489ff0371c083ab)]:
  - typestyles@0.37.0

## 0.4.47

### Patch Changes

- Updated dependencies [[`1405fe3`](https://github.com/phthalo-dev/typestyles/commit/1405fe331a4267c85955df4f3ac63adc59597cad), [`0506457`](https://github.com/phthalo-dev/typestyles/commit/050645756a8d7b8000e58a4eaa3f4b26a139b716)]:
  - typestyles@0.36.1

## 0.4.46

### Patch Changes

- Updated dependencies [[`1bb8e7f`](https://github.com/phthalo-dev/typestyles/commit/1bb8e7fcc658133d9bfe3747da29b1cb4a21be0d), [`d083e60`](https://github.com/phthalo-dev/typestyles/commit/d083e60890f39d2ef7feaa46a4b12d4d73f4da5a), [`54535af`](https://github.com/phthalo-dev/typestyles/commit/54535af11c4f573fb1f334b6a73844270f55224d), [`9793af7`](https://github.com/phthalo-dev/typestyles/commit/9793af728fdf402f9fb4156488303afc91f4f9cb), [`f12cf4d`](https://github.com/phthalo-dev/typestyles/commit/f12cf4d347804ce74d29579e8297da3b7e7cd694), [`c2f9194`](https://github.com/phthalo-dev/typestyles/commit/c2f9194261f959843cb12a92a991d4d497a76366), [`58a9482`](https://github.com/phthalo-dev/typestyles/commit/58a94825686de87746a995235b762829dde538a9), [`e303365`](https://github.com/phthalo-dev/typestyles/commit/e3033655f6fa2c4eb86e4d146b8c7c041425d8e2), [`0a8e18c`](https://github.com/phthalo-dev/typestyles/commit/0a8e18ce6a23f864e868239c56e7b051d1de1678)]:
  - typestyles@0.36.0

## 0.4.45

### Patch Changes

- Updated dependencies [[`e861e27`](https://github.com/phthalo-dev/typestyles/commit/e861e27e8e5b8b5e166d3388273b2fc1ed18a364)]:
  - typestyles@0.35.2

## 0.4.44

### Patch Changes

- Updated dependencies [[`839fb80`](https://github.com/phthalo-dev/typestyles/commit/839fb803d345727020b6c01bffaac7c4b4ea9430)]:
  - typestyles@0.35.1

## 0.4.43

### Patch Changes

- Updated dependencies [[`ad6fe59`](https://github.com/phthalo-dev/typestyles/commit/ad6fe5902ed697fce791f9e701619bfe7a40ed18), [`429d477`](https://github.com/phthalo-dev/typestyles/commit/429d477d70af39c3a28401ed4c883808ded6e433)]:
  - typestyles@0.35.0

## 0.4.42

### Patch Changes

- Updated dependencies [[`910b6e9`](https://github.com/phthalo-dev/typestyles/commit/910b6e9abb4ad6791864e30a30d6be9bcd230c15), [`6b862ab`](https://github.com/phthalo-dev/typestyles/commit/6b862abfe2a326997d5d99808174a7fe5acb6c14), [`d951a89`](https://github.com/phthalo-dev/typestyles/commit/d951a89de6a6b2568316cd9c6325b94d7f95ab81)]:
  - typestyles@0.34.0

## 0.4.41

### Patch Changes

- Updated dependencies [[`d5f4a08`](https://github.com/phthalo-dev/typestyles/commit/d5f4a08af02f74a885674f37f2d404b72012c295)]:
  - typestyles@0.33.0

## 0.4.40

### Patch Changes

- [#287](https://github.com/phthalo-dev/typestyles/pull/287) [`7979a45`](https://github.com/phthalo-dev/typestyles/commit/7979a45cf72a141f011bebb5f63d053be46f7fe9) Thanks [@dbanksdesign](https://github.com/dbanksdesign)! - Build with tsdown (via Vite+) instead of tsup. Public exports and types are unchanged; the output no longer includes JSDoc comments, and `@typestyles/next` now shares code between its entry points instead of duplicating it.

- Updated dependencies [[`7979a45`](https://github.com/phthalo-dev/typestyles/commit/7979a45cf72a141f011bebb5f63d053be46f7fe9)]:
  - typestyles@0.32.3

## 0.4.39

### Patch Changes

- [#282](https://github.com/phthalo-dev/typestyles/pull/282) [`612537e`](https://github.com/phthalo-dev/typestyles/commit/612537ef6e3c0297c5627c855e3289825873ea30) Thanks [@dbanksdesign](https://github.com/dbanksdesign)! - Point the repository metadata at the phthalo-dev GitHub organization.

- Updated dependencies [[`612537e`](https://github.com/phthalo-dev/typestyles/commit/612537ef6e3c0297c5627c855e3289825873ea30)]:
  - typestyles@0.32.2

## 0.4.38

### Patch Changes

- Updated dependencies [[`e0f6d15`](https://github.com/type-styles/typestyles/commit/e0f6d154e2c211ace5b67255ff0b9be881980365)]:
  - typestyles@0.32.1

## 0.4.37

### Patch Changes

- Updated dependencies [[`31872bc`](https://github.com/type-styles/typestyles/commit/31872bc1ed7b284c36534d8fcc2b2f6c5f6c14e0)]:
  - typestyles@0.32.0

## 0.4.36

### Patch Changes

- Updated dependencies [[`5b73636`](https://github.com/type-styles/typestyles/commit/5b736366f00c8a6977d5867f7cb90c12091d98ac), [`1e43920`](https://github.com/type-styles/typestyles/commit/1e43920aecc4bc8c8c367a6a2695e0bbfe5f2be9)]:
  - typestyles@0.31.1

## 0.4.35

### Patch Changes

- Updated dependencies [[`4c21864`](https://github.com/type-styles/typestyles/commit/4c2186401543d13f7c4216fa27eefe4e88d4891f)]:
  - typestyles@0.31.0

## 0.4.34

### Patch Changes

- Updated dependencies [[`0594c19`](https://github.com/type-styles/typestyles/commit/0594c19538e45306395737f67f6db82bebb6ff27)]:
  - typestyles@0.30.1

## 0.4.33

### Patch Changes

- Updated dependencies [[`fe19d88`](https://github.com/type-styles/typestyles/commit/fe19d887abfef4cd7587ade5034c2a8100a0f608)]:
  - typestyles@0.30.0

## 0.4.32

### Patch Changes

- Updated dependencies [[`dda8658`](https://github.com/type-styles/typestyles/commit/dda865821d0c6ddfa89c6fa46d4c095e943efc79), [`b5a2077`](https://github.com/type-styles/typestyles/commit/b5a2077e79ce041a4b31753624c352713d045a8e)]:
  - typestyles@0.29.0

## 0.4.31

### Patch Changes

- Updated dependencies [[`35afeef`](https://github.com/type-styles/typestyles/commit/35afeef56754392e8583cb71382bd36f63507027)]:
  - typestyles@1.0.0

## 0.4.30

### Patch Changes

- Updated dependencies [[`c0b0ef8`](https://github.com/type-styles/typestyles/commit/c0b0ef87a94d4128f90d5c48131539ed49bca4e4)]:
  - typestyles@0.28.0

## 0.4.29

### Patch Changes

- Updated dependencies [[`1b93cff`](https://github.com/type-styles/typestyles/commit/1b93cffb0f10abebfdbfe8e23177926949b90560)]:
  - typestyles@0.27.0

## 0.4.28

### Patch Changes

- Updated dependencies [[`7a3ebfd`](https://github.com/type-styles/typestyles/commit/7a3ebfd340c83871ce14d6d5765816de1a24ab56), [`a48f23b`](https://github.com/type-styles/typestyles/commit/a48f23b3ff78574a8f7cb87acd90b817cf9710a1)]:
  - typestyles@0.26.1

## 0.4.27

### Patch Changes

- Updated dependencies [[`cc0f437`](https://github.com/type-styles/typestyles/commit/cc0f4376dfdaf5598ce09a3f216df9a9ea958941), [`56c9bf1`](https://github.com/type-styles/typestyles/commit/56c9bf1dafccfc46335c63251d83e986d79bb73e)]:
  - typestyles@0.26.0

## 0.4.26

### Patch Changes

- Updated dependencies [[`f8e1bb4`](https://github.com/type-styles/typestyles/commit/f8e1bb499db91492770625e2c598bcd6a62692a4), [`5e4858e`](https://github.com/type-styles/typestyles/commit/5e4858efecfcedaebe78c7f9b0bb6c53625818e5), [`5582a83`](https://github.com/type-styles/typestyles/commit/5582a83a7fbcb0734bc01715c6b144dd67bd3663), [`b698012`](https://github.com/type-styles/typestyles/commit/b698012f29efa989140f44c68d83ad08264fa057), [`40ae70b`](https://github.com/type-styles/typestyles/commit/40ae70b51939ff7d56e9c859c6701d0378a7a91c), [`457d7b0`](https://github.com/type-styles/typestyles/commit/457d7b07ca8df3c5074d5613712b4ed3ef9134fc), [`cf3f66c`](https://github.com/type-styles/typestyles/commit/cf3f66c93e9b9dfc92444f5f764b8d9e3609a2c1)]:
  - typestyles@0.25.0

## 0.4.25

### Patch Changes

- Updated dependencies [[`4b1f40d`](https://github.com/type-styles/typestyles/commit/4b1f40dade837f5281824a2e7d8a6f65220baefd)]:
  - typestyles@0.24.0

## 0.4.24

### Patch Changes

- Updated dependencies [[`b51907a`](https://github.com/type-styles/typestyles/commit/b51907a4a2f11360b478fa0e9d18ded4bd7648cb)]:
  - typestyles@0.23.1

## 0.4.23

### Patch Changes

- Updated dependencies [[`9806e53`](https://github.com/type-styles/typestyles/commit/9806e53c77f6eb5dac890934ac495448a1f2c03e), [`42fb13d`](https://github.com/type-styles/typestyles/commit/42fb13df8c1a8325bfdaa984233ca8c2d8cc7e85)]:
  - typestyles@0.23.0

## 0.4.22

### Patch Changes

- Updated dependencies [[`c0642fd`](https://github.com/type-styles/typestyles/commit/c0642fd26780bd23b48351d640da3029bc133512)]:
  - typestyles@0.22.0

## 0.4.21

### Patch Changes

- Updated dependencies [[`bf6614f`](https://github.com/type-styles/typestyles/commit/bf6614f5efa7d0edfffe024cd4c0d2640067d674), [`c749aaf`](https://github.com/type-styles/typestyles/commit/c749aafd602d3b6e55eb45977d93c387987af490)]:
  - typestyles@0.21.0

## 0.4.20

### Patch Changes

- Updated dependencies [[`51a78c0`](https://github.com/type-styles/typestyles/commit/51a78c0a0a0d75bd6d8edee66498cc725edd461e), [`40ca798`](https://github.com/type-styles/typestyles/commit/40ca798658357a97e675b7f8af67b95944703e04)]:
  - typestyles@0.20.0

## 0.4.19

### Patch Changes

- Updated dependencies [[`046d084`](https://github.com/type-styles/typestyles/commit/046d0848877219f928f7c7eeef867c346b733fff), [`0d33463`](https://github.com/type-styles/typestyles/commit/0d334636c0253106c214d89ff6d65db8979dd730)]:
  - typestyles@0.19.0

## 0.4.18

### Patch Changes

- Updated dependencies [[`db05b28`](https://github.com/type-styles/typestyles/commit/db05b288c0878d1ec08093c8a4dd88b5e8f975e5)]:
  - typestyles@0.18.1

## 0.4.17

### Patch Changes

- Updated dependencies [[`748d530`](https://github.com/type-styles/typestyles/commit/748d5303dae9b9bd4d0ff60626003fa228902265), [`06de0f6`](https://github.com/type-styles/typestyles/commit/06de0f621febba04684b32dcc2b35529aee15f1f), [`00cf163`](https://github.com/type-styles/typestyles/commit/00cf16386ea79141d74e3305ba636a0b79040cb5)]:
  - typestyles@0.18.0

## 0.4.16

### Patch Changes

- Updated dependencies [[`f96b133`](https://github.com/type-styles/typestyles/commit/f96b13308930a4221f4b5288609d9e92f2c7798c), [`200359e`](https://github.com/type-styles/typestyles/commit/200359e78b2a44d57d9e7c77422a435e3420c0c1), [`3a8feb2`](https://github.com/type-styles/typestyles/commit/3a8feb2a3be61afcba55038a31320a78182ee57c), [`939a158`](https://github.com/type-styles/typestyles/commit/939a15833e740cce4144b78014cfb38874068727), [`1338c06`](https://github.com/type-styles/typestyles/commit/1338c06841b1acdb8821c9d2e20600676def26a7), [`ed956d8`](https://github.com/type-styles/typestyles/commit/ed956d8577d4bda104d333fa1190d1e33fd915ee), [`eeb4253`](https://github.com/type-styles/typestyles/commit/eeb425307b3768ed85ae61233febadeed5b9dc76)]:
  - typestyles@0.17.0

## 0.4.15

### Patch Changes

- Updated dependencies [[`aebb0c0`](https://github.com/type-styles/typestyles/commit/aebb0c0b36b442797b44e006d498b51c2bbea919)]:
  - typestyles@0.16.0

## 0.4.14

### Patch Changes

- Updated dependencies [[`7d24e42`](https://github.com/type-styles/typestyles/commit/7d24e420180fdef8429eeeb084c4d1eb0ab1dce2)]:
  - typestyles@0.15.0

## 0.4.13

### Patch Changes

- Updated dependencies [[`f163b08`](https://github.com/type-styles/typestyles/commit/f163b08f071e8b34a64432be3c5b05566c73d81c), [`bc7e94d`](https://github.com/type-styles/typestyles/commit/bc7e94d4eee898a2886d802b64570bbec4c69b87)]:
  - typestyles@0.14.0

## 0.4.12

### Patch Changes

- Updated dependencies [[`9865095`](https://github.com/type-styles/typestyles/commit/9865095a7cba8f9c24a1df11508c6ac7dc716ed0)]:
  - typestyles@0.13.0

## 0.4.11

### Patch Changes

- Updated dependencies [[`0b1c9e8`](https://github.com/type-styles/typestyles/commit/0b1c9e8bbd520bb29a88d4296e0380f5e920cf86), [`0b1c9e8`](https://github.com/type-styles/typestyles/commit/0b1c9e8bbd520bb29a88d4296e0380f5e920cf86)]:
  - typestyles@0.12.0

## 0.4.10

### Patch Changes

- Updated dependencies [[`8496b57`](https://github.com/type-styles/typestyles/commit/8496b5759dedd5086bfdd30f0ac6e7070b8f346f)]:
  - typestyles@0.11.2

## 0.4.9

### Patch Changes

- Updated dependencies [[`2364f0f`](https://github.com/type-styles/typestyles/commit/2364f0f014d3c256d92d6099e2c3f966c1b384c9)]:
  - typestyles@0.11.1

## 0.4.8

### Patch Changes

- Updated dependencies [[`08cab3b`](https://github.com/type-styles/typestyles/commit/08cab3b2f44503a5ee7390c2cd218f272c9c0f22)]:
  - typestyles@0.11.0

## 0.4.7

### Patch Changes

- Updated dependencies [[`35e02a7`](https://github.com/type-styles/typestyles/commit/35e02a7f332be97fb116e39102998079f17d24dd), [`34d7fe2`](https://github.com/type-styles/typestyles/commit/34d7fe289eb24095e8573e1b94f2acf4dd3216cc)]:
  - typestyles@0.10.0

## 0.4.6

### Patch Changes

- Updated dependencies [[`644a96c`](https://github.com/type-styles/typestyles/commit/644a96c65e8c9fa0d5a0013a6b15bc86e255a88f), [`6be2124`](https://github.com/type-styles/typestyles/commit/6be2124795c1b8a5d1a414a8a6f0ee93798cbeb0), [`9cf89f1`](https://github.com/type-styles/typestyles/commit/9cf89f1ce4861e16dba4bea508895072a028df4e)]:
  - typestyles@0.9.0

## 0.4.5

### Patch Changes

- Updated dependencies [[`7111074`](https://github.com/type-styles/typestyles/commit/7111074f0c3ea2333be733ee210a92962e9695c2)]:
  - typestyles@0.8.2

## 0.4.4

### Patch Changes

- Updated dependencies [[`f641e3f`](https://github.com/type-styles/typestyles/commit/f641e3f63a6f61f14c9153cdaae4c9f0a0707c1a)]:
  - typestyles@0.8.1

## 0.4.3

### Patch Changes

- Updated dependencies [[`10edb85`](https://github.com/type-styles/typestyles/commit/10edb85cf37802090cdc80b8294f0ecd342ba54b), [`7ea7356`](https://github.com/type-styles/typestyles/commit/7ea7356299798f5412c1117e83c074b0f5f4374e), [`4be825a`](https://github.com/type-styles/typestyles/commit/4be825a34c0007cdec73d0057b64b3920bac1906), [`2bfa8a4`](https://github.com/type-styles/typestyles/commit/2bfa8a4cdcb59e569e831c7f6d4e7178c9acaaf9)]:
  - typestyles@0.8.0

## 0.4.2

### Patch Changes

- [#98](https://github.com/type-styles/typestyles/pull/98) [`e17b8a0`](https://github.com/type-styles/typestyles/commit/e17b8a06d0a54ed3f6f0907fe84beb3d4fd03989) Thanks [@dbanksdesign](https://github.com/dbanksdesign)! - Add npm landing-page READMEs for every published package, an examples index with contributor guidance, and doc-to-example cross-links (P2.13).

- Updated dependencies [[`23bd4f1`](https://github.com/type-styles/typestyles/commit/23bd4f107766c9435e21468ec1b934def64f5039), [`47bc7bd`](https://github.com/type-styles/typestyles/commit/47bc7bd9b7e916e86c9876b2428c84a28781fc71), [`f06fb48`](https://github.com/type-styles/typestyles/commit/f06fb488b07123c85df72fd070961d0ee0431d71), [`e17b8a0`](https://github.com/type-styles/typestyles/commit/e17b8a06d0a54ed3f6f0907fe84beb3d4fd03989), [`a4ccfbc`](https://github.com/type-styles/typestyles/commit/a4ccfbcc3c85c2e52c76dcf319b0cfc6203ff0b5), [`8de36fa`](https://github.com/type-styles/typestyles/commit/8de36fa8ff24cd589d9a45a482f562f874fde403), [`0729526`](https://github.com/type-styles/typestyles/commit/07295265f2ca7ac006ce0b99a3c5533b97ac41bf), [`aff0a8c`](https://github.com/type-styles/typestyles/commit/aff0a8c4e7d71b72779b47e2205c04fdcf4fb725), [`a984b6b`](https://github.com/type-styles/typestyles/commit/a984b6bddb950d1907371a316db838d5928fb9fc), [`b701e62`](https://github.com/type-styles/typestyles/commit/b701e627c73c8626e168ced7acc79dab7e67607c), [`3459b70`](https://github.com/type-styles/typestyles/commit/3459b70650c30d83e957e18fa5ab317e6760697b)]:
  - typestyles@0.7.0

## 0.4.1

### Patch Changes

- Updated dependencies [[`fd16bad`](https://github.com/type-styles/typestyles/commit/fd16bad633315ba34ba352e6c3b63c167af41196), [`aa88d25`](https://github.com/type-styles/typestyles/commit/aa88d251c352c617841f2aefed730c2b2871e50d), [`60a8383`](https://github.com/type-styles/typestyles/commit/60a8383ba5f35767c33c6c92dc9b763337d3325d), [`f979149`](https://github.com/type-styles/typestyles/commit/f979149bc2993438655e635f6e83028f1220e17f), [`b29a531`](https://github.com/type-styles/typestyles/commit/b29a531dac4c7657b122a3af55141fee070a8fc9)]:
  - typestyles@0.6.0

## 0.4.0

### Minor Changes

- [#49](https://github.com/type-styles/typestyles/pull/49): Add ESLint configuration across all packages, examples, and docs. Create shared `eslint.base.js` config with TypeScript rules and add lint scripts to all package.json files. Update CI workflow to run lint via turbo.

### Patch Changes

- [#45](https://github.com/type-styles/typestyles/pull/45): Add comprehensive test coverage for previously untested modules: props utils/generate/runtime, typestyles build, and migrate transform/css/files.
- [#50](https://github.com/type-styles/typestyles/pull/50): Add lint-staged for prettier formatting on pre-commit hook and format entire codebase
- Updated dependencies [[#52](https://github.com/type-styles/typestyles/pull/52)]
- Updated dependencies [[#63](https://github.com/type-styles/typestyles/pull/63)]
- Updated dependencies [[#62](https://github.com/type-styles/typestyles/pull/62)]
- Updated dependencies [[#61](https://github.com/type-styles/typestyles/pull/61)]
- Updated dependencies [[#73](https://github.com/type-styles/typestyles/pull/73)]
- Updated dependencies [[#72](https://github.com/type-styles/typestyles/pull/72)]
- Updated dependencies [[#45](https://github.com/type-styles/typestyles/pull/45)]
- Updated dependencies [[#59](https://github.com/type-styles/typestyles/pull/59)]
- Updated dependencies [[#49](https://github.com/type-styles/typestyles/pull/49)]
- Updated dependencies [[#56](https://github.com/type-styles/typestyles/pull/56)]
- Updated dependencies [[#34](https://github.com/type-styles/typestyles/pull/34)]
- Updated dependencies [[#50](https://github.com/type-styles/typestyles/pull/50)]
- Updated dependencies [[#66](https://github.com/type-styles/typestyles/pull/66)]
- Updated dependencies [[#68](https://github.com/type-styles/typestyles/pull/68)]
- Updated dependencies [[#57](https://github.com/type-styles/typestyles/pull/57)]
- Updated dependencies [[#54](https://github.com/type-styles/typestyles/pull/54)]
- Updated dependencies [[#64](https://github.com/type-styles/typestyles/pull/64)]
  - typestyles@0.5.0

## 0.3.1

### Patch Changes

- Updated dependencies [[#25](https://github.com/type-styles/typestyles/pull/25)]
- Updated dependencies [[#27](https://github.com/type-styles/typestyles/pull/27)]
- Updated dependencies [[#33](https://github.com/type-styles/typestyles/pull/33)]
- Updated dependencies [[#31](https://github.com/type-styles/typestyles/pull/31)]
- Updated dependencies [[#23](https://github.com/type-styles/typestyles/pull/23)]
- Updated dependencies [[#26](https://github.com/type-styles/typestyles/pull/26)]
  - typestyles@0.4.0

## 0.3.0

### Minor Changes

- [#10](https://github.com/type-styles/typestyles/pull/10): Fix lint errors and TypeScript issues
  - Replace `any` types with `unknown` in type definitions
  - Fix empty object types `{}` in defineProperties
  - Add proper generic type parameters to functions
  - Prefix unused parameters with underscore
  - Add eslint ignores for generated docs files and scripts
  - Fix test assertions to use proper types

### Patch Changes

- Updated dependencies [[#9](https://github.com/type-styles/typestyles/pull/9)]
- Updated dependencies [[#13](https://github.com/type-styles/typestyles/pull/13)]
- Updated dependencies [[#10](https://github.com/type-styles/typestyles/pull/10)]
  - typestyles@0.3.0

## 0.2.0

### Minor Changes

- [#6](https://github.com/type-styles/typestyles/pull/6): Add new `@typestyles/props` package for type-safe atomic CSS utility generation, with `defineProperties()` and `createProps()` APIs supporting responsive conditions, shorthand properties, and automatic CSS injection.

  Add `compose` to `styles` namespace for composing multiple selector functions or class strings. Add `createVar()` and `assignVars()` for CSS custom property management. Export `insertRules`, `reset`, and `flushSync` utilities from the sheet module. Add `CSSVarRef` and `RecipeVariants` type exports.

### Patch Changes

- Updated dependencies [[#6](https://github.com/type-styles/typestyles/pull/6)]
  - typestyles@0.2.0

## 0.1.0

### Initial Release

Type-safe atomic CSS utility generator for typestyles.

**Features:**

- `defineProperties()` - Define CSS properties with allowed values and responsive conditions
- `createProps()` - Generate atomic utility classes with full TypeScript inference
- Responsive/conditional styling via media queries, container queries, and custom selectors
- Shorthand property support (e.g., `padding` expanding to `paddingTop`, `paddingRight`, etc.)
- Automatic CSS injection with SSR support via `getRegisteredCss()`
- Full type safety with autocomplete for properties, values, and conditions

**Example:**

```typescript
import { defineProperties, createProps } from "@typestyles/props";

const responsiveProps = defineProperties({
  conditions: {
    mobile: { "@media": "(min-width: 768px)" },
    desktop: { "@media": "(min-width: 1024px)" },
  },
  properties: {
    display: ["flex", "block", "grid", "none"],
    padding: { 0: "0", 1: "4px", 2: "8px", 3: "16px" },
  },
  shorthands: {
    p: ["padding"],
  },
});

const props = createProps("atoms", responsiveProps);

// Type-safe usage with full autocomplete
props({
  display: "flex",
  padding: 2,
  p: { mobile: 3, desktop: 4 },
});
```
