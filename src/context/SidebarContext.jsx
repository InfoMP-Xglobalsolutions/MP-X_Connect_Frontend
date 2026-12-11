import React, { createContext, useContext, useState, useEffect } from 'react';

const SidebarContext = createContext();

export const SidebarProvider = ({ children }) => {
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('mpx_sidebar_collapsed') === 'true';
  });
  const [activeSubmenu, setActiveSubmenu] = useState(null);
  const [hasSubmenu, setHasSubmenu] = useState(false);
  const [canShowSubmenu, setCanShowSubmenu] = useState(false);
  const [isSubmenuClosed, setIsSubmenuClosed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isAddEmployeeModalOpen, setIsAddEmployeeModalOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem('mpx_sidebar_collapsed', String(collapsed));
  }, [collapsed]);

  const toggleSidebar = React.useCallback(() => setCollapsed(prev => !prev), []);
  const toggleMobileMenu = React.useCallback(() => setMobileOpen(prev => !prev), []);
  const closeMobileMenu = React.useCallback(() => setMobileOpen(false), []);

  const toggleSubmenuPanel = React.useCallback((id) => {
    setActiveSubmenu(prev => (prev === id ? null : id));
  }, []);

  const closeSubmenuPanel = React.useCallback(() => {
    setIsSubmenuClosed(true);
  }, []);

  const openSubmenuPanel = React.useCallback(() => {
    setIsSubmenuClosed(false);
  }, []);

  const openAddEmployeeModal = React.useCallback(() => setIsAddEmployeeModalOpen(true), []);
  const closeAddEmployeeModal = React.useCallback(() => setIsAddEmployeeModalOpen(false), []);

  const value = React.useMemo(() => ({
    collapsed,
    setCollapsed,
    toggleSidebar,
    activeSubmenu,
    setActiveSubmenu,
    hasSubmenu,
    setHasSubmenu,
    canShowSubmenu,
    setCanShowSubmenu,
    isSubmenuClosed,
    setIsSubmenuClosed,
    toggleSubmenuPanel,
    closeSubmenuPanel,
    openSubmenuPanel,
    mobileOpen,
    setMobileOpen,
    toggleMobileMenu,
    closeMobileMenu,
    isAddEmployeeModalOpen,
    setIsAddEmployeeModalOpen,
    openAddEmployeeModal,
    closeAddEmployeeModal,
  }), [
    collapsed,
    activeSubmenu,
    hasSubmenu,
    canShowSubmenu,
    isSubmenuClosed,
    mobileOpen,
    isAddEmployeeModalOpen,
    toggleSidebar,
    toggleSubmenuPanel,
    closeSubmenuPanel,
    openSubmenuPanel,
    toggleMobileMenu,
    closeMobileMenu,
    openAddEmployeeModal,
    closeAddEmployeeModal,
  ]);

  return (
    <SidebarContext.Provider value={value}>
      {children}
    </SidebarContext.Provider>
  );
};

export const useSidebar = () => useContext(SidebarContext);
