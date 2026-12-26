---
title: 失败种子 | 种子测试
outline: deep
---

# 失败种子 {#failed-seeds}

种子测试发生的失败只有在能复现时才有帮助。因此，对于每个使用了种子且运行失败的测试，Vitest 都会在报告中附上种子详情。

<<< ./snippets/queue-failed.ansi [输出]

错误、堆栈和代码片段来自其中一次失败的运行。下方各行概括了所有失败的运行。

| 行 | 含义 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Failed` | 在该代码位置失败的运行次数。还会指出失败的[保留种子或示例](/guide/seeded-tests/kept-seeds) |
| `Replay` | 用失败的种子运行一次测试的命令 |
| `Reproduced` | 仅在使用该种子再次运行时未以相同方式失败的情况下显示。请参阅[无法复现的失败](/guide/seeded-tests/debugging#a-failure-that-does-not-repeat) |
| `Original`、`Shrunk`、`Values`、`Keep` | [缩减](/guide/seeded-tests/shrinking)的结果 |

本例的 100 次运行中有 71 次在同一行失败，因此 Vitest 将它们合并到一个区块中，提供一条重放命令。在其他代码位置失败的运行会分别展示在各自的区块中。

## 重放种子 {#replay-a-seed}

复制 `Replay` 行中的命令并运行。

```sh
vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42
```

此命令包含复现失败所需的所有信息。

- 文件和 `-t` 过滤条件用于选择测试。
- [`--seed`](/config/seed) 是失败时那次运行的种子。测试外部的值由它生成，例如 `beforeAll` 钩子中的值。
- [`--replay-seed`](/guide/cli#replay-seed) 是失败时该测试使用的种子。加上这个标志后，Vitest 会用这个种子运行每个选中的测试一次，跳过其他重复运行。

无论执行多少次，测试都会使用相同的值，并因相同的错误而失败。[调试失败种子](/guide/seeded-tests/debugging)介绍了如何从这条命令入手找到失败的原因。

## 报告中的种子 {#seeds-in-reports}

除了终端，每种报告器也都会提供种子详情。因此，在查看 CI 作业结果的地方就能找到重放命令。

| 报告 | 种子详情 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| [JSON](/guide/reporters#json-reporter) | 各个测试的 `failedSeeds` 和本次运行的 `runSeed` |
| [JUnit](/guide/reporters#junit-reporter) | `vitest.seed` 和 `vitest.runSeed` 属性，以及 `<failure>` 中的详细信息 |
| [TAP](/guide/reporters#tap-reporter) | `# failed` 和 `# replay` 注释 |
| [GitHub Actions](/guide/reporters#github-actions-reporter) | 每个失败位置对应一条注解，作业摘要中还有“Failed Seeds”部分 |
| [Vitest UI 和 HTML 报告](/guide/ui#seeds) | 运行种子、各个错误的详细信息，以及复制重放命令的按钮 |

关于哪些测试会包含这些详情以及如何合并报告，请参阅[失败种子的报告](/guide/seeded-tests/limits-and-rules#the-report-of-a-failed-seed)。
