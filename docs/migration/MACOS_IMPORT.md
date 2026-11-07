# macOS 导入验收

固定参考版本的 `publish_directory` 仅支持 Linux `renameat2`。GitPort v0.1 增加
macOS 的 `renameatx_np` 与 `RENAME_EXCL`，保留文件描述符绑定、父目录身份复核、
目标存在时拒绝及失败保留暂存目录的规则，不回退到覆盖式 rename。
接口与目标已存在时的语义依据 [Apple 的 rename 手册源码](https://github.com/apple-oss-distributions/xnu/blob/main/bsd/man/man2/rename.2)，
函数声明与常量同时核对本机 Command Line Tools SDK 的 `usr/include/sys/stdio.h`。

2026-11-06 的真实主机演练使用独立配置、状态与空目标目录，经 HTTP 导入
`betterkite/GitPort` 私有仓库。GitHub REST 读取确认仓库 ID `1448360738`，克隆使用
主机已加载的 Ed25519 SSH key。服务未向 Git 传入 API token，也未修改全局 Git 配置。

操作 `f172c632090d451a9c219b3910b9e433` 依次记录 authorized、staging、clone_prepared、
published、registered、completed，结果绑定到项目 `52b93136983a538d894f64b759df0aca`。
远端当时的 main 为 `e75f54a9df10ad24020f93878daf327fd2564b71`，仅验证真实导入链路，
不把这个初始化提交当成 v0.1 产品代码。相同幂等请求返回原操作，没有再次克隆。

首轮隔离预览未继承 SSH agent，因此按预期留下 `ssh_unavailable` 失败记录；恢复正确的
进程环境后，新审阅计划完成导入。既有失败证据保留。本次没有创建或修改远端仓库内容。

这是主机 API / SSH 接受性验证，独立于容器里的浏览器回归夹具。Linux 加固容器的
`test_project_import.py` 同时覆盖原子目标冲突、Darwin ABI 分派与缺少原语时失败关闭；
真实 macOS 演练补充实际系统调用与文件系统行为证据。
