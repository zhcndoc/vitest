---
title: 模拟时间 | 种子测试
outline: deep
---

# 模拟时间 {#fake-time}

读取时钟的代码会在不同的时间产生不同的结果。这样的测试可能在平年每天都通过，到了 2 月 29 日却失败，也可能在你的机器上通过，却在午夜启动的 CI 作业中失败。测试选项 [`fakeTimers`](/api/test#faketimers) 为测试的每次运行提供独立的[模拟时钟](/guide/mocking/timers)，让测试本身决定时间，避免受实际运行日期影响。

::: code-group

```ts [src/debounce.test.ts]
import { expect, test, vi } from 'vitest'
import { debounce } from './debounce.js'

test('a debounced search runs once', { fakeTimers: true }, () => {
  const search = vi.fn()
  const debounced = debounce(search, 300)
  debounced()
  debounced()
  vi.advanceTimersByTime(300)
  expect(search).toHaveBeenCalledTimes(1)
})
```

```js [src/debounce.js]
export function debounce(fn, delay) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}
```

:::

Vitest 会在测试的钩子和夹具执行前启动时钟，在它们执行完毕后恢复真实计时器。测试无需调用 `vi.useFakeTimers()`，也无需自行清理。

## 根据种子确定起始时间 {#a-start-time-from-the-seed}

固定的起始时间只能检查一个日期。为 `now` 设置范围后，测试种子会从范围内选择起始时间，每次[重复运行](/guide/seeded-tests/many-seeds)就能测试不同的日期。

::: code-group

```ts [src/invoice.test.ts]
import { expect, test } from 'vitest'
import { nextInvoiceDate } from './invoice.js'

test('the next invoice is in the next month', {
  repeats: 99,
  shrink: true,
  fakeTimers: {
    now: { min: new Date('2024-01-01'), max: new Date('2027-12-31') },
  },
}, () => {
  const month = new Date().getUTCMonth()
  expect(nextInvoiceDate().getUTCMonth()).toBe((month + 1) % 12)
})
```

```js [src/invoice.js]
export function nextInvoiceDate() {
  const date = new Date()
  date.setUTCMonth(date.getUTCMonth() + 1)
  return date
}
```

:::

使用 100 个起始时间足以找到一个导致失败的日期。

<<< ./snippets/invoice-shrunk.ansi [输出]

启用[缩减](/guide/seeded-tests/shrinking)后，`Values` 行会显示范围内能导致失败的最早起始时间。`nextInvoiceDate` 将月份加 1，但由于不存在 2 月 30 日，日期就会进入 3 月。无论哪天执行报告中的重放命令，时钟都会从失败时的时间开始。

请选择与测试数据中的日期相符的范围。Vitest 会更频繁地选取每月的第一天和最后一天、午夜以及一天中的最后一毫秒。

如果未设置 `now` 选项，时钟就从真实时间开始。当测试结果取决于日期时，请设置 `now`。

## 异步代码 {#async-code}

在测试主动推进之前，模拟时钟会停在原地。如果代码在 Promise 中等待计时器，就会遇到问题。测试等着 Promise 完成，Promise 等着计时器触发，却没有任何代码推进时钟。

使用 `tickMode: 'nextTimerAsync'` 时，每当测试进入等待状态，时钟就会自动前进到下一个计时器触发的时间。

:::code-group
```ts [src/retry.test.ts]
import { expect, test, vi } from 'vitest'
import { retry } from './retry.js'

test('waits 1 second before the next attempt', {
  fakeTimers: { tickMode: 'nextTimerAsync' },
}, async () => {
  const save = vi.fn()
    .mockRejectedValueOnce(new Error('busy'))
    .mockResolvedValue('saved')

  const result = await retry(save, { delay: 1000 })

  expect(result).toBe('saved')
  expect(save).toHaveBeenCalledTimes(2)
})
```

```js [src/retry.js]
export async function retry(fn, { delay }) {
  for (;;) {
    try {
      return await fn()
    }
    catch {
      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }
}
```
:::

测试无需实际等待，模拟时钟上却已经过了一秒。该选项的效果与在测试开始时调用 [`vi.setTimerTickMode('nextTimerAsync')`](/guide/mocking/timers#tick-modes) 相同。

关于时区、已处于模拟状态的计时器和并发测试的规则，请参阅[限制与规则](/guide/seeded-tests/limits-and-rules#fake-time)。
