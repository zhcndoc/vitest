---
title: 在共享数据库中使用种子数据 | 配方
description: "在 `beforeAll` 或全局设置文件中生成随机数据行，使用相同的运行种子即可复现。"
---

# 在共享数据库中使用种子数据 {#seeded-data-in-a-shared-database}

测试经常共享由 `beforeAll` 钩子或全局设置文件创建的数据。如果这些数据是随机的，只有先复现数据才能复现失败。[`vi.createRandom`](/api/vi#vi-createrandom) 通过标签创建随机源，它产生的值只取决于本次运行的 [`seed`](/config/seed)、项目和标签。

## 单个文件的数据 {#data-for-a-file}

```ts [src/products.test.ts]
import { beforeAll, vi } from 'vitest'

beforeAll(async () => {
  const random = vi.createRandom('products')
  await db.products.insertMany(
    Array.from({ length: 20 }, () => ({
      sku: random.uuid(),
      price: random.int(1, 500),
    })),
  )
})
```

在每个文件中使用相同的标签都会得到相同的值。如果这些文件共享一个数据库，写入的数据行就会冲突。可以将套件名称作为第二个标签。

```ts
beforeAll(async ({}, task) => {
  // `task.fullName` is the path of the file, for example 'src/products.test.ts'
  const random = vi.createRandom('products', task.fullName)
  // ...
})
```

::: warning
请勿使用 `import.meta.filename` 作为标签。它是绝对路径，在不同的机器上会产生不同的值。
:::

## 整次运行的数据 {#data-for-the-whole-run}

[全局设置文件](/config/globalsetup)中没有 `vi`。请使用项目的 [`createRandom`](/api/advanced/test-project#createrandom)，并通过 `provide` 将值传给测试。

```ts [global-setup.ts]
import type { TestProject } from 'vitest/node'

export default async function setup({ createRandom, provide }: TestProject) {
  const random = createRandom('tenants')
  const tenantIds = [random.uuid(), random.uuid()]
  await db.tenants.insertMany(tenantIds.map(id => ({ id })))
  provide('tenantIds', tenantIds)
}

declare module 'vitest' {
  export interface ProvidedContext {
    tenantIds: string[]
  }
}
```

```ts [src/tenants.test.ts]
import { expect, inject, test } from 'vitest'

test('a tenant has no orders at the start', async () => {
  const [tenantId] = inject('tenantIds')
  expect(await db.orders.count({ tenantId })).toBe(0)
})
```

请始终用 `provide` 传递这些值。项目名称是种子的一部分，因此在有名称的[项目](/guide/projects)的测试中调用 `vi.createRandom('tenants')` 得到的值可能与根配置的全局设置不同。

## 持久化数据的数据库 {#a-database-that-keeps-its-data}

使用固定种子时，每次运行都会生成相同的数据行。如果数据库在两次运行之间保留数据，第二次运行就会因违反唯一键约束而失败。请在 `afterAll` 中移除这些数据行，或保持默认设置，让种子随机生成。
