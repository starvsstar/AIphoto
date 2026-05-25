# 图片元信息查看与清理工具前端 UI

这是一个基于 React + Vite 的前端 UI 工程，用于复现“图片元信息查看与清理工具”的工作台界面。

## 已实现内容

- 图片处理工作台
- 状态统计卡片
- 图片任务表格
- 全部 / 未处理 / 已处理 / 处理失败 Tab
- 上传图片弹窗
- 图片详情抽屉
- 清理元信息抽屉
- 清理结果详情抽屉
- 上传单张或多张图片
- 模拟元信息读取
- 模拟字段清理
- 模拟清理后下载

## 重要说明

当前版本是前端 UI 复现版本，元信息读取和清理逻辑使用模拟数据。

后续接入真实能力时，建议替换以下部分：

1. `buildMetadata(file)`  
   替换为真实元信息读取接口。

2. `handleCleanComplete(imageId, selectedIds)`  
   替换为真实清理接口调用。

3. 批量下载  
   替换为后端 zip 打包下载或前端 zip 下载。

## 安装依赖

```bash
npm install
```

## 本地运行

```bash
npm run dev
```

启动后访问终端提示的本地地址，一般是：

```bash
http://localhost:5173
```

## 打包构建

```bash
npm run build
```

## 目录结构

```text
image-metadata-cleaner-ui/
  package.json
  index.html
  README.md
  src/
    main.jsx
    styles.css
```

## 产品结构

本 UI 采用：

```text
1 个主工作台页面
1 个上传弹窗
1 个图片详情抽屉
1 个清理元信息抽屉
1 个清理结果详情抽屉
```

主页面负责图片任务管理。

弹窗负责上传。

抽屉负责详情查看、字段清理、结果查看。

原图不被修改的提示已在关键位置展示。
