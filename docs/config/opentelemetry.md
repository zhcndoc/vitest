---
title: openTelemetry | 配置
outline: deep
---

# openTelemetry <Version>5.2.0</Version> {#opentelemetry}

- **类型：**

```ts
interface OpenTelemetryOptions {
  enabled: boolean
  /**
   * A path to a file that exposes an OpenTelemetry SDK for Node.js.
   */
  sdkPath?: string
  /**
   * A path to a file that exposes an OpenTelemetry SDK for the browser.
   */
  browserSdkPath?: string
}
```

- **默认值:** `{ enabled: false }`
- **CLI:** `--openTelemetry`, `--openTelemetry.enabled`

此选项控制 [OpenTelemetry](https://opentelemetry.io/) 支持。如果 `enabled` 设置为 `true`，Vitest 会在主线程中以及每个测试文件之前导入 SDK 文件。

::: danger 性能顾虑
OpenTelemetry 可能会显著影响 Vitest 性能；仅在本机调试时启用它。
:::

你可以与 Vitest 一起使用 [自定义服务](/guide/open-telemetry) 来定位哪些测试或文件拖慢了你的测试套件。

对于浏览器模式，请参阅 OpenTelemetry 指南的 [浏览器模式](/guide/open-telemetry#browser-mode) 部分。

## openTelemetry.enabled {#opentelemetry-enabled}

- **类型：** `boolean`
- **默认值：** `false`
- **CLI:** `--openTelemetry.enabled`

启用 OpenTelemetry 追踪。

## openTelemetry.sdkPath {#opentelemetry-sdkpath}

- **类型：** `string`
- **CLI:** `--openTelemetry.sdkPath=<path>`

`sdkPath` 相对于项目的 [`root`](/config/root) 解析，并应指向一个将已启动的 SDK 实例作为默认导出暴露的模块。例如：

::: code-group

```js [otel.js]
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node'
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-proto'
import { NodeSDK } from '@opentelemetry/sdk-node'

const sdk = new NodeSDK({
  serviceName: 'vitest',
  traceExporter: new OTLPTraceExporter(),
  instrumentations: [getNodeAutoInstrumentations()],
})

sdk.start()
export default sdk
```

```js [vitest.config.js]
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    openTelemetry: {
      enabled: true,
      sdkPath: './otel.js',
    },
  },
})
```

:::

::: warning
重要的是 Node 能够处理 `sdkPath` 内容，因为它不会被 Vitest 转换。请参阅 [指南](/guide/open-telemetry) 了解如何在 Vitest 内部使用 OpenTelemetry。
:::

## openTelemetry.browserSdkPath {#opentelemetry-browsersdkpath}

- **类型：** `string`
- **CLI:** `--openTelemetry.browserSdkPath=<path>`

指向某个模块的路径，该模块将已启动的浏览器版 OpenTelemetry SDK 作为默认导出。路径相对于项目的 [`root`](/config/root) 解析。只有设置此选项后，Vitest 才会收集浏览器运行时的追踪数据。示例请参阅 OpenTelemetry 指南的[浏览器模式](/guide/open-telemetry#browser-mode)部分。
