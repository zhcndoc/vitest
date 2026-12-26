---
title: 随机值 | 种子测试
outline: deep
---

# 随机值 {#random-values}

每个测试都有自己的随机源 [`context.random`](/api/random)。在原本会用常量的地方，改为从随机源取值。

```ts [src/date.test.ts]
import { expect, test } from 'vitest'

test('a time survives a round trip through ISO text', ({ random }) => {
  const time = random.int(0, Date.UTC(2100, 0, 1))
  expect(Date.parse(new Date(time).toISOString())).toBe(time)
})
```

`random.int(0, Date.UTC(2100, 0, 1))` 每次运行都返回不同的时间，因此随着运行次数增加，测试会检查许多你不会手写的时间点。随机源还可以生成浮点数、BigInt、布尔值、字符串、UUID、数组，并从列表中选取元素。所有方法的说明请参阅 [Random API](/api/random)。

## 断言的内容 {#what-to-assert}

使用固定输入的测试会将结果与手工算出的值进行比较。对于随机输入，你在测试运行前并不知道结果，也就无法直接写出 `toBe()` 的参数。可以改为断言一个对所有输入都成立的性质。多数使用随机值的测试都采用以下几种模式之一。

### 往返验证 {#a-round-trip}

许多函数成对出现，能相互还原，例如格式化和解析、编码和解码、序列化和反序列化、写入和读取。依次执行这两个函数后，应该得到最初的输入。

本页开头的测试就是一次往返验证。它无需预先写出任何时间对应的字符串。如果 `toISOString` 丢失了某些信息（例如毫秒），或 `Date.parse` 读取字符串的方式与 `toISOString` 写入的方式不一致，测试就会失败。

### 结果应满足的规则 {#a-rule-for-the-result}

你往往无法说出确切的结果，但能说明它必须具备哪些性质。排序后的数组包含与输入相同的元素，且每个元素都不小于前一个元素。折扣不能让价格变成负数。账单分摊后，各份金额之和应等于总额。

::: code-group

```ts [src/bill.test.ts]
import { expect, test } from 'vitest'
import { splitBill } from './bill.js'

test('the shares add up to the total', { repeats: 99 }, ({ random }) => {
  const total = random.int(0, 100_000)
  const people = random.int(1, 10)

  const shares = splitBill(total, people)

  expect(shares).toHaveLength(people)
  expect(shares.reduce((sum, share) => sum + share, 0)).toBe(total)
})
```

```js [src/bill.js]
// the first shares get one more cent until the rest is used up
export function splitBill(total, people) {
  const share = Math.floor(total / people)
  const rest = total - share * people
  return Array.from({ length: people }, (_, i) => (i < rest ? share + 1 : share))
}
```

:::

好的规则应该能识别错误的结果。如果只检查长度，每份金额全为零也能通过，因此测试还会检查总和。第二条规则能找出对每份金额都四舍五入的 `splitBill` 实现。按这种算法，2 个人平分 1 分钱会得到 2 份各 1 分钱的结果。

如果一条规则不足以描述结果，就试着找几条能共同描述结果的规则。

### 与简单模型得出相同的结果 {#the-same-result-as-a-simple-model}

代码之所以复杂，往往是因为需要追求速度，或采用了特殊的数据存储形式。此时通常很容易写出给出相同答案的简单版本，例如用 `Map` 模拟缓存、用 `Array.prototype.filter` 模拟搜索索引，或在重写时使用原来的实现。向两者传入相同的输入，再比较返回值。

这种模式尤其适合随机操作序列。下面的测试生成一个步骤列表，将每一步分别应用于购物车和普通的 `Map`，并在每一步之后比较两者。

::: code-group

```ts [src/cart.test.ts]
import { expect, test } from 'vitest'
import { Cart } from './cart.js'

test('the cart counts its items', { repeats: 99 }, ({ random }) => {
  const cart = new Cart()
  const model = new Map<string, number>()

  const steps = random.many('steps', () => ({
    type: random.pick(['add', 'remove']),
    sku: random.pick(['apple', 'bread', 'milk']),
    quantity: random.int(1, 5),
  }))

  for (const step of steps) {
    if (step.type === 'add') {
      cart.add(step.sku, step.quantity)
      model.set(step.sku, (model.get(step.sku) ?? 0) + step.quantity)
    }
    else {
      cart.remove(step.sku)
      model.delete(step.sku)
    }
    const expected = [...model.values()].reduce((sum, quantity) => sum + quantity, 0)
    expect(cart.count).toBe(expected)
  }
})
```

```js [src/cart.js]
// keeps a running count, so that `count` does not loop over the items
export class Cart {
  #quantities = new Map()
  count = 0

  add(sku, quantity) {
    this.#quantities.set(sku, (this.#quantities.get(sku) ?? 0) + quantity)
    this.count += quantity
  }

  remove(sku) {
    this.count -= this.#quantities.get(sku) ?? 0
    this.#quantities.delete(sku)
  }
}
```

:::

由于每一步之后都会比较，一旦失败，测试就会停在导致购物车出错的那一步，无需等到一长串操作全部结束。

这些步骤来自一次带标签的 [`many`](/api/random#many) 调用，因此[缩减](/guide/seeded-tests/shrinking)可以逐一删除步骤。如果购物车本应减去商品数量，却只减了 1，缩减最终就只会保留触发该错误所需的 2 个步骤。

```ts
examples: [{
  steps: [
    { type: 'add', sku: 'milk', quantity: 2 },
    { type: 'remove', sku: 'milk', quantity: 1 },
  ],
}]
```

### 有效输入不会导致错误 {#no-error-for-a-valid-input}

最简单的断言是检查代码能否执行完毕。你无需知道结果，仍能发现崩溃和代码本不该抛出的错误。

::: code-group

```ts [src/layout.test.ts]
import { expect, test } from 'vitest'
import { layout } from './layout.js'

test('the layout accepts every list of widths', { repeats: 99 }, ({ random }) => {
  const widths = random.many('widths', () => random.int(1, 500))
  const columns = random.int(1, 4)
  expect(() => layout(widths, { columns })).not.toThrow()
})
```

```js [src/layout.js]
// puts the widths in rows of `columns` items
export function layout(widths, { columns }) {
  const rows = []
  for (let i = 0; i < widths.length; i += columns) {
    rows.push(widths.slice(i, i + columns))
  }
  return rows
}
```

:::

为不熟悉的代码添加随机输入时，可以先使用这个断言，之后再添加针对结果的规则。

### 应避免的错误 {#mistakes-to-avoid}

- **不要在断言中重复被测代码。** 如果测试采用与被测代码相同的公式来计算预期值，两者就会存在相同的错误，测试却能通过。请使用规则或更简单的模型。
- **不要为让测试通过而一再放宽规则。** 看似奇怪的输入引发的失败往往源于真实的错误。只有在测试之外代码绝不会收到某个输入时，才应该[排除该输入](#valid-inputs)。
- **不要混入种子无法控制的值。** 在测试中调用 `Math.random()` 或 `new Date()` 会给失败的运行引入无法通过种子复现的输入。请使用 `context.random`、[模拟随机函数](/guide/seeded-tests/fake-random)和[模拟时间](/guide/seeded-tests/fake-time)。
- **不要无意中让每个值都不同。** `random.int(0, 1_000_000)` 几乎不会连续 2 次返回同一个数字，因此只有出现 2 个相同 ID、姓名或价格时才会触发的错误就难以发现。如果相同的值很重要，可以从较短的列表中选取，例如 `random.pick(['Alice', 'Bob', 'Carol'])`。
- **不要指望大范围取值能自然覆盖边界。** 在 `random.int(0, 1000)` 中，平均每 1000 次调用才会出现一次 0。如果范围的边界值很重要，请使用 [`edgeCases: true`](/api/random#int)。如果你已有一个明确的值，请结合 [`examples`](/guide/seeded-tests/kept-seeds#examples) 和 [`span`](/api/random#span) 使用。
- **不要指望默认就会生成大型输入。** [`random.many()`](/api/random#many) 平均生成 5 个元素，因此需要 100 个元素才能触发的错误很少出现。如果大小很重要，请设置 `min`，例如 `random.many('jobs', fn, { min: 100 })`。这样缩减时也会保留至少 100 个元素。

## 有效输入 {#valid-inputs}

通常只有一部分可能的值是有效输入，例如 1 到 12 之间的月份、2 个不同的用户，或列表中存在的索引。请使用随机方法的参数和普通代码构造这些值。这样每次运行都能测试有效输入，[缩减](/guide/seeded-tests/shrinking)也只会生成有效值，因为它会用更接近 0 的数字重新执行同一段代码。

### 构造有效的值 {#build-a-valid-value}

**限制范围或大小。** 实现规则时，首先考虑利用方法的参数。

```ts
// a month from 1 to 12
const month = random.int(1, 12)

// a list with at least one item
const items = random.many('items', () => random.int(0, 99), { min: 1 })
```

**从有效值中选取。** 如果有效值不多，就将它们列出来。[`sample`](/api/random#sample) 从不同位置选取元素，因此得到的 2 个用户一定不同。要生成由不同值组成的列表，请设置 [`many`](/api/random#many) 的 `unique`。

```ts
const status = random.pick(['draft', 'sent', 'paid'])
const [sender, receiver] = random.sample(['Alice', 'Bob', 'Carol'], 2)
const ports = random.many('ports', () => random.int(1024, 65535), { unique: true })
```

**转换值。** 将任意值转换为结构正确的值。

```ts
// an even number from 0 to 100
const even = random.int(0, 50) * 2

// a range whose start is not after its end
const [start, end] = [random.int(0, 100), random.int(0, 100)].toSorted((a, b) => a - b)
```

**用一个值选择下一个值。** 后生成的值可以依赖先生成的值。缩减使列表变短时，索引也会从缩短后的列表范围内选取，因此仍然有效。

```ts
const items = random.many('items', () => random.int(0, 99), { min: 1 })
// an index that exists in this list
const index = random.int(0, items.length - 1)
```

**通过操作达到某种状态。** 有效状态是代码能够到达的状态。请用代码自身的操作构造状态，每一步都从当前状态允许的操作中选择。上面的[购物车测试](#the-same-result-as-a-simple-model)可能会尝试删除不在购物车中的商品。若要只删除购物车中已有的商品，请在执行该步骤时从模型中选取。

```ts
for (const step of steps) {
  if (step.type === 'remove' && model.size > 0) {
    // an item that the cart has now
    const sku = random.pick([...model.keys()])
    cart.remove(sku)
    model.delete(sku)
  }
  else {
    cart.add(step.sku, step.quantity)
    model.set(step.sku, (model.get(step.sku) ?? 0) + step.quantity)
  }
  // ...
}
```

### 也要测试无效值 {#test-the-invalid-values-too}

如果代码必须拒绝某些输入，测试这些输入就很有价值。请保留它们，并对错误进行断言。

```ts
import { expect, test } from 'vitest'

test('toFixed accepts up to 100 digits', { repeats: 99 }, ({ random }) => {
  const digits = random.int(0, 120)
  if (digits > 100) {
    expect(() => (1).toFixed(digits)).toThrow(RangeError)
  }
  else {
    expect((1).toFixed(digits)).toHaveLength(digits === 0 ? 1 : digits + 2)
  }
})
```

这样测试就能检查规则的正反两面。可以添加 [`expect.sometimes`](/guide/seeded-tests/many-seeds#check-that-the-seeds-reach-a-case)，检查重复运行是否覆盖了这两种情况。

### 无法直接构造时的处理方法 {#when-you-cannot-build-it}

有些规则难以在构造值时直接实现。此时可以采用以下 2 种方式之一。两者都会消耗运行次数或时间，因此适合用在大多数值都能满足的规则上。

**重新取值。** 在循环中不断读取值，直到找到符合要求的值。循环属于测试的一部分，因此相同的种子会复现相同的取值过程，缩减时也只会得到符合要求的值。

```ts
// a day from Monday to Friday
let day: Date
do {
  day = new Date(random.int(Date.UTC(2024, 0, 1), Date.UTC(2025, 0, 1)))
} while (day.getUTCDay() === 0 || day.getUTCDay() === 6)
```

每遇到一个不符合要求的值就需要多取一次，Vitest 不会限制循环次数。如果条件永远不成立，循环就会一直执行到测试超时。

**跳过本次运行。** 如果多个值的组合违反规则，请调用测试上下文中的 [`skip()`](/guide/test-context#skip)。对于使用了 [`repeats`](/guide/seeded-tests/many-seeds) 的测试，这只会跳过当前这次运行。

```ts
import { expect, test } from 'vitest'

test('Heron\'s formula gives a positive area', { repeats: 99 }, ({ random, skip }) => {
  const a = random.int(1, 100)
  const b = random.int(1, 100)
  const c = random.int(1, 100)
  skip(a + b <= c || a + c <= b || b + c <= a, 'not a triangle')
  const s = (a + b + c) / 2
  expect(s * (s - a) * (s - b) * (s - c)).toBeGreaterThan(0)
})
```

被跳过的运行没有进行任何测试，但仍会计入运行次数。这些随机边长中约有一半无法构成三角形，因此 100 次重复运行实际上只检查了约 50 个三角形。缩减会把跳过的输入视为不会导致失败的输入。有关 `skip()` 的其他影响，请参阅[重复运行](/guide/seeded-tests/limits-and-rules#repeats)。

不要用 `return` 代替 `skip()`。提前返回的运行会被视为通过，报告中也看不出它根本没有做任何检查。

## 运行种子 {#the-seed-of-the-run}

一次运行中的所有随机值均来自同一个种子。如果未设置 [`seed`](/config/seed) 选项，Vitest 会为每次运行生成一个新种子，并在摘要中输出它。

<<< ./snippets/run-seed.ansi [输出]

将这个种子传回 Vitest，即可再次得到相同的值，例如用来复现一次失败的运行。

```sh
vitest --seed 158412337095872
```

你也可以在配置中设置 [`seed`](/config/seed#a-new-seed-on-every-run)。这样每次运行都会使用相同的值。

::: warning
固定种子会让每次运行得到相同的值，因此测试不会检查新值，也就无法发现只有其他值才能触发的错误。

如果希望每次提交都测试新值，而重跑 CI 作业时使用相同的值，请将提交哈希用作种子。请参阅 [CI 中的种子](/config/seed#seeds-in-ci)。
:::

## 测试使用的值 {#the-values-of-a-test}

Vitest 为每个测试分配独立的种子。它根据运行种子及测试所在的位置推导出这个种子，所用信息包括项目、文件以及测试和所属各级套件的名称。

因此，一个测试使用的值与其他测试无关。你可以单独运行一个测试、打乱测试顺序或添加新测试，只要运行种子相同，该测试就仍会得到相同的值。只有重命名或移动测试时，这些值才会变化。完整列表请参阅[测试种子](/guide/seeded-tests/limits-and-rules#the-seed-of-a-test)。

## 派生随机源 {#forks}

随机源是一个数字序列，每次调用都会读取接下来的数字。如果在测试中间新增一次调用，此后每次调用都会得到不同的值，原本正在排查的失败也可能随之消失。

[派生随机源](/api/random#fork)是一个带标签的独立随机源。为测试的各个部分分别分配一个派生随机源，这样修改其中一部分就不会影响其他部分的值。

```ts
import { expect, test } from 'vitest'

test('JSON keeps users and orders', ({ random }) => {
  const users = random.fork('users')
  const orders = random.fork('orders')
  const data = {
    users: users.many('users', () => ({ id: users.uuid(), age: users.int(18, 99) })),
    // a new call in `orders` does not change the values of `users`
    orders: orders.many('orders', () => ({ items: orders.int(1, 5) })),
  }
  expect(JSON.parse(JSON.stringify(data))).toEqual(data)
})
```

## 测试之外的值 {#values-outside-of-tests}

在测试、为每个测试运行的钩子（`beforeEach`、`afterEach` 和 `aroundEach`）以及测试作用域的夹具中，都可以使用 `context.random`。为多个测试只执行一次的代码没有对应的单个测试，因而无法获取测试种子。此时可以用 [`vi.createRandom`](/api/vi#vi-createrandom) 根据标签创建随机源。

```ts
import { beforeAll, vi } from 'vitest'

beforeAll(async () => {
  const random = vi.createRandom('products')
  await db.products.insertMany(
    Array.from({ length: 20 }, () => ({ price: random.int(1, 500) })),
  )
})
```

在同一项目的每个文件中，相同标签都会产生相同的值，因此 2 个都请求 `'products'` 的文件会得到相同的 20 个价格。在[全局设置文件](/config/globalsetup)中，请使用 [`project.createRandom`](/api/advanced/test-project#createrandom)。

```ts [global-setup.ts]
import type { TestProject } from 'vitest/node'

export default function setup({ createRandom, provide }: TestProject) {
  provide('tenantId', createRandom('tenant').uuid())
}
```

这些值来自运行种子，与单个测试的种子无关，因此所有测试和每次重复运行得到的值都相同。

## 其他代码生成的值 {#values-of-other-code}

随机源可以控制测试自身生成的值。对于其他代码生成的随机值，请使用以下工具。

- 对于调用 `Math.random()` 或 `crypto.randomUUID()` 的代码，请参阅[模拟随机函数](/guide/seeded-tests/fake-random)。
- 对于 faker，请传入从随机源读取数字的 `randomizer`。请参阅[可复现的模拟数据](/guide/recipes/reproducible-fake-data)。
- 对于 fast-check 的生成器，请使用 [`random.draw`](/api/random#draw)。请参阅[使用 fast-check 进行基于属性的测试](/guide/recipes/property-based-seed)。若要用 `random` 自行编写这类生成器，请参阅[不依赖第三方库的基于属性的测试](/guide/recipes/random-generators)。
