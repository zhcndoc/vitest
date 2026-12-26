---
title: 缩减 | 种子测试
outline: deep
---

# 缩减 {#shrinking}

触发失败的随机输入几乎从来都不是最简单的失败输入。种子可能生成一个任务列表，其中包含很多很大的数字，但只需一个特定大小的任务就能触发错误。手动查找时，你需要删除一个值，再运行测试，并重复许多次。

Vitest 可以帮你完成这项工作。缩减会寻找能以相同方式触发失败的更简单的输入，Vitest 会在报告中用它替换原始输入。由于缩减要反复运行测试，因此默认关闭。

大多数基于属性的测试工具也将这一过程称为缩减。Go fuzzing 和 libFuzzer 等模糊测试工具则将其称为 _最小化_ 或 _约简_。

## 启用缩减 {#turn-shrinking-on}

根据需要选择启用范围，可以是所有测试、带某个标签的测试、单个测试，或仅限于正在调试的那一次失败。

::: code-group
```ts [config]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    shrink: true,
  },
})
```

```ts [tag]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    tags: [{ name: 'simulation', shrink: true }],
  },
})
```

```ts [test]
test('the queue keeps every job', { shrink: true }, ({ random }) => {
  // ...
})
```

```sh [CLI]
# add the flag to the replay command of a single failure
vitest run src/queue.test.ts -t '^the queue keeps every job$' --seed 0 --replay-seed 46f01f11a800ae42 --shrink
```
:::

每个失败测试的缩减时间上限为 10 秒，Vitest 会报告在此期间找到的最简单的输入。可以指定数字来设置其他以毫秒为单位的上限，例如 `shrink: 30_000`。选项的优先顺序请参阅 [`shrink`](/config/shrink)。

## 解读输出 {#read-the-output}

::: code-group

```ts [src/queue.test.ts]
import { expect, test } from 'vitest'
import { enqueue } from './queue.js'

test('the queue keeps every job', ({ random }) => {
  const jobs = random.many('jobs', () => random.int(0, 1000))
  expect(enqueue(jobs)).toEqual(jobs)
})
```

```js [src/queue.js]
export function enqueue(jobs) {
  return jobs.filter(size => size <= 500)
}
```

:::

<<< ./snippets/queue-shrunk.ansi [输出]

顶部的错误现在来自缩减后的输入，比原来的错误更容易理解。队列只丢失了一个大小为 501 的任务。代码片段下方的几行描述了缩减结果。

| 行 | 含义 |
| ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `Original` | 缩减前的错误，仅在它与顶部错误不同时显示 |
| `Shrunk` | 缩减后的输入大小和缩减耗时 |
| `Values` | 缩减后输入中的随机值，按调用顺序列出 |
| `Keep` | 让每次运行都执行缩减后输入的测试选项。请参阅[保留种子和示例](/guide/seeded-tests/kept-seeds) |
| `Replay` | 使用缩减后的输入运行一次测试的命令 |

Vitest 如何显示缩减后的输入取决于测试使用的标签。如果每个随机值都有标签，例如这里的 `jobs`，`Keep` 就会将输入显示为可读的[示例](/guide/seeded-tests/kept-seeds#examples)，不再显示 `Values` 行。没有标签的值会连同其调用位置一起显示在 `Values` 行，此时 `Keep` 显示的是种子。[模拟时间](/guide/seeded-tests/fake-time#a-start-time-from-the-seed)中的测试本身没有读取随机值，因此唯一的值就是时钟的起始时间。

```
Values  fakeTimers.now → 2024-01-30T00:00:00.000Z
```

## 帮助 Vitest 缩减输入 {#help-shrinking}

缩减会移除测试中的一些随机数，并让其他数字趋向 0。每次更改后，如果测试仍在同一行因同一类型的错误而失败，这次更改就会被保留。更接近 0 的数字会生成更简单的值。`int` 和 `float` 趋向 0，`bool` 变为 `false`，`pick` 趋向第一个元素。

缩减的效果取决于测试如何读取这些值。[Random API](/api/random) 中有 3 个方法可以让缩减过程了解输入的结构。

使用 [`many`](/api/random#many) 生成随机长度的数组。这样缩减可以删除任意元素，不再局限于末尾的元素。

```ts
// shrinking can remove any job
const jobs = random.many('jobs', () => random.int(1, 1000))

// shrinking can remove only the last jobs
const length = random.int(0, 10)
const jobs = Array.from({ length }, () => random.int(1, 1000))
```

如果一个值由多次调用共同生成，请使用 [`span`](/api/random#span)。这样缩减就能将该值作为整体删除或简化。

```ts
const user = random.span('user', () => ({
  name: random.pick(['Alice', 'Bob', 'Carol']),
  age: random.int(18, 99),
}))
```

如果值来自 fast-check 等其他库的生成器，请使用 [`draw`](/api/random#draw)。这样就能使用该库的缩减器来缩减这个值。

```ts
const amounts = random.draw('amounts', fc.array(fc.integer({ min: -100, max: 100 })))
```

如果更简单的数组依然能触发相同的失败，Vitest 就可以在下一步直接将它传给 fast-check，避免每次运行都从种子重新构造数组。为了验证结果，Vitest 会使用种子和[重放记录](/guide/seeded-tests/kept-seeds#seeds)再运行一次测试。

这 3 个方法的标签还可以让 `Keep` 行显示示例，使输出更易读。

## 有副作用的测试 {#tests-with-side-effects}

缩减会反复运行测试以及对应的钩子和夹具，并假定相同输入总会得到相同结果。如果测试会向数据库、文件或服务写入数据，且某次运行看到了上次运行留下的内容，就会打破这个前提。请确保每次运行的初始状态相同。

- 使用 [`aroundEach`](/api/hooks#aroundeach) 将测试包在数据库事务中，并在测试结束后回滚。
- 使用测试夹具为每次运行提供一个新的临时目录。
- 使用模拟服务替代真实服务。

如果你无法控制该状态，请为这个测试禁用缩减。

```ts
test('saves the order', { shrink: false }, async ({ random }) => {
  // ...
})
```

[限制与规则](/guide/seeded-tests/limits-and-rules#shrinking)列出了 Vitest 不会缩减的失败情况及缩减无法改变的值。
