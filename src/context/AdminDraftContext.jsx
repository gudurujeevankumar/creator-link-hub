import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  fetchCommittedAdminContent,
  publishBatchToGitHub,
} from '../services/adminService.js';
import {
  DEFAULT_EDUCATION_CATEGORIES,
  DEFAULT_SHOPPING_CATEGORIES,
  PUBLISH_STATUS,
} from '../utils/constants.js';
import { CREATOR_PROFILE, SOCIAL_LINKS } from '../config/socialLinks.js';
import { getTodayIsoDate } from '../utils/dateUtils.js';
import { useAuth } from './AuthContext.jsx';

const AdminDraftContext = createContext(null);

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

const EMPTY_STATE = {
  education: {
    lastUpdated: getTodayIsoDate(),
    categories: DEFAULT_EDUCATION_CATEGORIES,
    resources: [],
  },
  shopping: {
    lastUpdated: getTodayIsoDate(),
    categories: DEFAULT_SHOPPING_CATEGORIES,
    products: [],
  },
  settings: {
    profile: CREATOR_PROFILE,
    socialLinks: SOCIAL_LINKS,
  },
};

export function AdminDraftProvider({ children }) {
  const { isAuthenticated, setUser } = useAuth();
  const [committed, setCommitted] = useState(EMPTY_STATE);
  const [draft, setDraft] = useState(EMPTY_STATE);
  const [pendingImages, setPendingImages] = useState({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [publishStatus, setPublishStatus] = useState(PUBLISH_STATUS.IDLE);
  const [publishResult, setPublishResult] = useState(null);
  const [publishError, setPublishError] = useState(null);
  const [lastPublishedAt, setLastPublishedAt] = useState(null);

  const loadContent = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await fetchCommittedAdminContent();
      const normalized = {
        education: data.education || EMPTY_STATE.education,
        shopping: data.shopping || EMPTY_STATE.shopping,
        settings: data.settings || EMPTY_STATE.settings,
      };
      setCommitted(deepClone(normalized));
      setDraft(deepClone(normalized));
      setPendingImages({});
      setPublishStatus(PUBLISH_STATUS.IDLE);
    } catch (err) {
      if (err.status === 401) {
        setUser(null);
      }
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, setUser]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  const dirtySections = useMemo(() => {
    const changed = [];
    if (JSON.stringify(draft.education) !== JSON.stringify(committed.education)) {
      changed.push('education');
    }
    if (JSON.stringify(draft.shopping) !== JSON.stringify(committed.shopping)) {
      changed.push('shopping');
    }
    if (JSON.stringify(draft.settings) !== JSON.stringify(committed.settings)) {
      changed.push('settings');
    }
    return changed;
  }, [draft, committed]);

  const draftCount = dirtySections.length + Object.keys(pendingImages).length;

  useEffect(() => {
    if (draftCount > 0 && publishStatus !== PUBLISH_STATUS.PUBLISHING) {
      setPublishStatus(PUBLISH_STATUS.DRAFT);
    }
  }, [draftCount, publishStatus]);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (draftCount > 0) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [draftCount]);

  const stageImage = useCallback((targetPath, imageData) => {
    if (!targetPath || !imageData) return;
    setPendingImages((prev) => ({
      ...prev,
      [targetPath]: imageData,
    }));
  }, []);

  const saveEducationItem = useCallback((item, imageData = null) => {
    setDraft((prev) => {
      const next = deepClone(prev);
      const idx = next.education.resources.findIndex((r) => r.id === item.id);
      if (idx >= 0) {
        next.education.resources[idx] = item;
      } else {
        next.education.resources.unshift(item);
      }
      next.education.lastUpdated = getTodayIsoDate();
      return next;
    });
    if (imageData && item.image) {
      stageImage(item.image, imageData);
    }
  }, [stageImage]);

  const deleteEducationItem = useCallback((id) => {
    setDraft((prev) => {
      const next = deepClone(prev);
      const removed = next.education.resources.find((r) => r.id === id);
      next.education.resources = next.education.resources.filter((r) => r.id !== id);
      next.education.lastUpdated = getTodayIsoDate();
      if (removed?.image) {
        setPendingImages((imgs) => {
          const copy = { ...imgs };
          delete copy[removed.image];
          return copy;
        });
      }
      return next;
    });
  }, []);

  const saveShoppingItem = useCallback((item, imageData = null) => {
    setDraft((prev) => {
      const next = deepClone(prev);
      const idx = next.shopping.products.findIndex((p) => p.id === item.id);
      if (idx >= 0) {
        next.shopping.products[idx] = item;
      } else {
        next.shopping.products.unshift(item);
      }
      next.shopping.lastUpdated = getTodayIsoDate();
      return next;
    });
    if (imageData && item.image) {
      stageImage(item.image, imageData);
    }
  }, [stageImage]);

  const deleteShoppingItem = useCallback((id) => {
    setDraft((prev) => {
      const next = deepClone(prev);
      const removed = next.shopping.products.find((p) => p.id === id);
      next.shopping.products = next.shopping.products.filter((p) => p.id !== id);
      next.shopping.lastUpdated = getTodayIsoDate();
      if (removed?.image) {
        setPendingImages((imgs) => {
          const copy = { ...imgs };
          delete copy[removed.image];
          return copy;
        });
      }
      return next;
    });
  }, []);

  const updateCategories = useCallback((section, nextCategories, renameMap = null) => {
    setDraft((prev) => {
      const next = deepClone(prev);
      if (section === 'education') {
        next.education.categories = nextCategories;
        if (renameMap) {
          next.education.resources = next.education.resources.map((r) =>
            r.category === renameMap.from ? { ...r, category: renameMap.to } : r
          );
        }
        next.education.lastUpdated = getTodayIsoDate();
      } else {
        next.shopping.categories = nextCategories;
        if (renameMap) {
          next.shopping.products = next.shopping.products.map((p) =>
            p.category === renameMap.from ? { ...p, category: renameMap.to } : p
          );
        }
        next.shopping.lastUpdated = getTodayIsoDate();
      }
      return next;
    });
  }, []);

  const updateSettings = useCallback((nextSettings) => {
    setDraft((prev) => ({
      ...prev,
      settings: deepClone(nextSettings),
    }));
  }, []);

  const reorderSectionItems = useCallback((section, orderedIds) => {
    setDraft((prev) => {
      const next = deepClone(prev);
      const isShop = section === 'shopping';
      const listKey = isShop ? 'products' : 'resources';
      const currentList = next[section][listKey];
      const byId = new Map(currentList.map((item) => [item.id, item]));

      const reordered = orderedIds
        .map((id) => byId.get(id))
        .filter(Boolean)
        .map((item, idx) => ({ ...item, order: idx + 1 }));

      if (reordered.length !== currentList.length) {
        return prev;
      }

      next[section][listKey] = reordered;
      next[section].lastUpdated = getTodayIsoDate();
      return next;
    });
  }, []);

  const discardDrafts = useCallback(() => {
    setDraft(deepClone(committed));
    setPendingImages({});
    setPublishError(null);
    setPublishStatus(PUBLISH_STATUS.IDLE);
  }, [committed]);

  const publishBatch = useCallback(async () => {
    if (publishStatus === PUBLISH_STATUS.PUBLISHING || draftCount === 0) return;

    setPublishStatus(PUBLISH_STATUS.PUBLISHING);
    setPublishError(null);

    try {
      const payload = {
        education: dirtySections.includes('education') ? draft.education : undefined,
        shopping: dirtySections.includes('shopping') ? draft.shopping : undefined,
        settings: dirtySections.includes('settings') ? draft.settings : undefined,
        images: Object.entries(pendingImages).map(([targetPath, img]) => ({
          targetPath,
          base64: img.base64,
          mimeType: img.mimeType,
          filename: img.filename,
        })),
      };

      const result = await publishBatchToGitHub(payload);
      if (!result.commitSha) {
        throw new Error('GitHub did not return a verified commit SHA.');
      }

      setCommitted(deepClone(draft));
      setPendingImages({});
      setPublishResult(result);
      setLastPublishedAt(new Date().toISOString());
      setPublishStatus(PUBLISH_STATUS.PUBLISHED);
    } catch (err) {
      if (err.status === 401) {
        setPublishError('Session expired. Please sign in with GitHub again.');
        setPublishStatus(PUBLISH_STATUS.FAILED);
        setUser(null);
        return;
      }
      if (err.status === 409) {
        setPublishError(err.message || 'Concurrency conflict detected on main branch.');
        setPublishStatus(PUBLISH_STATUS.CONFLICT);
        return;
      }
      setPublishError(err.message || 'Publishing failed.');
      setPublishStatus(PUBLISH_STATUS.FAILED);
    }
  }, [publishStatus, draftCount, dirtySections, draft, pendingImages, setUser]);

  return (
    <AdminDraftContext.Provider
      value={{
        committed,
        draft,
        pendingImages,
        draftCount,
        loading,
        loadError,
        publishStatus,
        publishResult,
        publishError,
        lastPublishedAt,
        reloadContent: loadContent,
        saveEducationItem,
        deleteEducationItem,
        saveShoppingItem,
        deleteShoppingItem,
        updateCategories,
        updateSettings,
        reorderSectionItems,
        discardDrafts,
        publishBatch,
      }}
    >
      {children}
    </AdminDraftContext.Provider>
  );
}

export function useAdminDraft() {
  const ctx = useContext(AdminDraftContext);
  if (!ctx) throw new Error('useAdminDraft must be used inside AdminDraftProvider');
  return ctx;
}
