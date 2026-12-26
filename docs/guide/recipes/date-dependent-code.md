---
title: 依赖日期的代码 | 配方
description: "使用种子生成起始时间，发现只在某些日期才会出现的错误。"
---

# 依赖日期的代码 {#code-that-depends-on-the-date}

读取日期的代码通常只在特定时间出错，例如某个月的最后一天、2 月 29 日，或午夜前后的几分钟。如果用真实日期测试，只有恰好在这些日子运行时才能发现问题。通过设置 [`now` 范围](/guide/seeded-tests/fake-time#a-start-time-from-the-seed)，测试每次重复运行都可以从不同的时间开始。

```ts [src/invoice.js]
export function nextInvoiceDate(from = new Date()) {
  const next = new Date(from)
  next.setUTCMonth(next.getUTCMonth() + 1)
  return next
}
```

## 编写测试 {#the-test}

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

<<< ../seeded-tests/snippets/invoice-shrunk.ansi [输出]

100 个起始时间中有 3 个会导致失败。[缩减](/guide/seeded-tests/shrinking)会将起始时间向范围的起点移动，`Values` 显示能触发失败的最早时间。1 月 30 日生成的下一张账单会落在 3 月，因为不存在 2 月 30 日。

## 保留日期 {#keep-the-date}

修复问题后，使用这一日期添加一个新测试。将 `now` 设为固定值更容易阅读。

```ts
test('the next invoice after January 30 is in February', {
  fakeTimers: { now: new Date('2024-01-30') },
}, () => {
  expect(nextInvoiceDate().getUTCMonth()).toBe(1)
})
```

也可以将 `Keep` 行复制到测试的 [`seeds`](/guide/seeded-tests/kept-seeds#seeds) 选项中。

关于如何选择时间范围，请参阅[模拟时间](/guide/seeded-tests/fake-time#a-start-time-from-the-seed)。有关时区和并发测试的说明，请参阅[限制与规则](/guide/seeded-tests/limits-and-rules#fake-time)。
