---
title: 不依赖第三方库的基于属性的测试 | 配方
description: "使用 `context.random` 和普通函数构造嵌套和递归的测试输入，无需生成器库。"
---

# 不依赖第三方库的基于属性的测试

基于属性的测试通常需要具有一定结构的输入，例如表达式、JSON 值或树。[fast-check](https://fast-check.dev/) 等库通过组合器构造这些输入。使用 [`context.random`](/guide/seeded-tests/random-values) 后，普通函数就能完成相同的工作，并且 Vitest 的[种子](/config/seed)和[缩减](/guide/seeded-tests/shrinking)对每个值都有效。

如果你已经有 fast-check 生成器并希望继续使用，请参阅[使用 fast-check 进行基于属性的测试](/guide/recipes/property-based-seed)。

## 用函数编写生成器 {#generators-as-functions}

在这个配方中，生成器是接收随机源并返回一个值的函数。

```ts
import type { RandomSource } from 'vitest'

type Gen<T> = (random: RandomSource) => T

const anyName: Gen<string> = random => random.string({ max: 8 })
const anyAge: Gen<number> = random => random.int(0, 120)
```

要生成更大的值，可以调用各组成部分的生成器。如果要从多个生成器中选一个，请用 [`random.pick`](/api/random#pick) 选取并调用它。这就相当于组合器库中的 one-of。

```ts
const anyPrimitive: Gen<unknown> = random =>
  random.pick<Gen<unknown>>([
    () => null,
    random => random.bool(),
    random => random.int(-1000, 1000),
    random => random.string({ max: 8 }),
  ])(random)
```

缩减时，`pick` 会倾向于选择第一个元素，因此请将最简单的生成器放在最前面。若要提高某些生成器被选中的概率，可以用相同的方式调用 [`random.weighted`](/api/random#weighted)。

```ts
const anyPrimitive: Gen<unknown> = random =>
  random.weighted<Gen<unknown>>([
    [() => null, 1],
    [random => random.int(-1000, 1000), 4],
    [random => random.string({ max: 8 }), 4],
  ])(random)
```

## 递归值 {#recursive-values}

树等递归值可通过调用自身的函数生成。该函数接收深度参数，层级越深，生成节点的概率越低，从而使树保持较小的规模。

```ts
import type { RandomSource } from 'vitest'

type Expr =
  | { type: 'number'; value: number }
  | { type: 'add' | 'multiply'; left: Expr; right: Expr }
  | { type: 'negate'; operand: Expr }

function anyExpr(random: RandomSource, depth = 0): Expr {
  return random.span('expr', () => {
    if (!random.bool(0.8 ** depth)) {
      return { type: 'number', value: random.int(-100, 100) }
    }
    return random.pick<(random: RandomSource) => Expr>([
      random => ({ type: 'number', value: random.int(-100, 100) }),
      random => ({
        type: random.pick(['add', 'multiply'] as const),
        left: anyExpr(random, depth + 1),
        right: anyExpr(random, depth + 1),
      }),
      random => ({ type: 'negate', operand: anyExpr(random, depth + 1) }),
    ])(random)
  })
}
```

- 每深入一层，生成节点的概率就乘以 `0.8`，因此深度为 0 时概率为 1，深度为 1 时为 0.8，深度为 2 时为 0.64，以此类推。这个系数决定树的规模，系数越大，树就越深、越大。
- `depth < 3` 这样的截断条件同样能让树停止增长，但此时树的深度不会超过 3，而且在达到上限之前，每一层生成节点的概率都相同。
- 缩减会使 `bool` 返回假值，因此节点可以缩减为叶子。
- 每个表达式都是一个带有相同标签的 [span](/api/random#span)。这样，缩减可以用内部的表达式替换外层表达式，例如将 `add(negate(3), 7)` 替换为 `negate(3)`。

为了选取合适的系数，可以生成一些值并统计节点数。以上面的表达式为例，系数为 `0.5` 时平均约有 2.6 个节点，为 `0.8` 时平均约有 3.7 个。要检查重复运行时是否覆盖了较大的值，可以添加 [`expect.sometimes`](/guide/seeded-tests/many-seeds#check-that-the-seeds-reach-a-case)，例如 `expect.sometimes(countNodes(expr) >= 10, 'a large expression')`。

## 在哪里使用 span {#where-to-put-a-span}

缩减会改变测试读取的随机数。[span](/api/random#span) 用来标记构成一个值的所有数字，这样缩减就能将该值作为一个整体移除或简化，并且保留后续各值的含义。请在已知值的结构的位置使用 span，也就是在调用处使用。适用情况如下。

- 多次调用共同生成一个值，例如一个用户的各个字段，或一个节点的类型及其子节点。
- 该值应在缩减结果的 `Keep` 行中有一个名称，以便[将它保留为示例](/guide/seeded-tests/kept-seeds#examples)。

以下两种用法没有帮助。

- **包装单次调用。** `random.int()` 这样的调用本身就构成输入的一个部分。
- **在通用辅助函数内部使用共用标签。** 例如，某个 `oneOf` 辅助函数用 `random.span('oneOf', ...)` 包装每个选项。这会让所有值共用同一个标签，因而缩减可以用一个值内部的任意其他值来替换它，即使两者的类型不同。`Keep` 行也无法为这些值命名。

[`random.many`](/api/random#many) 已将每个元素单独划分为一个部分，因此只有需要为某个元素命名时，才需要为它添加 span。

## 从 fast-check 迁移 {#from-fast-check}

| fast-check                        | `context.random`                                                                                                                                                  |
| --------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `fc.integer({ min, max })`        | `random.int(min, max)`                                                                                                                                            |
| `fc.constantFrom(a, b, c)`        | `random.pick([a, b, c])`                                                                                                                                          |
| `fc.oneof(arbA, arbB)` | `random.pick([genA, genB])(random)`，如需指定权重则使用 `random.weighted` |
| `fc.record({ a: arbA, b: arbB })` | `random.span('label', () => ({ a: genA(random), b: genB(random) }))`                                                                                              |
| `fc.array(arb, { maxLength })`    | `random.many('label', () => gen(random), { max })`                                                                                                                |
| `fc.letrec`、`depthSize` | 带有[深度](#recursive-values)参数且会调用自身的函数 |
| `fc.double()` | `random.float(-Number.MAX_VALUE, Number.MAX_VALUE, { spread: 'magnitude', edgeCases: true })`（[float](/api/random#float)）。使用随机选取的方式加入 `NaN` 和 `±Infinity` |
| `fc.bigInt({ min, max })`         | `random.bigint(min, max, { edgeCases: true })` ([bigint](/api/random#bigint))                                                                                     |
| `arb.map(f)`                      | `f(gen(random))`                                                                                                                                                  |
| `arb.filter(f)` | 构造合法的值，或在循环中重新生成。请参阅[无法直接构造时的处理方法](/guide/seeded-tests/random-values#when-you-cannot-build-it) |

均匀分布的 `random.float(min, max)` 几乎不会返回极大或极小的浮点数，因此当被测代码必须处理任意数字时，请使用 `spread: 'magnitude'`。

fast-check 通过 `size` 和 `depthSize` 选项设置生成值的大小，这些选项都有默认值。`random` 没有大小选项，因为大小由生成器中的系数决定。迁移递归生成器时，请将它生成的值的大小与 fast-check 生成器的结果进行比较。

### 缩减 {#shrinking}

fast-check 直接缩减值。每个 arbitrary 都有一个缩减器，用来返回同类型的更简单的值。Vitest 则缩减测试所读取并保存在[重放记录](/guide/seeded-tests/kept-seeds#seeds)中的随机数，再用更简单的数字重新运行生成器。这会带来 3 个影响。

- 普通函数无需编写缩减器。无论是 `map`、循环重新取值，还是依赖先前值的另一个值，都能通过重新执行相同代码实现缩减。
- 缩减后的值一定是生成器能够产生的值，因此不会违反生成器中的过滤条件或规则。
- 缩减时可见的结构来自 `span` 和 `many`，简单值来自 `pick` 的第一个元素和接近 0 的数字。如果没有 span，删除一个数字就可能改变后续所有数字的含义。
