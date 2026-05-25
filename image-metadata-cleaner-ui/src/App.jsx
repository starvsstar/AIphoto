import React, { useEffect, useMemo, useState } from "react";
import { Header, Stats, Tabs, EmptyState, ImageTable, TAB_KEYS } from "./components/layout";
import { UploadModal, DetailDrawer, CleanDrawer } from "./components/modals";
import { STATUS } from "./constants/status";
import { fetchImageDetail, fetchImageList, uploadImages, cleanImage, removeImage } from "./utils/api";
import { mergeDeletedMetadata } from "./utils/metadata";

export default function App() {
  const [images, setImages] = useState([]);
  const [activeTab, setActiveTab] = useState(TAB_KEYS.ALL);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [detailImage, setDetailImage] = useState(null);
  const [cleanImageState, setCleanImageState] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadImages() {
      try {
        const items = await fetchImageList();
        if (!cancelled) {
          setImages(items);
        }
      } catch (error) {
        if (!cancelled) {
          window.alert(error.message || "加载图片列表失败。");
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    loadImages();
    return () => {
      cancelled = true;
    };
  }, []);

  const stats = useMemo(
    () => ({
      total: images.length,
      unprocessed: images.filter((img) => img.status === STATUS.UNPROCESSED).length,
      cleaned: images.filter((img) => img.status === STATUS.CLEANED).length,
      failed: images.filter((img) => img.status === STATUS.FAILED).length
    }),
    [images]
  );

  const filteredImages = useMemo(
    () =>
      images.filter((img) => {
        if (activeTab === TAB_KEYS.ALL) return true;
        if (activeTab === TAB_KEYS.UNPROCESSED) return img.status === STATUS.UNPROCESSED;
        if (activeTab === TAB_KEYS.CLEANED) return img.status === STATUS.CLEANED;
        if (activeTab === TAB_KEYS.FAILED) return img.status === STATUS.FAILED;
        return true;
      }),
    [activeTab, images]
  );

  function mergeImage(nextImage) {
    setImages((prev) => prev.map((img) => (img.id === nextImage.id ? { ...img, ...nextImage } : img)));
  }

  async function loadDetailImage(image) {
    const nextImage = await fetchImageDetail(image.id);
    mergeImage(nextImage);
    return nextImage;
  }

  async function handleUpload(files) {
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) {
      window.alert("请先选择图片文件。");
      return;
    }

    setIsBusy(true);
    try {
      const items = await uploadImages(imageFiles);
      setImages((prev) => [...items, ...prev]);
      setUploadOpen(false);
    } catch (error) {
      window.alert(error.message || "上传失败。");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDetail(image) {
    setIsBusy(true);
    try {
      const nextImage = await loadDetailImage(image);
      setDetailImage(nextImage);
    } catch (error) {
      window.alert(error.message || "加载详情失败。");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleOpenClean(image) {
    setIsBusy(true);
    try {
      const nextImage = image.metadata?.length ? image : await loadDetailImage(image);
      setCleanImageState(nextImage);
    } catch (error) {
      window.alert(error.message || "加载清理信息失败。");
    } finally {
      setIsBusy(false);
    }
  }

  async function handleDelete(id) {
    setIsBusy(true);
    try {
      await removeImage(id);
      setImages((prev) => prev.filter((img) => img.id !== id));
      if (detailImage?.id === id) setDetailImage(null);
      if (cleanImageState?.id === id) setCleanImageState(null);
    } catch (error) {
      window.alert(error.message || "删除失败。");
    } finally {
      setIsBusy(false);
    }
  }

  function handleRetry() {
    window.alert("后端还没有重试接口，当前只能删除后重新上传。");
  }

  async function handleCleanComplete({ imageId, removeFields }) {
    setIsBusy(true);
    try {
      const beforeImage = cleanImageState?.id === imageId ? cleanImageState : images.find((image) => image.id === imageId);
      const cleanResult = await cleanImage(imageId, {
        mode: "selected",
        removeFields,
        preset: null
      });
      const nextImage = await fetchImageDetail(imageId);
      const metadata = mergeDeletedMetadata(beforeImage?.metadata || [], nextImage.metadata || [], cleanResult.removed || []);
      const mergedImage = {
        ...nextImage,
        metadata,
        cleanResult,
        cleanResultText: `已删除 ${cleanResult.count} 项`
      };

      mergeImage(mergedImage);
      setCleanImageState(mergedImage);
      if (detailImage?.id === imageId) setDetailImage(mergedImage);
    } catch (error) {
      window.alert(error.message || "清理失败。");
    } finally {
      setIsBusy(false);
    }
  }

  async function clearList() {
    if (images.length === 0) return;
    const confirmed = window.confirm("这会删除当前列表中的所有图片记录和后端生成文件，是否继续？");
    if (!confirmed) return;

    setIsBusy(true);
    try {
      await Promise.all(images.map((image) => removeImage(image.id)));
      setImages([]);
      setDetailImage(null);
      setCleanImageState(null);
    } catch (error) {
      window.alert(error.message || "清空列表失败。");
    } finally {
      setIsBusy(false);
    }
  }

  async function batchClean() {
    const targets = images.filter((img) => img.status === STATUS.UNPROCESSED);
    if (targets.length === 0) return;

    const confirmed = window.confirm(`将按隐私预设批量清理 ${targets.length} 张图片，是否继续？`);
    if (!confirmed) return;

    setIsBusy(true);
    try {
      for (const image of targets) {
        const cleanResult = await cleanImage(image.id, {
          mode: "preset",
          removeFields: [],
          preset: "privacy"
        });
        const nextImage = await fetchImageDetail(image.id);
        mergeImage({
          ...nextImage,
          cleanResult,
          cleanResultText: `已删除 ${cleanResult.count} 项`
        });
      }
    } catch (error) {
      window.alert(error.message || "批量清理失败。");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="app">
      <Header onUpload={() => setUploadOpen(true)} onBatchClean={batchClean} onClear={clearList} images={images} />
      <main className="page">
        <Stats stats={stats} />
        <section className="table-card">
          <Tabs active={activeTab} onChange={setActiveTab} />
          {isLoading ? (
            <div className="empty">
              <h2>加载中...</h2>
            </div>
          ) : filteredImages.length === 0 ? (
            <EmptyState onUpload={() => setUploadOpen(true)} />
          ) : (
            <ImageTable
              images={filteredImages}
              onDetail={handleDetail}
              onClean={handleOpenClean}
              onResult={handleDetail}
              onDelete={handleDelete}
              onRetry={handleRetry}
            />
          )}
        </section>
        <p className="safe-tip">
          {isBusy
            ? "正在和后端同步数据..."
            : "原图不会在原地覆盖，下载的是后端生成的新文件。"}
        </p>
      </main>

      {uploadOpen && <UploadModal onClose={() => setUploadOpen(false)} onUpload={handleUpload} />}
      {detailImage && (
        <DetailDrawer
          image={detailImage}
          onClose={() => setDetailImage(null)}
          onClean={(image) => {
            setDetailImage(null);
            handleOpenClean(image);
          }}
        />
      )}
      {cleanImageState && (
        <CleanDrawer
          key={`${cleanImageState.id}-${cleanImageState.cleanResult?.cleanedAt || ""}`}
          image={cleanImageState}
          onClose={() => setCleanImageState(null)}
          onComplete={handleCleanComplete}
        />
      )}
    </div>
  );
}
