---
title: seed | 配置
outline: deep
---

# seed <CRoot /> <Version>5.2.0</Version> {#seed}

- **类型：** `'random' | string | number`
- **默认值：** 每次运行时生成新的随机种子
- **CLI:** `--seed <seed>`

用于打乱文件和测试的执行顺序（参阅 [`sequence.shuffle`](/config/sequence#sequence-shuffle)），也用于 [`context.random`](/guide/test-context#random)、[`vi.createRandom`](/api/vi#vi-createrandom) 和 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom)。Vitest 会为下列各项分别推导一个种子。

| 值 | 除此种子外的输入 |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [`context.random`](/guide/test-context#random) | 项目名称、文件路径、测试及其所属各级套件的名称 |
| [`vi.createRandom`](/api/vi#vi-createrandom)、[`project.createRandom`](/api/advanced/test-project#createrandom) | 项目名称和标签 |
| 在测试、测试的钩子和测试作用域夹具中调用 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) | 与 `context.random` 的输入相同 |
| 在文件作用域夹具中调用 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) | 项目名称、文件路径和夹具名称 |
| 在工作线程作用域夹具中调用 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) | 项目名称和夹具名称 |
| 在套件的 `beforeAll`、`afterAll` 和 `aroundAll` 中，以及该套件的测试之间调用 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) | 项目名称、文件路径、套件及其各级父套件的名称 |
| 加载文件时在设置文件、文件顶层及其导入的模块中调用 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom) | 项目名称。每个文件都从第一个值重新开始 |
| 使用 [`sequence.shuffle.tests`](/config/sequence#sequence-shuffle-tests) 或 [`describe.shuffle`](/api/describe#describe-shuffle) 打乱后套件中测试的顺序 | 项目名称、文件路径、套件及其各级父套件的名称 |
| 使用 [`sequence.shuffle.files`](/config/sequence#sequence-shuffle-files) 打乱后的文件顺序 | 无 |

筛选测试、打乱测试顺序或向文件中添加其他测试，都不会改变已有测试使用的随机值。添加或移除其他套件时，已打乱顺序的套件仍保留原来的执行顺序。

测试的每次[重复运行](/api/test#repeats)都会得到不同的种子。首次运行使用测试自身的种子，其余运行的种子则由它推导得出，因此使用相同的 `--seed` 就能复现相同的重复运行。请参阅[种子测试](/guide/seeded-tests/)。

每个项目都会得到不同的值。在浏览器模式中，每个[浏览器实例](/config/browser/instances)都是独立的项目，因此同一个测试在不同浏览器中会得到不同的值。

除 `'random'` 之外的任何字符串都可以用作种子，例如提交哈希、分支名或日期。数字及其字符串形式表示同一个种子，因此 `seed: 42` 和 `--seed 42` 会生成相同的值。CLI 会保留输入的文本形式，因此 `--seed 007` 和 `--seed 7` 是不同的种子。

## 每次运行都使用新种子 {#a-new-seed-on-every-run}

未设置种子时，Vitest 每次运行都会生成一个新种子。读取 `context.random` 的测试每次运行都会得到新的值，因此能够发现只用某一个固定种子时看不到的错误。

每次运行结束后，Vitest 都会输出种子。

<<< ./snippets/seed-summary.ansi [输出]

使用该种子可以按相同的顺序和相同的值再次运行测试。

```sh
vitest --seed 158412337095872
```

以下运行会使用之前某次运行的种子，因此由种子引发的失败会再次出现。

- [`--last-failed`](/guide/cli#last-failed) 使用测试失败时那次运行的种子。如果测试在使用不同种子的多次运行中失败，Vitest 就会使用其中最后一次运行的种子，并在摘要中显示其他种子。
- 监听模式会在整个会话中沿用同一个种子，即使修改配置文件后重启也一样。

值 `random` 表示让 Vitest 生成新种子，效果和未设置种子相同。你可以用它覆盖配置中设置的种子。

```sh
vitest --seed random
```

## CI 中的种子 {#seeds-in-ci}

如果使用 [`--shard`](/guide/cli#shard) 拆分测试且种子为随机生成，每个分片都会生成自己的种子。[`--merge-reports`](/guide/cli#merge-reports) 的摘要会显示每份 blob 报告使用的种子。

```sh
vitest run --merge-reports
```

<<< ./snippets/seed-merge-reports.ansi [输出]

失败测试的[重放命令](/guide/seeded-tests/failed-seeds#replay-a-seed)包含运行其所在文件的那份 blob 报告中记录的种子和标志。

如果希望所有分片都使用同一个种子，请为每个分片传入相同的种子。提交哈希是个不错的选择。

- 每次提交都会测试一组新值。
- 重新运行 CI 作业时会使用相同的值，因此原来的失败可以复现。
- 你可以在本机使用 `vitest --seed $(git rev-parse HEAD)` 重复此次运行。
- 在测试开始前你就知道种子，即使某个分片没有运行完也能拿到它。

每个分片中的测试与不使用 `--shard` 运行时得到的值相同。

```yaml
- run: npx vitest run --reporter=blob --shard=${{ matrix.shardIndex }}/${{ matrix.shardTotal }} --seed=${{ github.sha }}
```

::: tip
[`sequence.seed`](/config/sequence#sequence-seed) 已弃用。未设置 `seed` 时，Vitest 会使用 `sequence.seed` 作为种子。如果两者都设置了，Vitest 会忽略 `sequence.seed`。
:::
