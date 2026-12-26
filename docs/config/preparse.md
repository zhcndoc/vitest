---
title: preParse | 配置
outline: deep
---

# preParse <Version>5.2.0</Version> <CRoot /> {#preparse}

- **类型：** `boolean`
- **默认值：** `false`
- **CLI:** `--preParse`

在运行之前解析测试规范。这会在不执行文件的情况下，跨所有文件应用 [`.only`](/api/test#test-only) 修饰符、[`-t`](/config/testnamepattern) 测试名称模式、[`--tags-filter`](/guide/test-tags#syntax)、[测试行](/api/advanced/test-specification#testlines) 和 [测试 ID](/api/advanced/test-specification#testids)。例如，如果只有一个测试标记了 `.only`，Vitest 将跳过所有文件中的其他所有测试。

::: tip
当使用 [`.only`](/api/test#test-only)、[`-t`](/config/testnamepattern) 标志或 [`--tags-filter`](/guide/test-tags#syntax) 时，推荐使用此选项。

无条件启用它可能会因为额外的解析步骤而减慢测试运行速度。
:::

::: warning
预解析使用静态分析（AST 解析），而不是执行你的测试文件。这意味着测试名称、标签和修饰符（`.only`、`.skip`、`.todo`）必须能够被静态分析。动态测试名称（例如，存储在变量中或从函数调用返回的名称）以及非字面量标签将无法被正确解析。

预解析时不会对 `.skipIf` 和 `.runIf` 中的条件求值。Vitest 会将这些测试视为可运行的测试，在运行文件时再检查条件。

```ts
// ✅ works — static string literal
test('adds numbers', () => {})

// ✅ works — static tags
test('my test', { tags: ['unit'] }, () => {})

// ❌ won't match correctly — dynamic name
const name = getName()
test(name, () => {})

// ❌ won't match correctly — dynamic tags
const tags = getTags()
test('my test', { tags }, () => {})
```

:::
