---
title: fakeRandom | 配置
outline: deep
---

# fakeRandom <Version>5.2.0</Version> {#fakerandom}

- **类型：** `{ enableGlobally?: boolean }`

[`vi.useFakeRandom()`](/api/vi#vi-usefakerandom) 的选项。

## fakeRandom.enableGlobally

- **类型：** `boolean`
- **默认值：** `false`

是否让 Vitest 在导入设置文件和测试文件前自动调用 [`vi.useFakeRandom()`](/api/vi#vi-usefakerandom)。启用后，整个文件中的 `Math.random`、`crypto` 和 `node:crypto` 都会返回由 [`seed`](/config/seed) 选项生成的值，包括 lodash 和 `uuid` 等在加载时保存这些函数引用的库。

```js [vitest.config.js]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    fakeRandom: {
      enableGlobally: true,
    },
  },
})
```

如果测试调用了 [`vi.useRealRandom()`](/api/vi#vi-userealrandom)，Vitest 会在下一个测试之前再次调用 `vi.useFakeRandom()`。

如果配置中没有设置 [`seed`](/config/seed)，每次运行都会得到新值。对于每次运行都必须相同的值，例如快照中的 ID，请在配置中设置 `seed`。

模块会保留加载时获取的函数。因此，即使调用了 `vi.useRealRandom()`，保存了模拟函数的模块仍会返回根据种子生成的值。在 Vitest 导入设置文件之前加载的模块（例如在自定义[环境](/config/environment)中加载的模块）仍会返回真实值。有关模拟函数无法复现的其他值，请参阅 [`vi.useFakeRandom`](/api/vi#vi-usefakerandom)。

该选项不能与 [`restoreRandom`](/config/restorerandom) 一起使用。

::: warning
在 Node.js 22 和浏览器模式下，Vitest 无法判断是哪个[并发测试](/api/test#test-concurrent)调用了这些函数，因此模拟函数会在并发测试和套件中抛出错误。在这些环境的并发测试中，请使用 [`context.random`](/guide/test-context#random)，或通过测试选项 [`fakeRandom: false`](/api/test#fakerandom) 使用真实函数。在 Node.js 24 及更高版本中，每个并发测试都有自己的值。请参阅[并发测试](/guide/test-context#concurrent-tests)。

同时运行的钩子（参阅 [`sequence.hooks`](/config/sequence#sequence-hooks)）共享其所属测试的值，因此无论使用哪个 Node.js 版本，模拟函数在这些钩子中都会抛出错误。
:::
