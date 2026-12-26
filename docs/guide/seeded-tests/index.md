---
title: 种子测试 | 指南
outline: deep
---

# 种子测试 <Version>5.2.0</Version> {#seeded-tests}

使用固定输入的测试只会检查你想到的那一种情况。种子测试根据种子生成输入，每次运行都能检查一种你没有手写的情况。如果其中某种情况失败，Vitest 会输出一条能再次运行相同输入的命令，之后你就可以像调试固定输入的测试一样排查失败原因。

```ts [src/words.test.ts]
import { expect, test } from 'vitest'

test('split undoes join', { repeats: 99 }, ({ random }) => {
  const words = random.many('words', () =>
    random.pick(['red', 'green', 'blue']),
  )
  expect(words.join(',').split(',')).toEqual(words)
})
```

这个测试会随机生成 100 次单词列表，并验证 `split` 能否还原 `join` 的结果。空列表会导致测试失败，因为 `''.split(',')` 的返回值是 `['']`。失败报告以种子详情结尾。

<<< ./snippets/words-failed.ansi [输出]

## 种子能控制哪些内容 {#what-a-seed-controls}

Vitest 根据一个值来推导本次运行中的每一项随机决策，这个值就是 [`seed`](/config/seed) 选项。如果没有设置它，每次运行都会得到一个新种子。种子可以控制 4 类随机来源。

| 来源 | 使用方法 |
| ----------------------------------------- | ---------------------------------------------------------------- |
| 测试生成的随机值 | [`context.random`](/guide/seeded-tests/random-values) |
| 代码中的 `Math.random()` 和 `crypto` | [`fakeRandom`](/guide/seeded-tests/fake-random) |
| `Date` 和计时器的起始时间 | 为 [`fakeTimers`](/guide/seeded-tests/fake-time) 指定 `now` 范围 |
| 打乱后的文件和测试顺序 | [`sequence.shuffle`](/config/sequence#sequence-shuffle) |

## 使用种子的三种方式 {#three-ways-to-use-a-seed}

以下功能层层递进，每一步都可以单独使用。

1. **随机输入。** 将固定输入替换为 [`context.random`](/guide/seeded-tests/random-values) 生成的值。这样，测试每次运行都能检查不同的值，并且可以通过种子复现失败。[断言的内容](/guide/seeded-tests/random-values#what-to-assert)介绍了如何为事先未知的输入编写断言。
2. **多个种子。** 添加 [`repeats`](/guide/seeded-tests/many-seeds)，在一次运行中尝试多个种子。某个种子失败时，你可以[重放和调试](/guide/seeded-tests/debugging)它，让 Vitest 将其[缩减](/guide/seeded-tests/shrinking)为较小的输入，并把输入[保留](/guide/seeded-tests/kept-seeds)在测试中。
3. **模拟。** 由种子决定系统中的所有随机因素，包括数据、时间，以及网络或磁盘故障。这就是确定性模拟测试。请参阅[模拟测试](/guide/seeded-tests/simulation-tests)。

## 章节索引 {#pages}

编写种子测试

- [随机值](/guide/seeded-tests/random-values)介绍 `context.random`、断言的内容、测试无法使用的输入及运行种子。
- [模拟随机函数](/guide/seeded-tests/fake-random)介绍如何用种子控制 `Math.random()` 和 `crypto`。
- [模拟时间](/guide/seeded-tests/fake-time)介绍如何为每个测试提供独立的模拟时钟，并由种子确定起始时间。
- [多个种子](/guide/seeded-tests/many-seeds)介绍 `repeats`、标签和 `expect.sometimes`。
- [模拟测试](/guide/seeded-tests/simulation-tests)介绍如何编写可由种子控制的代码。

处理失败

- [失败种子](/guide/seeded-tests/failed-seeds)介绍失败报告、重放命令以及报告中的种子。
- [调试失败种子](/guide/seeded-tests/debugging)介绍如何从重放命令追查到失败原因。
- [缩减](/guide/seeded-tests/shrinking)介绍 Vitest 如何找出以相同方式触发失败的更简单的输入。
- [保留种子和示例](/guide/seeded-tests/kept-seeds)介绍如何让指定输入在每次运行时都执行。

查阅参考资料

- [限制与规则](/guide/seeded-tests/limits-and-rules)列出种子无法控制的因素，以及大多数测试很少遇到的情况所适用的具体规则。
- [术语表与常见问题](/guide/seeded-tests/glossary)解释本指南中的术语，并简要回答常见问题。
