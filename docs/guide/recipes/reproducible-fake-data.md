---
title: 可复现的模拟数据 | 配方
description: "用测试种子生成 faker 数据，以便复现失败并通过缩减简化数据。"
---

# 可复现的模拟数据 {#reproducible-fake-data}

[faker](https://fakerjs.dev/) 可以生成逼真的姓名、电子邮件地址、住址等。如果 faker 从 [`context.random`](/guide/seeded-tests/random-values) 读取随机数，使用相同的 [`seed`](/config/seed) 就能生成相同的数据，[缩减](/guide/seeded-tests/shrinking)也能简化这些数据。

## faker 夹具 {#a-faker-fixture}

通过[夹具](/guide/test-context#extend-test-context)为每个测试新建一个 `Faker` 实例，并传入一个从随机源读取数字的 `randomizer`。

```ts [test/faker.ts]
import type { RandomSource } from 'vitest'
import { base, en, Faker } from '@faker-js/faker'
import { test as baseTest } from 'vitest'

export function createFaker(random: RandomSource) {
  return new Faker({
    locale: [en, base],
    randomizer: {
      next: () => random.float(),
      seed: () => {}, // the random source already has a seed
    },
  })
}

export const test = baseTest.extend('faker', ({ random }) => createFaker(random.fork('faker')))
```

将每个值放入一个 [`span`](/api/random#span) 中，让输出显示生成的值，省略底层数字。

```ts [src/display-name.test.ts]
import { expect } from 'vitest'
import { test } from '../test/faker.js'

test('a display name has at most 20 characters', { repeats: 49, shrink: true }, ({ faker, random }) => {
  const name = random.span('name', () => faker.person.fullName())
  expect(name.length).toBeLessThanOrEqual(20)
})
```

如果姓名过长，缩减会将其变短，摘要的 `Keep` 行会显示一个长度为 21 个字符的姓名作为示例。

```sh
       Keep  examples: [{ name: 'Aaliyah Abbott-Abbott' }]
```

::: warning
请勿修改该包导出的共享 `faker` 实例。[并发](/api/test#test-concurrent)测试使用同一个实例，因此生成的值会取决于调用顺序。
:::

## 不要只给 faker 传入种子 {#do-not-give-faker-only-a-seed}

faker 除了接受 `randomizer` 之外，也接受数字种子。

```ts
// shrinking cannot simplify these values
new Faker({ locale: [en, base], seed: random.fork('faker').uint32() })
```

如果传入种子，faker 会使用自己的生成器生成值。使用相同的种子依然可以生成相同的数据，但缩减只能改变种子，更换种子后得到的是另一个未必更简单的姓名。在上面的测试中，缩减会停在 `'Mrs. Leonora Balistreri'` 这样的姓名上，`Keep` 行会保留种子，无法直接给出示例。

```sh
       Keep  examples: [{ name: 'Aaliyah Abbott-Abbott' }] # [!code --]
       Keep  seeds: ['3383e0359994b954:AQEBBWZha2VyAQGzsQI'] # [!code ++]
```

## 测试外部的数据 {#data-outside-of-tests}

在 `beforeAll` 钩子或设置文件中，使用 [`vi.createRandom`](/api/vi#vi-createrandom) 创建实例。

```ts
import { beforeAll, vi } from 'vitest'
import { createFaker } from '../test/faker.js'

let products: string[]

beforeAll(() => {
  const faker = createFaker(vi.createRandom('products'))
  products = Array.from({ length: 20 }, () => faker.commerce.productName())
})
```

使用相同的种子运行会生成相同的商品。这些值来自整次运行的种子，不受单个测试种子的影响，因此缩减不会改变它们。
