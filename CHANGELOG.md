# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

## [1.11.0](https://github.com/lzwme/fe-utils/compare/v1.10.1...v1.11.0) (2026-12-30)


### Features

* download 支持传入 AbortSignal 主动中断下载 ([bba053b](https://github.com/lzwme/fe-utils/commit/bba053b4bb037437176214df9772ccbe7115d42e))


### Bug Fixes

* **NLogger:** 防止日志目录不可写导致进程崩溃并支持动态关闭落盘 ([b2e46ee](https://github.com/lzwme/fe-utils/commit/b2e46eee2f0feece5d8090621c5fbc4769f768ff))

### [1.10.1](https://github.com/lzwme/fe-utils/compare/v1.10.0...v1.10.1) (2026-12-07)


### Bug Fixes

* 修复 cookie 原型污染、重定向限制与下载校验等问题 ([e89b4be](https://github.com/lzwme/fe-utils/commit/e89b4bebf3a50ccf8abbc4013c5d222894802bf7))
* 修复 retry 抛出 undefined、AES 密钥弱随机、cookie expires 与 WorkerPool 线程数等问题 ([eb8d0e7](https://github.com/lzwme/fe-utils/commit/eb8d0e70a5ec35b1d3451d3c52a7e52ae8d43bae))
* 修复代码审查发现的递归溢出、重定向与下载等问题 ([bd89b28](https://github.com/lzwme/fe-utils/commit/bd89b280ff5f809eb0840d3b05d627a0f1c0bd1c))
* 修复构建错误并对齐工具链至 TypeScript 6 ([3571b49](https://github.com/lzwme/fe-utils/commit/3571b49881221d86239dbc67843475d0208170f7))
* **download:** 分段下载失败不再空指针，单流下载错误与取消正确结束 ([cb97db0](https://github.com/lzwme/fe-utils/commit/cb97db02d98f37693997c22d3c99c03ba94aafa6))
* **LiteStorage:** reload 以磁盘数据为准，修复 removeItem 空指针与保存挂起 ([1e98c8c](https://github.com/lzwme/fe-utils/commit/1e98c8c95357a9c390e8fdf8dd1841b96d84e23a))
* **request:** GET 请求不再携带 body，修正相对 URL 与重定向解析 ([5fb0cc0](https://github.com/lzwme/fe-utils/commit/5fb0cc0f72e537e6e3638ef9a689ab980b66afb1))

## [1.10.0](https://github.com/lzwme/fe-utils/compare/v1.9.2...v1.10.0) (2025-12-16)


### Features

* **fs:** 新增 clearEmptyDir 方法 ([93f5fe7](https://github.com/lzwme/fe-utils/commit/93f5fe794944bc81581e859686ac4772c7552c85))
* LiteStorage 支持多实例管理和原子写入，增强错误处理； 新增 execFilePromisfy 方法以支持文件执行；添加 tryKillProcess 方法的单元测试 ([9498f1c](https://github.com/lzwme/fe-utils/commit/9498f1ce9c54acb556e338a4f765d01be3ba0836))
* **LRUCache:** 新增 has、updateOptions 方法 ([611aea6](https://github.com/lzwme/fe-utils/commit/611aea605ce204d2f46165d9647c62e8c1a4ecc9))

### [1.9.2](https://github.com/lzwme/fe-utils/compare/v1.9.1...v1.9.2) (2025-11-01)

### [1.9.1](https://github.com/lzwme/fe-utils/compare/v1.9.0...v1.9.1) (2025-11-01)

## [1.9.0](https://github.com/lzwme/fe-utils/compare/v1.8.3...v1.9.0) (2025-05-13)


### Features

* **request:** 新增 getRandomUA 函数 ([ad39859](https://github.com/lzwme/fe-utils/commit/ad398591545d30de812759088fd9f33efe3ada98))


### Bug Fixes

* **Request:** 修复 cookie 参数不生效问题；增加 setConfig 方法 ([b890bff](https://github.com/lzwme/fe-utils/commit/b890bffc37e0b4f7caecd6b1293a06a98e604525))

### [1.8.3](https://github.com/lzwme/fe-utils/compare/v1.8.2...v1.8.3) (2025-04-22)

### [1.8.2](https://github.com/lzwme/fe-utils/compare/v1.8.1...v1.8.2) (2025-01-23)


### Bug Fixes

* **createChildProcess:** 主动退出子进程时不发送 abort 信号 ([eb8886e](https://github.com/lzwme/fe-utils/commit/eb8886e4ddd9cdb95728c710f64e8b8579be1e1d))
* **LiteStorage:** 修复删除缓存项无效的问题 ([383fdc8](https://github.com/lzwme/fe-utils/commit/383fdc8a451e3ec9634ec585108996c0ef764ab2))

### [1.8.1](https://github.com/lzwme/fe-utils/compare/v1.8.0...v1.8.1) (2024-12-18)

## [1.8.0](https://github.com/lzwme/fe-utils/compare/v1.7.5...v1.8.0) (2024-12-17)


### Features

* **fs:** 新增 findFiles 文件查找函数，以满足简单的目录文件查找需求 ([84b1687](https://github.com/lzwme/fe-utils/commit/84b168745012d4200037ef417c7ec270b1a0db37))

### [1.7.5](https://github.com/lzwme/fe-utils/compare/v1.7.3...v1.7.5) (2024-07-24)


### Bug Fixes

* **cookie:** 修复 cookieParse 解析 value 包含 = 时会丢失后半部分的问题 ([bbc0914](https://github.com/lzwme/fe-utils/commit/bbc0914c5e9ccc25378717baec5eab1c24fed121))
* **request:** 修复 301 重定向不包含完整域名时会失败的问题 ([c9ad372](https://github.com/lzwme/fe-utils/commit/c9ad3720b13f2dabd975174e851d18a0f4ceada3))

### [1.7.4](https://github.com/lzwme/fe-utils/compare/v1.7.3...v1.7.4) (2024-07-24)


### Bug Fixes

* **cookie:** 修复 cookieParse 解析 value 包含 = 时会丢失后半部分的问题 ([bbc0914](https://github.com/lzwme/fe-utils/commit/bbc0914c5e9ccc25378717baec5eab1c24fed121))
* **request:** 修复 301 重定向不包含完整域名时会失败的问题 ([c9ad372](https://github.com/lzwme/fe-utils/commit/c9ad3720b13f2dabd975174e851d18a0f4ceada3))

### [1.7.3](https://github.com/lzwme/fe-utils/compare/v1.7.2...v1.7.3) (2024-05-04)

### [1.7.2](https://github.com/lzwme/fe-utils/compare/v1.7.1...v1.7.2) (2024-03-15)


### Bug Fixes

* 修复 color 导出导致的引用异常 ([12e1a4c](https://github.com/lzwme/fe-utils/commit/12e1a4c18004412f5af077458f2364f99aa3ede2))

### [1.7.1](https://github.com/lzwme/fe-utils/compare/v1.7.0...v1.7.1) (2024-03-15)


### Bug Fixes

* **LiteStorage:** 修复 setItem 方法 value 为数组时异常的问题 ([19cb525](https://github.com/lzwme/fe-utils/commit/19cb52530bcadda79bc1937bbf236923c0939ab1))
* **ReqFetch:** 浏览器环境下设置默认 prefixUrl 值，修复 pathname 格式的 api 请求异常的问题 ([e70a76e](https://github.com/lzwme/fe-utils/commit/e70a76e8385d9c5f2091cfc41808131483990582))

## [1.7.0](https://github.com/lzwme/fe-utils/compare/v1.6.0...v1.7.0) (2024-02-28)


### Features

* **TOTP:** 新增 TOTP 类，用于 Node.js 下简易的验证 2FA ([34a3d28](https://github.com/lzwme/fe-utils/commit/34a3d28380d1498d1ca92f3d3de48dca48e4e782))


### Bug Fixes

* **LiteStorage:** 修复 filepath 为目录时无效的问题 ([cd4842f](https://github.com/lzwme/fe-utils/commit/cd4842f479a13a40318d5fc3aa3e5e934b1f93a8))

## [1.6.0](https://github.com/lzwme/fe-utils/compare/v1.5.10...v1.6.0) (2024-01-16)


### Features

* 新增基于 fetch 的通用 API 请求简易封装类 ([82a1e83](https://github.com/lzwme/fe-utils/commit/82a1e834de8f6caf547536a4bd854f24c46e65e4))
* **cookie:** 新增 cookie 解析相关方法 ([9902d02](https://github.com/lzwme/fe-utils/commit/9902d02cc0d9d874c0b087b8fa65adbd13a9e1c0))
* **Logger:** 增加 trace 日志级别，用于调试跟踪更细粒度的日志 ([eddf027](https://github.com/lzwme/fe-utils/commit/eddf02734d11db77d06003a15cd5912cb750c544))

### [1.5.10](https://github.com/lzwme/fe-utils/compare/v1.5.9...v1.5.10) (2024-01-08)


### Bug Fixes

* **objects:** 优化 load json5 在 cjs 模式下的逻辑 ([50aba5f](https://github.com/lzwme/fe-utils/commit/50aba5f063d99fb63c1ec84814ece459e22290ec))

### [1.5.9](https://github.com/lzwme/fe-utils/compare/v1.5.8...v1.5.9) (2024-01-08)

### [1.5.8](https://github.com/lzwme/fe-utils/compare/v1.5.7...v1.5.8) (2023-12-07)


### Bug Fixes

* **LiteStorage:** remove debug code ([092f569](https://github.com/lzwme/fe-utils/commit/092f569d1491f70c6fd84dbc968a72192755151c))

### [1.5.7](https://github.com/lzwme/fe-utils/compare/v1.5.6...v1.5.7) (2023-12-07)

### [1.5.6](https://github.com/lzwme/fe-utils/compare/v1.5.5...v1.5.6) (2023-11-03)


### Bug Fixes

* **gitHasUnstagedChanges:** 增加 dir 输入参数，支持针对指定的文件或目录检测是否存在未提交的变更 ([915f78c](https://github.com/lzwme/fe-utils/commit/915f78cd9c700609ffcf535ae059c5b95de31a62))

### [1.5.5](https://github.com/lzwme/fe-utils/compare/v1.5.4...v1.5.5) (2023-08-18)


### Bug Fixes

* 修复 gitHasUnstagedChanges 方法返回值错误的问题 ([9dcc652](https://github.com/lzwme/fe-utils/commit/9dcc6529a05d0f71559a84e7a1a2a193bb4df9a2))

### [1.5.4](https://github.com/lzwme/fe-utils/compare/v1.5.4-0...v1.5.4) (2023-08-18)

### [1.5.4-0](https://github.com/lzwme/fe-utils/compare/v1.5.3...v1.5.4-0) (2023-08-18)

### [1.5.3](https://github.com/lzwme/fe-utils/compare/v1.5.2...v1.5.3) (2023-08-18)

### [1.5.2](https://github.com/lzwme/fe-utils/compare/v1.5.1...v1.5.2) (2023-06-29)


### Bug Fixes

* **LiteStorage:** 更新默认相对路径的取值规则 ([e3cd8c7](https://github.com/lzwme/fe-utils/commit/e3cd8c7d3e189e30d39cb1e7463bfdf070fb7caa))
* should export for httpLinkChecker ([d1bbaa4](https://github.com/lzwme/fe-utils/commit/d1bbaa45ead9e7d9934bddd93fdd8b891b17e3e3))

### [1.5.1](https://github.com/lzwme/fe-utils/compare/v1.5.0...v1.5.1) (2023-03-26)


### Features

* **request:** 新增 httpLinkChecker 方法；重构 Request 和 download 实现 ([b2121ce](https://github.com/lzwme/fe-utils/commit/b2121ce5664eb69307fc1c256cd5251388f38c6e))

## [1.5.0](https://github.com/lzwme/fe-utils/compare/v1.3.3...v1.5.0) (2023-03-07)


### Features

* 新增 LRUCache 工具类 ([10cec08](https://github.com/lzwme/fe-utils/commit/10cec083dbc5a6050e496a37696948b04b631dfe))
* **node/download:** 新增支持并发分段下载的 download 工具方法 ([6b57d2d](https://github.com/lzwme/fe-utils/commit/6b57d2dbc01804266c1ffdab78fcc02979cafd1f))
* **node/lib:** add WorkerPool.ts ([eab962b](https://github.com/lzwme/fe-utils/commit/eab962b604f87a8bf33bab6ef02dc5405b293029))
* **objects:** 新增 mergeArrayLike 方法，支持数组合并与去重 ([5a8561c](https://github.com/lzwme/fe-utils/commit/5a8561cd55230bb3cc911470d9f9bc8ff041fea1))


### Bug Fixes

* **request:** 支持 302 跳转的最终请求返回 ([686d2a8](https://github.com/lzwme/fe-utils/commit/686d2a8caac33169eed0d9f2afbca1f7ed1bd421))
* **rmrf:** 文件夹删除后移除空目录 ([71c46b3](https://github.com/lzwme/fe-utils/commit/71c46b34c7df9279dff917363d5bde9946292cb0))

## [1.4.0](https://github.com/lzwme/fe-utils/compare/v1.3.3...v1.4.0) (2023-02-18)


### Features

* 新增 LRUCache 工具类 ([10cec08](https://github.com/lzwme/fe-utils/commit/10cec083dbc5a6050e496a37696948b04b631dfe))
* **node/download:** 新增支持并发分段下载的 download 工具方法 ([6b57d2d](https://github.com/lzwme/fe-utils/commit/6b57d2dbc01804266c1ffdab78fcc02979cafd1f))
* **node/lib:** add WorkerPool.ts ([eab962b](https://github.com/lzwme/fe-utils/commit/eab962b604f87a8bf33bab6ef02dc5405b293029))
* **objects:** 新增 mergeArrayLike 方法，支持数组合并与去重 ([5a8561c](https://github.com/lzwme/fe-utils/commit/5a8561cd55230bb3cc911470d9f9bc8ff041fea1))


### Bug Fixes

* **rmrf:** 文件夹删除后移除空目录 ([71c46b3](https://github.com/lzwme/fe-utils/commit/71c46b34c7df9279dff917363d5bde9946292cb0))

### [1.3.3](https://github.com/lzwme/fe-utils/compare/v1.3.2...v1.3.3) (2023-01-27)

### [1.3.2](https://github.com/lzwme/fe-utils/compare/v1.3.1...v1.3.2) (2022-11-25)

### [1.3.1](https://github.com/lzwme/fe-utils/compare/v1.3.0...v1.3.1) (2022-11-16)

## [1.3.0](https://github.com/lzwme/fe-utils/compare/v1.2.1...v1.3.0) (2022-11-15)


### Features

* **NLogger:** 增加日志文件自动清理支持 ([877bfef](https://github.com/lzwme/fe-utils/commit/877bfef414d3119b664a042548190c5b1e040196))

### [1.2.1](https://github.com/lzwme/fe-utils/compare/v1.2.0...v1.2.1) (2022-11-15)


### Bug Fixes

* 更新 md5 方法实现，计算完成后应主动释放创建的 stream 流 ([f5d99da](https://github.com/lzwme/fe-utils/commit/f5d99da200b45c6d19dcc9d25037cef812cb3b6a))

## [1.2.0](https://github.com/lzwme/fe-utils/compare/v1.1.0...v1.2.0) (2022-11-14)


### Features

* 新增 readJsonFile 和 readJsonFileSync 方法 ([bdf9b79](https://github.com/lzwme/fe-utils/commit/bdf9b7957179df499480f1098156ebdb18c48f0e))

## [1.1.0](https://github.com/lzwme/fe-utils/compare/v1.0.0...v1.1.0) (2022-09-27)


### Features

* add method isGitRepo ([184259e](https://github.com/lzwme/fe-utils/commit/184259e166b53c805befd1a4c0f697e45e8b5260))
* add semver.ts ([4ae2fe1](https://github.com/lzwme/fe-utils/commit/4ae2fe1d0ca5b4d7018fbb5ac189a447c350d4b2))

## [1.0.0](https://github.com/lzwme/fe-utils/compare/v0.0.5...v1.0.0) (2022-09-07)


### Features

* 新增 LiteStorage 轻量级持久化存储类 ([b9165a8](https://github.com/lzwme/fe-utils/commit/b9165a8abe72b52ee46130ee1ab32a4916b3650f))
* add createFilter; enable tsconfig.strictNullChecks ([f8ce75b](https://github.com/lzwme/fe-utils/commit/f8ce75b7faea38df483ae37dc0c40bb8783013ac))
* add some util methods ([da33bfd](https://github.com/lzwme/fe-utils/commit/da33bfdb8946b295e09860da19a4423638447368))


### Bug Fixes

* 优化 assign 方法执行逻辑 ([e8928c9](https://github.com/lzwme/fe-utils/commit/e8928c994b77ef873ab2b1737911bab445fd1e5a))
* update for Logger ([c894c94](https://github.com/lzwme/fe-utils/commit/c894c9416bb10dab9c0765a47f1dfabfb3a02463))

### [0.0.5](https://github.com/lzwme/fe-utils/compare/v0.0.4...v0.0.5) (2022-07-28)


### Bug Fixes

* 修复 formatTimeCost 逻辑异常问题 ([6e7eebc](https://github.com/lzwme/fe-utils/commit/6e7eebc8bb7d0466f8b125717d7d937daa2b0b3e))

### [0.0.4](https://github.com/lzwme/fe-utils/compare/v0.0.3...v0.0.4) (2022-07-26)

### [0.0.3](https://github.com/lzwme/fe-utils/compare/v0.0.2...v0.0.3) (2022-07-26)


### Features

* 新增 setQuickEdit 和 tryKillProcess 方法 ([4dd7a00](https://github.com/lzwme/fe-utils/commit/4dd7a00074d2fd6761d677894ca72d5fca451dd8))
* 新增方法 writeToClipBoard ([d27a06b](https://github.com/lzwme/fe-utils/commit/d27a06b2ad2cdcc26fa6b076487d14761e72c03c))

### [0.0.2](https://github.com/lzwme/fe-utils/compare/v0.0.1...v0.0.2) (2022-07-22)


### Bug Fixes

* 更新 simpleAssgin 方法，防止循环依赖导致的异常 ([c2a6824](https://github.com/lzwme/fe-utils/commit/c2a68242638f65fb8ad8023330a39e626f6da369))

### 0.0.1 (2022-06-10)
