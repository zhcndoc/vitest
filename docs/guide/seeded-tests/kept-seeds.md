---
title: 保留种子和示例 | 种子测试
outline: deep
---

# 保留种子和示例 {#kept-seeds-and-examples}

每次运行都会得到一个新种子，因此今天发现错误的种子明天就不会再出现。修复后，也就没有测试能检查这个错误是否再次出现。为了避免这种情况，可以在测试选项中保留失败的输入。这样，Vitest 每次都会先执行这个输入，再使用新的种子运行。

你无需自己编写这个选项。[缩减](/guide/seeded-tests/shrinking)后，报告的 `Keep` 行会给出相应的选项，直接复制到测试中即可。

<<< ./snippets/queue-keep.ansi [输出]

这一行有 2 种形式。如果测试通过带标签的 [`span`](/api/random#span)、[`many`](/api/random#many) 或 [`draw`](/api/random#draw) 调用读取每一个随机值，就会显示示例。否则会显示种子。

## 示例 {#examples}

示例就是输入本身，形式便于阅读和编辑。[`examples`](/api/test#examples) 选项根据标签指定 `span`、`many` 和 `draw` 调用的返回值。

::: code-group

```ts [src/queue.test.ts]
import { expect, test } from 'vitest'
import { enqueue } from './queue.js'

test('the queue keeps every job', {
  examples: [{ jobs: [501] }],
}, ({ random }) => {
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

示例会在常规运行之前执行，因此这个测试会运行 2 次。第一次使用大小为 501 的任务，第二次使用种子生成的值。如果示例失败，`Failed` 行会指明是哪个示例，例如 `Failed  1 of 2 runs: 1st example`。

示例的结构与随机调用的结构一致。派生随机源的值放在以其标签为键的对象中。测试多次使用的标签对应的键为 `$label`，每次调用分别对应一个值。

```ts
import type { RandomSource } from 'vitest'
import { test } from 'vitest'

function createMessage(random: RandomSource) {
  return random.span('message', () => ({
    lost: random.bool(0.1),
    delay: random.int(1, 100),
  }))
}

test('the client sends again after a lost answer', {
  examples: [
    {
      network: {
        $message: [
          { lost: false, delay: 1 },
          { lost: true, delay: 1 },
        ],
      },
    },
  ],
}, ({ random }) => {
  const network = random.fork('network')
  const request = createMessage(network) // { lost: false, delay: 1 } in the example
  const answer = createMessage(network) // { lost: true, delay: 1 } in the example
  // ...
})
```

## 种子 {#seeds}

如果测试读取了没有标签的值，Vitest 就无法为它命名，因此 `Keep` 行会显示种子。

```ts
seeds: ['46f01f11a800ae42:AQEAAwKr1arVAoT2goEI']
```

冒号前是失败种子，冒号后是重放记录。记录包含缩减后输入的随机数，以及 Vitest 在缩减每次 [`random.draw`](/api/random#draw) 调用的返回值时，各个步骤所选的候选值。重放该调用时，Vitest 会先生成原始值，再按照记录的步骤操作。

和示例一样，[`seeds`](/api/test#seeds) 选项中的每个条目都会在其他运行之前执行。

也可以直接保留种子，跳过缩减。请从重放命令的 `--replay-seed` 标志中复制种子。

```ts
test('the queue keeps every job', {
  seeds: ['46f01f11a800ae42'],
}, ({ random }) => {
  // ...
})
```

此时测试会运行失败种子的完整输入。如果该条目失败，`Failed` 行就会指出具体的条目，例如 `Failed  1 of 2 runs: kept seed 46f01f11a800ae42`。

## 示例还是种子 {#an-example-or-a-seed}

直接复制 `Keep` 行显示的内容即可。这 2 种形式有一个重要区别。

- **示例**保存实际的值。你可以直接阅读它，修改代码后测试的输入也不会变。
- **种子**及其重放记录告诉 Vitest 如何生成值。修改代码后，相同的种子和重放记录可能生成不同的值，使测试走上另一条执行路径。

想让报告显示示例时，请通过带标签的 [`span`](/api/random#span)、[`many`](/api/random#many) 或 [`draw`](/api/random#draw) 调用读取每个随机值。

当保留种子的重放记录[不再匹配测试代码](/guide/seeded-tests/limits-and-rules#a-tape-that-does-not-fit-the-code)时，Vitest 会提示你。其他规则请参阅[保留示例和种子](/guide/seeded-tests/limits-and-rules#kept-examples-and-seeds)。
