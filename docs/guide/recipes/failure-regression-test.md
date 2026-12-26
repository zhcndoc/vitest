---
title: 将失败用例转为回归测试 | 配方
description: "将失败种子对应的输入保留在测试中，确保每次运行都会检查该输入。"
---

# 将失败用例转为回归测试 {#a-failure-as-a-regression-test}

种子测试发现了一个错误，你已经修复了它。下次运行时会生成新的种子，原来的错误即使再次出现也可能检测不到。请将失败时的输入保留在测试中。

## 1. 找到简单的输入 {#get-a-small-input}

启用[缩减](/guide/seeded-tests/shrinking)并运行失败的测试。此时报告的 `Keep` 行会给出能以相同方式触发失败的更简单的输入。

```sh
vitest run src/queue.test.ts --shrink
```

<<< ../seeded-tests/snippets/queue-keep.ansi [输出]

## 2. 将 `Keep` 行复制到测试中 {#copy-the-keep-row-into-the-test}

::: code-group

```ts [src/queue.test.ts]
import { expect, test } from 'vitest'
import { enqueue } from './queue.js'

test('the queue keeps every job', {
  repeats: 99,
  examples: [{ jobs: [501] }], // [!code ++]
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

每次运行时都会先执行该示例，然后再使用新种子运行 100 次。

## 3. 修复错误 {#fix-the-bug}

修复正确之前，该示例会一直失败，报告的 `Failed` 行会指出这个示例，例如 `Failed  1 of 101 runs: 1st example`。

## 如果 `Keep` 显示的是种子 {#if-keep-shows-a-seed}

只有当测试通过带标签的 [`span`](/api/random#span)、[`many`](/api/random#many) 和 [`draw`](/api/random#draw) 调用读取了全部随机值时，`Keep` 才会显示示例。否则，它会显示种子和缩减后输入的重放记录。复制方法相同。

```ts
test('the next invoice is in the next month', {
  repeats: 99,
  seeds: ['32105e4d13033d4e:AQECDnZpdGVzdDpnbG9iYWxzDHZpdGVzdDpjbG9jawgGAAAAAAD0ve_7Dg'], // [!code ++]
  fakeTimers: {
    now: { min: new Date('2024-01-01'), max: new Date('2027-12-31') },
  },
}, () => {
  // ...
})
```

种子的效果取决于代码。如果之后修改了代码，摘要中出现了 [`Tapes` 行](/guide/seeded-tests/limits-and-rules#a-tape-that-does-not-fit-the-code)，就说明该条目不再测试原来的输入。请更新或移除该条目。
