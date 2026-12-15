import { useState, useEffect, useCallback, useMemo } from 'react';

const STORAGE_PREFIX = 'mpx_sidebar_menu_order_';
const SHARED_STORAGE_KEY = 'mpx_sidebar_menu_order_shared';

/**
 * Get the localStorage key tied to the current user
 */
export const getMenuOrderStorageKey = (user, userRole) => {
  const identifier = user?.id || user?.employee_id || user?.email || (userRole ? `role_${userRole.toLowerCase()}` : 'default');
  return `${STORAGE_PREFIX}${identifier}`;
};

/**
 * Load saved item IDs from localStorage
 */
export const loadSavedMenuOrder = (storageKey) => {
  try {
    const raw = localStorage.getItem(storageKey) || localStorage.getItem(SHARED_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('[useSidebarMenuOrder] Failed to read saved menu order from localStorage:', err);
  }
  return null;
};

/**
 * Sort items array according to saved ID order.
 * Items not in savedIds are appended at the end preserving their relative order.
 */
export const sortItemsByOrder = (items, savedIds) => {
  if (!items || items.length === 0) return [];
  if (!savedIds || !Array.isArray(savedIds) || savedIds.length === 0) savedIds = [];

  const itemMap = new Map();
  items.forEach((item) => itemMap.set(item.id, item));

  const result = [];
  const placedIds = new Set();

  // 1. Add items that match saved order
  for (const id of savedIds) {
    if (itemMap.has(id)) {
      result.push(itemMap.get(id));
      placedIds.add(id);
    }
  }

  // 2. Append any accessible items that were not in savedIds
  for (const item of items) {
    if (!placedIds.has(item.id)) {
      result.push(item);
      placedIds.add(item.id);
    }
  }

  // Keep the Super Admin audit entry immediately above Settings even when an older
  // saved drag order places it elsewhere.
  const auditIndex = result.findIndex((item) => item.id === 'audit-log');
  if (auditIndex >= 0) {
    const [auditItem] = result.splice(auditIndex, 1);
    const settingsIndex = result.findIndex((item) => item.id === 'settings');
    result.splice(settingsIndex >= 0 ? settingsIndex : result.length, 0, auditItem);
  }

  return result;
};

/**
 * Custom hook to manage draggable sidebar navigation menu order with localStorage persistence.
 */
export const useSidebarMenuOrder = (accessibleItems = [], user = null, userRole = '') => {
  const storageKey = useMemo(() => getMenuOrderStorageKey(user, userRole), [user, userRole]);

  // Track ordered items
  const [orderedItems, setOrderedItems] = useState(() => {
    const savedIds = loadSavedMenuOrder(storageKey);
    return sortItemsByOrder(accessibleItems, savedIds);
  });

  // Drag states
  const [draggedItemId, setDraggedItemId] = useState(null);
  const [dragOverItemId, setDragOverItemId] = useState(null);
  const [dropPosition, setDropPosition] = useState(null); // 'top' | 'bottom'
  const [justDroppedId, setJustDroppedId] = useState(null);

  // Sync ordered items whenever accessibleItems or storageKey changes
  useEffect(() => {
    const savedIds = loadSavedMenuOrder(storageKey);
    const sorted = sortItemsByOrder(accessibleItems, savedIds);
    setOrderedItems(sorted);
  }, [accessibleItems, storageKey]);

  // Check if current order is customized compared to default accessibleItems order
  const isCustomized = useMemo(() => {
    if (orderedItems.length !== accessibleItems.length) return false;
    for (let i = 0; i < orderedItems.length; i++) {
      if (orderedItems[i].id !== accessibleItems[i]?.id) {
        return true;
      }
    }
    return false;
  }, [orderedItems, accessibleItems]);

  // Save order to localStorage
  const saveOrder = useCallback((newItems) => {
    try {
      const orderIds = newItems.map((item) => item.id);
      localStorage.setItem(storageKey, JSON.stringify(orderIds));
      localStorage.setItem(SHARED_STORAGE_KEY, JSON.stringify(orderIds));
    } catch (err) {
      console.warn('[useSidebarMenuOrder] Failed to save menu order:', err);
    }
  }, [storageKey]);

  // Reset order to default
  const resetOrder = useCallback(() => {
    try {
      localStorage.removeItem(storageKey);
      localStorage.removeItem(SHARED_STORAGE_KEY);
    } catch (err) {
      console.warn('[useSidebarMenuOrder] Failed to clear saved menu order:', err);
    }
    setOrderedItems([...accessibleItems]);
    setDraggedItemId(null);
    setDragOverItemId(null);
    setDropPosition(null);
  }, [storageKey, accessibleItems]);

  // Drag Start handler
  const handleDragStart = useCallback((e, item) => {
    setDraggedItemId(item.id);
    e.dataTransfer.effectAllowed = 'move';
    try {
      e.dataTransfer.setData('text/plain', item.id);
    } catch {
      // In some older browsers or testing envs setData might fail silently
    }
  }, []);

  // Drag Over handler
  const handleDragOver = useCallback((e, targetItem) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';

    if (!draggedItemId || draggedItemId === targetItem.id) {
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const midY = rect.top + rect.height / 2;
    const position = e.clientY < midY ? 'top' : 'bottom';

    if (dragOverItemId !== targetItem.id || dropPosition !== position) {
      setDragOverItemId(targetItem.id);
      setDropPosition(position);
    }
  }, [draggedItemId, dragOverItemId, dropPosition]);

  // Drag Leave handler
  const handleDragLeave = useCallback((e, item) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      if (dragOverItemId === item.id) {
        setDragOverItemId(null);
        setDropPosition(null);
      }
    }
  }, [dragOverItemId]);

  // Drop handler
  const handleDrop = useCallback((e, targetItem) => {
    e.preventDefault();
    if (!draggedItemId || draggedItemId === targetItem.id) {
      setDraggedItemId(null);
      setDragOverItemId(null);
      setDropPosition(null);
      return;
    }

    const fromIndex = orderedItems.findIndex((i) => i.id === draggedItemId);
    const toIndex = orderedItems.findIndex((i) => i.id === targetItem.id);

    if (fromIndex === -1 || toIndex === -1) {
      setDraggedItemId(null);
      setDragOverItemId(null);
      setDropPosition(null);
      return;
    }

    const newItems = [...orderedItems];
    const [draggedItem] = newItems.splice(fromIndex, 1);

    const updatedTargetIndex = newItems.findIndex((i) => i.id === targetItem.id);
    const insertIndex = dropPosition === 'top' ? updatedTargetIndex : updatedTargetIndex + 1;

    newItems.splice(insertIndex, 0, draggedItem);

    setOrderedItems(newItems);
    saveOrder(newItems);

    setJustDroppedId(draggedItem.id);
    setTimeout(() => {
      setJustDroppedId(null);
    }, 600);

    setDraggedItemId(null);
    setDragOverItemId(null);
    setDropPosition(null);
  }, [draggedItemId, orderedItems, dropPosition, saveOrder]);

  // Drag End handler
  const handleDragEnd = useCallback(() => {
    setDraggedItemId(null);
    setDragOverItemId(null);
    setDropPosition(null);
  }, []);

  return {
    orderedItems,
    draggedItemId,
    dragOverItemId,
    dropPosition,
    justDroppedId,
    isCustomized,
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleDragEnd,
    resetOrder,
  };
};

export default useSidebarMenuOrder;
