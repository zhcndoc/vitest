---
title: restoreRandom | 配置
outline: deep
---

# restoreRandom <Version>5.2.0</Version> {#restorerandom}

- **类型：** `boolean`
- **默认值：** `false`

是否让 Vitest 在每个测试之前自动调用 [`vi.useRealRandom()`](/api/vi#vi-userealrandom)。这样，即使之前的测试调用了 [`vi.useFakeRandom()`](/api/vi#vi-usefakerandom) 且未恢复，每个测试也会从真实的 `Math.random`、`crypto` 和 `node:crypto` 函数开始运行。

```js [vitest.config.js]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    restoreRandom: true,
  },
})
```

Vitest 在 `beforeEach` 钩子之前恢复这些函数，因此可以在 `beforeEach` 钩子中调用 `vi.useFakeRandom()`。在文件顶层或 `beforeAll` 中调用该函数对测试没有影响。

Vitest 只恢复全局函数和 `node:crypto`。如果模块在加载时保存了模拟函数的引用，例如在设置文件调用 `vi.useFakeRandom()` 之后加载的 lodash，它仍会返回由种子生成的值。

此选项不能与 [`fakeRandom.enableGlobally`](/config/fakerandom#fakerandom-enableglobally) 一起使用。
