---
title: fsModuleCachePath | 配置
outline: deep
---

# fsModuleCachePath <Version>5.0.0</Version>

- **类型：** `string`
- **默认值：** `'node_modules/.vitest-cache'`（从工作区根目录解析）
- **CLI：** `--fsModuleCachePath=<path>`

[`fsModuleCache`](/config/fsmodulecache) 的存储目录。

可以按项目设置此选项。未覆盖此选项的项目会使用根配置中的缓存目录。

默认情况下，Vitest 将缓存保存在工作区根目录的 `node_modules` 中。使用不同锁文件的包可以共享一个缓存目录，Vitest 会在其中为每个锁文件保留[独立的子目录](/config/fsmodulecache)。

如果配置文件和 CLI 都未设置此选项，Vitest 会从 `VITEST_FS_MODULE_CACHE_PATH` 环境变量读取它。相对路径以[根目录](/config/root)为基准解析。

```ts
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    fsModuleCache: true,
    fsModuleCachePath: 'node_modules/.vitest-cache',
  },
})
```
