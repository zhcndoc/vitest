---
title: 多个种子 | 种子测试
outline: deep
---

# 多个种子 {#many-seeds}

种子测试每运行一次只检查一个输入。如果一个错误平均每 50 个输入才会出现一次，它就可能隐藏数周。[`repeats`](/api/test#repeats) 选项会让测试在同一次 Vitest 运行中重复执行，每次都使用一个新种子，这样就能更早遇到少见的输入。

::: code-group

```ts [src/queue.test.ts]
import { expect, test } from 'vitest'
import { enqueue } from './queue.js'

test('the queue keeps every job', { repeats: 99 }, ({ random }) => {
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

`repeats: 99` 会在首次运行的基础上额外运行 99 次，因此测试共运行 100 次。每次重复运行都会从 [`context.random`](/guide/seeded-tests/random-values)、[模拟随机函数](/guide/seeded-tests/fake-random)和 [`now` 范围](/guide/seeded-tests/fake-time#a-start-time-from-the-seed)获得不同的值。

只要至少有一次重复运行失败，测试就会失败。报告会显示[有多少个种子失败](/guide/seeded-tests/failed-seeds)，以及如何再次运行其中一个。

使用大量生成的输入运行代码，以找出能触发失败的输入，这也称为 _模糊测试_。采用重复运行的测试是一种输入由种子生成的模糊测试，因此找到的每个失败用例都可以再次运行。

## 每次重复运行会执行什么 {#what-runs-for-each-repeat}

每次重复运行都是一次[完整的测试运行](/guide/lifecycle#within-each-test-file)，包括该测试的钩子和夹具。作用域更大的钩子和夹具在所有重复运行中只执行一次。

<script setup>
import ArrowDown from '../../.vitepress/components/ArrowDown.vue'
import ArrowLoop from '../../.vitepress/components/ArrowLoop.vue'
import Box from '../../.vitepress/components/Box.vue'
</script>

<div style="display: flex; flex-direction: column; align-items: center; padding: 2rem 2.5rem 2rem 0; max-width: 26rem;">
  <Box><span><strong>执行一次</strong><br><code>aroundAll</code>、<code>beforeAll</code><br>文件和工作线程作用域的夹具</span></Box>
  <ArrowDown />
  <div style="position: relative; width: 100%;">
    <Box><span><strong>每次重复运行</strong><br>测试作用域的夹具<br><code>aroundEach</code>、<code>beforeEach</code><br>测试本身<br><code>afterEach</code></span></Box>
    <ArrowLoop />
  </div>
  <ArrowDown />
  <Box><span><strong>执行一次</strong><br><code>afterAll</code></span></Box>
</div>

因此，如果状态由 `beforeEach` 或测试作用域的夹具创建，每次重复运行都会从与首次运行相同的状态开始。由 `beforeAll` 钩子创建的状态则由所有重复运行共享，后一次运行可以看到前一次所做的更改。

关于一起使用 `retry` 和 `skip()` 时的规则，请参阅[重复运行](/guide/seeded-tests/limits-and-rules#repeats)。

## 为多个测试设置重复运行 {#repeats-for-many-tests}

设置重复次数时，需要权衡运行时间和发现罕见输入的概率。本机和每夜作业通常需要不同的重复次数。请使用[标签](/guide/test-tags)集中设置，避免在每个测试中单独配置。

```ts [vitest.config.ts]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    tags: [
      { name: 'simulation', repeats: process.env.NIGHTLY ? 1999 : 99 },
    ],
  },
})
```

```ts
test('the queue keeps every job', { tags: 'simulation' }, ({ random }) => {
  // ...
})
```

[`repeats`](/config/repeats) 配置项和 `--repeats` 标志可以为所有未单独指定次数的测试设置重复次数。这也是[查找不稳定测试](/guide/recipes/find-flaky-tests)的快捷方式。

```sh
vitest run --repeats 99
```

## 检查种子是否覆盖某种情况 {#check-that-the-seeds-reach-a-case}

测试可能在所有种子下都通过，却始终没有覆盖你编写它时想检查的情况。发生概率仅为 0.1% 的故障很可能在 100 次重复运行中一次也没出现，而测试设置中的错误甚至可能让它根本无法发生。

[`expect.sometimes`](/api/expect#expect-sometimes) 可用来标记这样的情况。条件为假时，它不会立即报告失败。只有在每次重复运行中条件都为假时，测试才会失败。例如，[模拟网络](/guide/seeded-tests/simulation-tests#pass-each-random-part-as-a-dependency)的 `send` 方法中，丢失消息的概率为 0.1%。

```ts [test/simulated-network.ts]
send(deliver: () => void): void {
  const { lost, delay } = this.random.span('message', () => ({
    lost: this.random.bool(0.001),
    delay: this.random.int(1, 100),
  }))
  expect.sometimes(lost, 'a lost message')
  if (!lost) {
    setTimeout(deliver, delay)
  }
}
```

如果所有重复运行都没有丢失消息，测试就会失败并抛出 `NeverReachedError`，其中会指出标签和运行次数。这样你就知道，测试没有检查预期的情况。可以提高该情况发生的概率，或增加重复次数。
