# Vitest：`vi.hoisted` 与 `vi.mock` 的提升

## 简介

本 Demo 说明：在 Vitest 里用 `vi.mock` 模拟模块时，为什么有时**必须**配合 `vi.hoisted`；若把 `vi.fn()` 写在普通顶层变量里再交给 mock 工厂，测试文件**在加载阶段就会失败**。仓库里有一份「错误写法」对照文件，可用 `pnpm test:broken` 复现官方文档里提到的那类错误。

## 环境要求

- Node.js 18+（建议当前 LTS）
- pnpm（本仓库约定用 pnpm 装依赖）

## 运行

在项目根目录执行：

```bash
pnpm install
```

**正常通过的测试（推荐日常跑）：**

```bash
pnpm test
```

**故意失败的写法（对照「不用 hoisted」的后果）：**

```bash
pnpm test:broken
```

你会看到 Vitest 提示 mock 工厂被提升到文件顶部，以及 `ReferenceError: Cannot access 'mockFetchUser' before initialization`（或同类 TDZ 报错）。

**监听模式：**

```bash
pnpm test:watch
```

## 概念讲解

### 第一部分：`vi.mock` 会被提升

Vitest 会把 `vi.mock(...)` **提升到当前测试文件的顶部**，早于文件中普通的 `const` / `let` 执行顺序。因此，mock 的工厂函数里如果**直接引用**后面才声明的变量：

```ts
const mockFn = vi.fn()
vi.mock('./api', () => ({ fetchUser: mockFn }))
```

在工厂真正执行时，`mockFn` 可能还处于「声明了但未赋值」的暂时性死区（TDZ），于是运行时报错：**无法在初始化前访问 `mockFn`**。Vitest 也会在报错信息里链到官方文档关于「工厂内不要用顶层变量」的说明。

### 第二部分：`vi.hoisted` 在做什么

`vi.hoisted(() => ({ ... }))` 里的回调会和 `vi.mock` **同一套提升逻辑**一起执行，你在回调里创建的 `vi.fn()` 引用，在 mock 工厂和后面的测试用例里**是同一对象**，既不会 TDZ，也能正常 `expect(mock).toHaveBeenCalledWith(...)`。

正确模式示例（本仓库 `tests/with-hoisted.test.ts` 即如此）：

```ts
const { mockFetchUser } = vi.hoisted(() => ({
  mockFetchUser: vi.fn(),
}))

vi.mock('../src/api', () => ({
  fetchUser: mockFetchUser,
}))
```

### 第三部分：本仓库里的文件分工

- `src/api.ts`：被模拟的模块（示例里是 `fetchUser`）。
- `src/userService.ts`：业务代码，依赖 `api`，便于展示「整模块替换」的 mock。
- `tests/with-hoisted.test.ts`：**推荐写法**，被默认 `pnpm test` 包含。
- `tests/broken-no-hoisted.test.ts`：**故意错误**，被主配置 `vitest.config.ts` 排除，避免拖垮 `pnpm test`；用 `pnpm test:broken` + `vitest.broken.config.ts` 单独跑它。

## 完整示例

主流程代码（节选）：

```ts
// src/api.ts — 真实实现（测试里会整模块 mock 掉）
export async function fetchUser(id: string) {
  const res = await fetch(`https://api.example.com/users/${id}`)
  return (await res.json()) as { id: string; name: string }
}

// src/userService.ts
import { fetchUser } from './api'
export async function getUserName(id: string) {
  return (await fetchUser(id)).name
}
```

测试里用 `vi.hoisted` + `vi.mock` 后，无需真实网络即可断言调用参数与返回值，详见 `tests/with-hoisted.test.ts` 全文。

## 注意事项

- 若 mock 工厂**不引用**任何外层变量（例如直接返回字面量 `{ fetchUser: () => ... }`），有时不必 `hoisted`；一旦要把**同一个 `vi.fn`** 拿出来在 `it` 里配置或断言，就需要 `vi.hoisted`。
- 主配置排除 `broken-no-hoisted.test.ts` 是刻意设计：保证 CI 上 `pnpm test` 始终绿，同时保留可一键复现的「红」对照。

## 完整讲解（中文）

Vitest 和 Jest 一样，会对 `vi.mock` 做「提升」：编译或运行时相当于把 mock 注册挪到文件最前面。这样设计是为了先拦住对真实模块的加载，再执行你的测试。副作用是：**mock 工厂执行得很早**。如果你在工厂里写「去用文件后面那个 `const mock = vi.fn()`」，执行工厂的那一刻，那个 `const` 可能还没走完初始化，JavaScript 就会报「不能在初始化前访问」。这不是 Vitest 的 bug，而是语言里 `const` 暂时性死区的正常表现。

`vi.hoisted` 就是官方给的桥：它让你在**提升后的那一层作用域**里先创建好 `vi.fn()`（或其它要给工厂用的值），这样 mock 工厂运行时，引用的变量已经就绪，而且和测试里用的是**同一个函数实例**，后面 `mockResolvedValue`、`toHaveBeenCalledWith` 才对得上。

什么时候「不用 hoisted 就测不好」？典型场景是：**你要在测试用例里反复改同一个 mock 的行为、并断言调用记录**。这时必须把 `vi.fn` 放在 hoisted 里；若只写普通顶层变量，轻则在加载时报 TDZ，重则行为诡异（不同步的 mock 实例）。本 Demo 用 `pnpm test` 与 `pnpm test:broken` 一对命令，把「绿」与「红」分开，方便你对照文档自己跑一遍，印象会深很多。
