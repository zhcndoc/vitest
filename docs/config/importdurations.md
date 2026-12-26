---
title: importDurations | 配置
outline: deep
---

# importDurations <Version>5.2.0</Version> {#importdurations}

- **类型：**

```ts
interface ImportDurationsOptions {
  /**
   * When to print import breakdown to CLI terminal.
   * - false: Never print (default)
   * - true: Always print
   * - 'on-warn': Print only when any import exceeds warn threshold
   */
  print?: boolean | 'on-warn'
  /**
   * Fail the test run if any import exceeds the danger threshold.
   * When enabled and threshold exceeded, breakdown is always printed.
   * @default false
   */
  failOnDanger?: boolean
  /**
   * Maximum number of imports to collect and display.
   */
  limit?: number
  /**
   * Duration thresholds in milliseconds for coloring and warnings.
   */
  thresholds?: {
    /** Threshold for yellow/warning color. @default 100 */
    warn?: number
    /** Threshold for red/danger color and failOnDanger. @default 500 */
    danger?: number
  }
}
```

- **默认值:** `{ print: false, failOnDanger: false, limit: 0, thresholds: { warn: 100, danger: 500 } }`（如果 `print` 或 UI 启用，`limit` 为 10）

配置导入持续时间收集和显示。

`print` 选项控制 CLI 终端输出。`limit` 选项控制收集和显示多少个导入。[Vitest UI](/guide/ui#import-breakdown) 始终可以切换细分显示，无论 `print` 设置如何。

- 自身：导入模块所花费的时间，不包括静态导入；
- 总计：导入模块所花费的时间，包括静态导入。注意，这不包括当前模块的 `transform` 时间。

<img alt="终端中导入细分的示例" src="/reporter-import-breakdown.png" img-dark />
<img alt="终端中导入细分的示例" src="/reporter-import-breakdown-light.png" img-light />

注意，如果文件路径太长，Vitest 将在开头截断它，直到符合 45 个字符的限制。

## importDurations.print {#importdurations-print}

- **类型:** `boolean | 'on-warn'`
- **默认值：** `false`

控制测试完成后何时将导入细分打印到 CLI 终端。这仅适用于 [`default`](/guide/reporters#default)、[`verbose`](/guide/reporters#verbose) 或 [`tree`](/guide/reporters#tree) 报告器。

- `false`：永不打印细分
- `true`：始终打印细分
- `'on-warn'`：仅当任何导入超过 `thresholds.warn` 值时打印

## importDurations.failOnDanger {#importdurations-failondanger}

- **类型：** `boolean`
- **默认值：** `false`

如果任何导入超过 `thresholds.danger` 值，则失败测试运行。当启用且超过阈值时，无论 `print` 设置如何，始终打印细分。

这对于在 CI 中强制实施导入性能预算很有用：

```bash
vitest --importDurations.failOnDanger
```

## importDurations.limit {#importdurations-limit}

- **类型：** `number`
- **默认值:** `0`（如果 `print`、`failOnDanger` 或 UI 启用，则为 `10`）

在 CLI 输出、[Vitest UI](/guide/ui#import-breakdown) 和第三方报告器中收集和显示的最大导入数。

## importDurations.thresholds {#importdurations-thresholds}

- **类型:** `{ warn?: number; danger?: number }`
- **默认值:** `{ warn: 100, danger: 500 }`

用于着色和警告的持续时间阈值（毫秒）：

- `warn`：黄色/警告颜色的阈值（默认：100ms）
- `danger`：红色/危险颜色和 `failOnDanger` 的阈值（默认：500ms）

::: info
如果至少有一个文件加载时间长于 `danger` 阈值，[Vitest UI](/guide/ui#import-breakdown) 会自动显示导入细分。
:::
