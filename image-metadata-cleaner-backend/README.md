# 图片元信息查看与清理工具后端

这是一个基于 Python + FastAPI + ExifTool + Pillow + SQLite 的后端工程，用于支撑“图片元信息查看与清理工具”的前端 UI。

## 已实现功能

- 图片单张 / 多张上传
- 本地保存原图
- 自动生成缩略图
- 调用 ExifTool 读取图片元信息
- 元信息分类、风险等级、是否可删除标记
- 工作台图片列表
- 图片详情
- 按预设清理元信息
- 按字段清理元信息
- 生成清理后的新图片
- 下载清理后图片
- 删除图片任务
- SQLite 记录图片任务状态和清理结果

## 技术栈

```text
Python 3.11+
FastAPI
Uvicorn
ExifTool
Pillow
SQLite
```

## 重要依赖：ExifTool

本项目依赖 ExifTool 读取和清理图片元信息。

### Windows 安装方式

1. 打开 ExifTool 官网下载 Windows 版本。
2. 下载后一般文件名类似 `exiftool-xx.xx_64.zip`。
3. 解压后将 `exiftool(-k).exe` 改名为 `exiftool.exe`。
4. 将 `exiftool.exe` 放到项目根目录，或者加入系统 PATH。

如果你把 `exiftool.exe` 放在项目根目录，后端会优先使用它。

### macOS 安装方式

```bash
brew install exiftool
```

### Linux 安装方式

Ubuntu / Debian：

```bash
sudo apt-get install libimage-exiftool-perl
```

## 安装 Python 依赖

```bash
pip install -r requirements.txt
```

## 启动服务

在项目根目录执行：

```bash
uvicorn app.main:app --reload --port 8000
```

启动后访问：

```text
http://127.0.0.1:8000/docs
```

即可查看 FastAPI 自动生成的接口文档。

## 前端对接地址

如果你的 React 前端运行在：

```text
http://localhost:5173
```

后端默认已允许跨域访问。

前端接口基础地址建议设置为：

```text
http://127.0.0.1:8000
```

## 主要接口

### 上传图片

```http
POST /api/images/upload
```

字段名：

```text
files
```

支持多文件上传。

### 获取工作台列表

```http
GET /api/images
```

### 获取图片详情

```http
GET /api/images/{image_id}
```

### 获取图片元信息

```http
GET /api/images/{image_id}/metadata
```

### 清理元信息

```http
POST /api/images/{image_id}/clean
```

请求示例，按字段删除：

```json
{
  "mode": "selected",
  "removeFields": [
    "EXIF:GPSLatitude",
    "EXIF:GPSLongitude"
  ]
}
```

请求示例，按预设删除：

```json
{
  "mode": "preset",
  "preset": "privacy"
}
```

支持的 preset：

```text
gps
device
time
ai
privacy
all
```

### 下载清理后图片

```http
GET /api/images/{image_id}/download
```

### 获取缩略图

```http
GET /api/images/{image_id}/thumbnail
```

### 获取预览图

```http
GET /api/images/{image_id}/preview
```

### 删除图片任务

```http
DELETE /api/images/{image_id}
```

## 项目目录

```text
image-metadata-cleaner-backend/
  app/
    main.py
    api/
      images.py
    core/
      config.py
    db/
      database.py
      repository.py
    models/
      image_record.py
    schemas/
      image.py
    services/
      exiftool_service.py
      metadata_mapper.py
      file_service.py
      thumbnail_service.py
      clean_service.py
  storage/
    originals/
    cleaned/
    thumbnails/
    tmp/
  requirements.txt
  README.md
```

## 注意事项

1. 后端不会修改原图。
2. 清理操作会先复制原图到 `storage/cleaned`，然后对新文件执行清理。
3. 如果 ExifTool 未安装，上传仍可能保存图片，但读取元信息会失败并返回明确错误。
4. 图片任务记录存储在 SQLite 数据库中，数据库文件默认位置是 `storage/app.db`。
5. 当前版本适合本地工具使用，不包含账号、权限、云端存储。
