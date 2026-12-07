import React, { useEffect, useState, useRef } from 'react';
import { StoreSettings, AppUser } from '../types';
import { StorageService } from '../utils/storage';
import { toPersianDigits, getCurrentJalaliDate } from '../utils/jalali';
import { APP_BRAND_NAME, APP_VERSION_FA } from '../utils/appInfo';
import { isTabPermitted, getRoleBadgeConfig } from '../utils/permissions';
import { clearAppCacheAndReload, checkForAppUpdate, getLastCacheUpdatedTime } from '../utils/appUpdater';
import {
  LayoutDashboard,
  ReceiptText,
  Boxes,
  Users,
  BarChart3,
  PlusCircle,
  FileSpreadsheet,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  X,
  User,
  LogOut,
  ArrowRightLeft,
  Settings,
  ShoppingCart,
  RefreshCw,
  Truck,
  History,
  ArrowDownRight,
  Wallet,
  MessageSquare,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export type InventorySubTabKey =
  | 'items'
  | 'inbound-receipts'
  | 'exit-slips'
  | 'direct-transfers'
  | 'movements';

export interface SidebarProps {
  settings?: StoreSettings;
  activeTab: string;
  setActiveTab: (tab: string) => void;
  inventorySubTab?: InventorySubTabKey;
  onSelectInventorySubTab?: (subTab: InventorySubTabKey) => void;
  lowStockCount?: number;
  pendingInboundCount?: number;
  pendingExitSlipCount?: number;
  unreadMessagesCount?: number;
  currentUser?: AppUser | null;
  users?: AppUser[];
  onSwitchUser?: (user: AppUser) => void;
  onRequestLogin?: (targetUser?: AppUser | null) => void;
  onLogout?: () => void;
  onOpenNewInvoice: () => void;
  onOpenSettings: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  isCollapsedDesktop: boolean;
  onToggleCollapseDesktop: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  settings,
  activeTab,
  setActiveTab,
  inventorySubTab = 'items',
  onSelectInventorySubTab,
  lowStockCount = 0,
  pendingInboundCount = 0,
  pendingExitSlipCount = 0,
  unreadMessagesCount = 0,
  currentUser,
  onRequestLogin,
  onLogout,
  onOpenNewInvoice,
  onOpenSettings,
  isOpenMobile,
  onCloseMobile,
  isCollapsedDesktop,
  onToggleCollapseDesktop,
}) => {
  const safeSettings = settings || StorageService.getSettings();
  const currentDate = getCurrentJalaliDate();

  const [isInventoryExpanded, setIsInventoryExpanded] = useState<boolean>(
    () => activeTab === 'inventory'
  );
  const [isInventoryFlyoutOpen, setIsInventoryFlyoutOpen] = useState(false);
  const [isUpdatingApp, setIsUpdatingApp] = useState(false);
  const [isCheckingUpdate, setIsCheckingUpdate] = useState(false);
  const [hasAvailableUpdate, setHasAvailableUpdate] = useState(false);
  const [desktopUpdateNotice, setDesktopUpdateNotice] = useState<{
    type: 'info' | 'success' | 'error';
    message: string;
    canForceReload?: boolean;
  } | null>(null);
  const lastAutoCheckRef = useRef<number>(0);
  const flyoutRef = useRef<HTMLDivElement>(null);

  // Throttled passive check for new app deployments (initial + window focus >= 10 mins)
  useEffect(() => {
    let cancelled = false;
    const runPassiveCheck = async () => {
      const now = Date.now();
      if (now - lastAutoCheckRef.current < 10 * 60 * 1000) return;
      lastAutoCheckRef.current = now;
      const res = await checkForAppUpdate().catch(() => null);
      if (!cancelled && res?.hasUpdate) {
        setHasAvailableUpdate(true);
      }
    };

    const initTimer = window.setTimeout(() => {
      void runPassiveCheck();
    }, 4000);

    const onFocus = () => {
      void runPassiveCheck();
    };
    window.addEventListener('focus', onFocus);

    return () => {
      cancelled = true;
      window.clearTimeout(initTimer);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  // Auto-hide informational desktop update notice after 8 seconds
  useEffect(() => {
    if (!desktopUpdateNotice || isUpdatingApp) return;
    const timer = window.setTimeout(() => {
      setDesktopUpdateNotice(null);
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [desktopUpdateNotice, isUpdatingApp]);

  useEffect(() => {
    if (activeTab === 'inventory') {
      setIsInventoryExpanded(true);
    }
  }, [activeTab]);

  useEffect(() => {
    if (!isCollapsedDesktop) {
      setIsInventoryFlyoutOpen(false);
    }
  }, [isCollapsedDesktop]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (flyoutRef.current && !flyoutRef.current.contains(e.target as Node)) {
        setIsInventoryFlyoutOpen(false);
      }
    };
    if (isInventoryFlyoutOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isInventoryFlyoutOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpenMobile) {
        onCloseMobile();
      }
    };
    if (isOpenMobile) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpenMobile, onCloseMobile]);

  const totalPendingSlips = pendingInboundCount + pendingExitSlipCount;

  const inventorySubItems: Array<{
    id: InventorySubTabKey;
    label: string;
    title: string;
    icon: React.ComponentType<{ className?: string }>;
    pendingCount?: number;
  }> = [
    {
      id: 'items',
      label: 'کالاها و موجودی',
      title:
        lowStockCount > 0
          ? `کالاها و موجودی (${toPersianDigits(lowStockCount)} قلم رو به اتمام یا ناموجود)`
          : 'کالاها و موجودی',
      icon: Boxes,
    },
    {
      id: 'inbound-receipts',
      label: 'حواله‌های ورود کالا',
      title:
        pendingInboundCount > 0
          ? `حواله‌های ورود کالا (${toPersianDigits(pendingInboundCount)} حواله تاییدنشده)`
          : 'حواله‌های ورود کالا',
      icon: ArrowDownRight,
      pendingCount: pendingInboundCount,
    },
    {
      id: 'exit-slips',
      label: 'برگه‌های خروج انبار',
      title:
        pendingExitSlipCount > 0
          ? `برگه‌های خروج انبار (${toPersianDigits(pendingExitSlipCount)} حواله تاییدنشده)`
          : 'برگه‌های خروج انبار',
      icon: Truck,
      pendingCount: pendingExitSlipCount,
    },
    ...(safeSettings?.enableDirectTransfers !== false
      ? [
          {
            id: 'direct-transfers' as InventorySubTabKey,
            label: 'امانی و تعمیرات',
            title: 'امانی و تعمیرات (بدون فاکتور)',
            icon: ArrowRightLeft,
          },
        ]
      : []),
    {
      id: 'movements',
      label: 'گردش و کاردکس انبار',
      title: 'گردش و کاردکس انبار',
      icon: History,
    },
  ];

  const inventoryTooltipParts: string[] = [];
  if (pendingInboundCount > 0) {
    inventoryTooltipParts.push(`حواله ورود تاییدنشده: ${toPersianDigits(pendingInboundCount)}`);
  }
  if (pendingExitSlipCount > 0) {
    inventoryTooltipParts.push(`حواله خروج تاییدنشده: ${toPersianDigits(pendingExitSlipCount)}`);
  }
  if (lowStockCount > 0) {
    inventoryTooltipParts.push(`کمبود موجودی: ${toPersianDigits(lowStockCount)} کالا`);
  }
  const inventoryTooltip =
    inventoryTooltipParts.length > 0
      ? `مدیریت انبار و کالا (${inventoryTooltipParts.join(' • ')})`
      : 'مدیریت انبار و کالا';

  const navSections = [
    {
      title: 'عملیات اصلی',
      items: [
        {
          id: 'dashboard',
          label: 'پیشخوان و داشبورد',
          title: 'پیشخوان و داشبورد',
          icon: LayoutDashboard,
          enabled: isTabPermitted('dashboard', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('dashboard');
            onCloseMobile();
          },
        },
        {
          id: 'invoices',
          label: 'لیست و مدیریت فاکتورها',
          title: 'لیست و مدیریت فاکتورها',
          icon: ReceiptText,
          enabled: isTabPermitted('invoices', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('invoices');
            onCloseMobile();
          },
        },
        {
          id: 'purchases',
          label: 'فاکتورهای خرید کالا',
          title: 'فاکتورهای خرید کالا',
          icon: ShoppingCart,
          enabled: isTabPermitted('purchases', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('purchases');
            onCloseMobile();
          },
        },
        {
          id: 'inventory',
          label: 'مدیریت انبار و کالا',
          title: inventoryTooltip,
          icon: Boxes,
          enabled: isTabPermitted('inventory', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('inventory');
            onCloseMobile();
          },
        },
      ],
    },
    {
      title: 'حسابداری و تحلیل',
      items: [
        {
          id: 'customers',
          label: 'مشتریان و صورتحساب',
          title: 'مشتریان و صورتحساب',
          icon: Users,
          enabled: isTabPermitted('customers', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('customers');
            onCloseMobile();
          },
        },
        {
          id: 'payments',
          label: 'دریافت و پرداخت‌ها',
          title: 'دریافت و پرداخت‌ها',
          icon: Wallet,
          enabled: isTabPermitted('payments', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('payments');
            onCloseMobile();
          },
        },
        {
          id: 'reports',
          label: 'گزارشات و سود و زیان',
          title: 'گزارشات و سود و زیان',
          icon: BarChart3,
          enabled: isTabPermitted('reports', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('reports');
            onCloseMobile();
          },
        },
        {
          id: 'messages',
          label: 'پیام‌ها و اعلانات',
          title:
            unreadMessagesCount > 0
              ? `پیام‌ها و اعلانات (${toPersianDigits(unreadMessagesCount)} پیام خوانده‌نشده)`
              : 'پیام‌ها و اعلانات کاربران',
          icon: MessageSquare,
          badgeCount: unreadMessagesCount,
          enabled: isTabPermitted('messages', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('messages');
            onCloseMobile();
          },
        },
        {
          id: 'admin',
          label: 'پنل مدیریت و کاربران',
          title: 'پنل مدیریت و کاربران',
          icon: ShieldCheck,
          enabled: isTabPermitted('admin', currentUser, safeSettings),
          onClick: () => {
            setActiveTab('admin');
            onCloseMobile();
          },
        },
      ],
    },
  ];

  const roleBadge = currentUser?.role ? getRoleBadgeConfig(currentUser.role) : null;

  const handleUpdateAppCache = async () => {
    try {
      setIsUpdatingApp(true);
      const ok = await clearAppCacheAndReload();
      if (!ok) {
        setIsUpdatingApp(false);
      }
    } catch (err) {
      console.warn('Update app cache error:', err);
      setIsUpdatingApp(false);
    }
  };

  const handleDesktopUpdateClick = async () => {
    if (isUpdatingApp || isCheckingUpdate) return;
    setDesktopUpdateNotice(null);

    try {
      setIsCheckingUpdate(true);
      const checkResult = await checkForAppUpdate();
      setIsCheckingUpdate(false);

      if (!checkResult.serverReachable) {
        setDesktopUpdateNotice({
          type: 'error',
          message: 'سرور در دسترس نیست؛ کمی بعد دوباره تلاش کنید.',
          canForceReload: false,
        });
        return;
      }

      if (checkResult.hasUpdate) {
        setHasAvailableUpdate(true);
        setIsUpdatingApp(true);
        setDesktopUpdateNotice({
          type: 'info',
          message: 'نسخه جدید شناسایی شد؛ در حال دریافت...',
          canForceReload: false,
        });
        const started = await clearAppCacheAndReload((prog) => {
          if (prog.step === 'error') {
            setDesktopUpdateNotice({
              type: 'error',
              message: prog.message,
              canForceReload: false,
            });
          } else {
            setDesktopUpdateNotice({
              type: 'info',
              message: prog.message,
              canForceReload: false,
            });
          }
        });
        if (!started) {
          setIsUpdatingApp(false);
        }
        return;
      }

      setHasAvailableUpdate(false);
      const lastTime = getLastCacheUpdatedTime();
      setDesktopUpdateNotice({
        type: 'success',
        message: lastTime
          ? `برنامه به‌روز است (آخرین کش: ${toPersianDigits(lastTime)})`
          : 'شما در حال استفاده از آخرین نسخه هستید.',
        canForceReload: true,
      });
    } catch (err) {
      console.warn('Desktop update check error:', err);
      setIsCheckingUpdate(false);
      setIsUpdatingApp(false);
      setDesktopUpdateNotice({
        type: 'error',
        message: 'خطا در بررسی نسخه جدید.',
        canForceReload: true,
      });
    }
  };

  const handleForceDesktopReload = async () => {
    if (isUpdatingApp) return;
    setIsUpdatingApp(true);
    setDesktopUpdateNotice({
      type: 'info',
      message: 'در حال نوسازی کامل کش و بارگذاری مجدد...',
      canForceReload: false,
    });
    const started = await clearAppCacheAndReload(
      (prog) => {
        setDesktopUpdateNotice({
          type: prog.step === 'error' ? 'error' : 'info',
          message: prog.message,
          canForceReload: false,
        });
      },
      { force: true }
    );
    if (!started) {
      setIsUpdatingApp(false);
    }
  };

  return (
    <>
      {/* ========================================================================= */}
      {/* 1. DESKTOP SIDEBAR (Compact, High-Density, Zero Unnecessary Scroll)        */}
      {/* ========================================================================= */}
      <aside
        id="desktop-sidebar"
        aria-label="سایدبار ناوبری اصلی"
        className={`no-print hidden md:flex flex-col bg-white border-l border-slate-200/80 h-screen sticky top-0 z-40 transition-all duration-200 ease-out shrink-0 select-none ${
          isCollapsedDesktop ? 'w-[68px]' : 'w-60'
        }`}
      >
        {/* Top Brand Header */}
        <div className="h-14 px-3 border-b border-slate-100 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('dashboard')}
              className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center text-white shadow-xs shrink-0 cursor-pointer hover:opacity-95 transition-opacity"
              title={safeSettings?.appName || safeSettings?.storeName || APP_BRAND_NAME}
            >
              <FileSpreadsheet className="w-4 h-4 stroke-[2.2]" />
            </button>

            {!isCollapsedDesktop && (
              <div className="min-w-0 flex-1">
                <h1 className="font-black text-xs text-slate-800 truncate leading-tight">
                  {safeSettings?.appName || safeSettings?.storeName || APP_BRAND_NAME}
                </h1>
                <p className="text-[10px] text-slate-400 truncate mt-0.5 font-medium">
                  {safeSettings?.storeName || 'فروش و انبارداری'}
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            id="btn-toggle-sidebar-collapse"
            onClick={onToggleCollapseDesktop}
            className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            title={isCollapsedDesktop ? 'باز کردن سایدبار' : 'جمع کردن سایدبار'}
          >
            {isCollapsedDesktop ? (
              <ChevronLeft className="w-4 h-4 stroke-[2.2]" />
            ) : (
              <ChevronRight className="w-4 h-4 stroke-[2.2]" />
            )}
          </button>
        </div>

        {/* Primary CTA: صدور فاکتور جدید */}
        {isTabPermitted('new-invoice', currentUser, safeSettings) && (
          <div className="px-2.5 pt-2.5 pb-1.5 shrink-0">
            <button
              type="button"
              id="sidebar-btn-new-invoice"
              onClick={onOpenNewInvoice}
              className={`w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all shadow-xs active:scale-[0.98] cursor-pointer flex items-center justify-center gap-2 ${
                isCollapsedDesktop ? 'h-10 px-0' : 'h-10 px-3 text-xs'
              }`}
              title="صدور فاکتور جدید [F4]"
            >
              <PlusCircle className="w-4 h-4 shrink-0 stroke-[2.4]" />
              {!isCollapsedDesktop && <span className="truncate">صدور فاکتور جدید</span>}
            </button>
          </div>
        )}

        {/* Navigation Groups */}
        <div className="flex-1 overflow-y-auto px-2.5 py-1.5 space-y-3 scrollbar-thin scrollbar-thumb-slate-200">
          {navSections.map((section) => {
            const visibleItems = section.items.filter((it) => it.enabled);
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.title} className="space-y-0.5">
                {!isCollapsedDesktop && (
                  <div className="px-2.5 pb-1 text-[10px] font-bold text-slate-400 tracking-wide">
                    {section.title}
                  </div>
                )}

                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  // Special Inventory Accordion / Flyout
                  if (item.id === 'inventory') {
                    if (isCollapsedDesktop) {
                      return (
                        <div
                          key={item.id}
                          className="relative"
                          ref={flyoutRef}
                          onMouseEnter={() => setIsInventoryFlyoutOpen(true)}
                          onMouseLeave={() => setIsInventoryFlyoutOpen(false)}
                        >
                          <button
                            type="button"
                            id="sidebar-item-inventory-collapsed"
                            onClick={() => {
                              item.onClick();
                              setIsInventoryFlyoutOpen((prev) => !prev);
                            }}
                            title={item.title}
                            className={`w-full flex items-center justify-center h-10 rounded-xl transition-all cursor-pointer relative ${
                              isActive
                                ? 'bg-emerald-50 text-emerald-700 font-bold border border-emerald-200/80'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                            }`}
                          >
                            {isActive && (
                              <span className="absolute right-0 top-2 bottom-2 w-1 bg-emerald-600 rounded-l-full" />
                            )}
                            <Icon className="w-4 h-4 stroke-[2.1]" />
                            {totalPendingSlips > 0 && (
                              <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-md bg-amber-400 text-amber-950 border border-white text-[9px] font-black font-mono tabular-nums flex items-center justify-center shadow-2xs">
                                {toPersianDigits(totalPendingSlips)}
                              </span>
                            )}
                          </button>

                          {isInventoryFlyoutOpen && (
                            <div className="absolute right-full top-0 pr-2 z-50">
                              <div className="w-60 bg-white rounded-xl shadow-lg border border-slate-200 p-1.5 text-right">
                                <div className="px-2.5 py-1.5 border-b border-slate-100 mb-1 flex items-center justify-between">
                                  <span className="text-xs font-extrabold text-slate-800">
                                    مدیریت انبار و کالا
                                  </span>
                                </div>
                                <div className="space-y-0.5">
                                  {inventorySubItems.map((sub) => {
                                    const isSubActive =
                                      activeTab === 'inventory' &&
                                      (inventorySubTab || 'items') === sub.id;
                                    const SubIcon = sub.icon;
                                    const pending = sub.pendingCount || 0;
                                    return (
                                      <button
                                        key={sub.id}
                                        type="button"
                                        id={`sidebar-flyout-sub-${sub.id}`}
                                        title={sub.title}
                                        onClick={() => {
                                          setActiveTab('inventory');
                                          onSelectInventorySubTab?.(sub.id);
                                          setIsInventoryFlyoutOpen(false);
                                        }}
                                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-right text-xs transition-colors cursor-pointer ${
                                          isSubActive
                                            ? 'bg-emerald-600 text-white font-bold'
                                            : 'text-slate-700 hover:bg-slate-100'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2 min-w-0">
                                          <SubIcon
                                            className={`w-3.5 h-3.5 shrink-0 ${
                                              isSubActive ? 'text-white' : 'text-slate-400'
                                            }`}
                                          />
                                          <span className="truncate">{sub.label}</span>
                                        </span>
                                        {pending > 0 && (
                                          <span
                                            className={`shrink-0 min-w-[20px] h-[18px] px-1 rounded-md text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center border ${
                                              isSubActive
                                                ? 'bg-amber-300 text-amber-950 border-amber-200'
                                                : 'bg-amber-100 text-amber-900 border-amber-300'
                                            }`}
                                          >
                                            {toPersianDigits(pending)}
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    }

                    return (
                      <div key={item.id} className="space-y-0.5">
                        <div
                          className={`w-full flex items-center justify-between rounded-xl transition-all relative px-2.5 py-2 text-right ${
                            isActive
                              ? 'bg-emerald-50/90 text-emerald-950 font-bold border border-emerald-200/70'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium'
                          }`}
                        >
                          {isActive && (
                            <span className="absolute right-0 top-2 bottom-2 w-1 bg-emerald-600 rounded-l-full" />
                          )}

                          <button
                            type="button"
                            id="sidebar-item-inventory"
                            title={item.title}
                            onClick={() => {
                              if (activeTab !== 'inventory') {
                                setActiveTab('inventory');
                                setIsInventoryExpanded(true);
                              } else {
                                setIsInventoryExpanded(!isInventoryExpanded);
                              }
                            }}
                            className="flex items-center gap-2.5 flex-1 min-w-0 text-right cursor-pointer"
                          >
                            <Icon
                              className={`w-4 h-4 shrink-0 ${
                                isActive ? 'text-emerald-600' : 'text-slate-500'
                              }`}
                            />
                            <span className="text-xs truncate flex-1">{item.label}</span>
                            {totalPendingSlips > 0 && (
                              <span
                                className="shrink-0 min-w-[20px] h-[18px] px-1.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center"
                                title={`${toPersianDigits(totalPendingSlips)} حواله تاییدنشده`}
                              >
                                {toPersianDigits(totalPendingSlips)}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            id="sidebar-inventory-accordion-toggle"
                            aria-expanded={isInventoryExpanded}
                            onClick={(e) => {
                              e.stopPropagation();
                              setIsInventoryExpanded(!isInventoryExpanded);
                            }}
                            className="w-5 h-5 rounded-md text-slate-400 hover:text-slate-700 flex items-center justify-center transition-transform shrink-0 cursor-pointer mr-1"
                            title={isInventoryExpanded ? 'بستن زیرمنو' : 'باز کردن زیرمنو'}
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                isInventoryExpanded ? 'rotate-180 text-emerald-700' : ''
                              }`}
                            />
                          </button>
                        </div>

                        {isInventoryExpanded && (
                          <div className="mr-3.5 pr-2 border-r border-slate-200 space-y-0.5 py-0.5">
                            {inventorySubItems.map((sub) => {
                              const isSubActive =
                                activeTab === 'inventory' &&
                                (inventorySubTab || 'items') === sub.id;
                              const SubIcon = sub.icon;
                              const pending = sub.pendingCount || 0;
                              return (
                                <button
                                  key={sub.id}
                                  type="button"
                                  id={`sidebar-subitem-${sub.id}`}
                                  title={sub.title}
                                  onClick={() => {
                                    setActiveTab('inventory');
                                    onSelectInventorySubTab?.(sub.id);
                                  }}
                                  className={`w-full flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg text-right transition-colors cursor-pointer text-[11px] ${
                                    isSubActive
                                      ? 'bg-emerald-600 text-white font-bold shadow-xs'
                                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                                  }`}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <SubIcon
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        isSubActive ? 'text-white' : 'text-slate-400'
                                      }`}
                                    />
                                    <span className="truncate">{sub.label}</span>
                                  </span>
                                  {pending > 0 && (
                                    <span
                                      className={`shrink-0 min-w-[20px] h-[18px] px-1 rounded-md text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center border ${
                                        isSubActive
                                          ? 'bg-amber-300 text-amber-950 border-amber-200'
                                          : 'bg-amber-100 text-amber-900 border-amber-300'
                                      }`}
                                    >
                                      {toPersianDigits(pending)}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  }

                  // Standard Single-Line Nav Item
                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`sidebar-item-${item.id}`}
                      onClick={item.onClick}
                      title={isCollapsedDesktop ? item.title : undefined}
                      className={`w-full flex items-center rounded-xl transition-all cursor-pointer relative ${
                        isCollapsedDesktop
                          ? 'justify-center h-10 px-0'
                          : 'gap-2.5 px-2.5 py-2 text-right'
                      } ${
                        isActive
                          ? 'bg-emerald-50/90 text-emerald-950 font-bold border border-emerald-200/70'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70 font-medium'
                      }`}
                    >
                      {isActive && (
                        <span className="absolute right-0 top-2 bottom-2 w-1 bg-emerald-600 rounded-l-full" />
                      )}

                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-emerald-600' : 'text-slate-500'
                        }`}
                      />

                      {isCollapsedDesktop && ((item as { badgeCount?: number }).badgeCount || 0) > 0 && (
                        <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-md bg-rose-600 text-white border border-white text-[9px] font-black font-mono tabular-nums flex items-center justify-center shadow-2xs">
                          {toPersianDigits((item as { badgeCount?: number }).badgeCount || 0)}
                        </span>
                      )}

                      {!isCollapsedDesktop && (
                        <>
                          <span className="text-xs truncate flex-1">{item.label}</span>
                          {((item as { badgeCount?: number }).badgeCount || 0) > 0 && (
                            <span className="shrink-0 min-w-[20px] h-[18px] px-1.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center">
                              {toPersianDigits((item as { badgeCount?: number }).badgeCount || 0)}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Consolidated Footer: Quick Tools Row + User Bar */}
        <div className="p-2.5 border-t border-slate-100 bg-slate-50/50 shrink-0 space-y-2 relative">
          {/* Compact Update Status Banner */}
          {desktopUpdateNotice && (
            <div
              className={`rounded-xl border p-2 text-[11px] leading-relaxed shadow-xs transition-all ${
                isCollapsedDesktop
                  ? 'absolute bottom-full right-2 left-auto w-56 mb-2 z-50 shadow-lg'
                  : ''
              } ${
                desktopUpdateNotice.type === 'error'
                  ? 'bg-rose-50 border-rose-200 text-rose-800'
                  : desktopUpdateNotice.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-sky-50 border-sky-200 text-sky-900'
              }`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div className="flex items-start gap-1.5 min-w-0">
                  {desktopUpdateNotice.type === 'error' ? (
                    <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0 mt-0.5" />
                  ) : desktopUpdateNotice.type === 'success' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <RefreshCw className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5 animate-spin" />
                  )}
                  <span className="font-semibold break-words">{desktopUpdateNotice.message}</span>
                </div>
                {!isUpdatingApp && (
                  <button
                    type="button"
                    onClick={() => setDesktopUpdateNotice(null)}
                    className="text-slate-400 hover:text-slate-700 shrink-0 cursor-pointer"
                    aria-label="بستن پیام بروزرسانی"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {desktopUpdateNotice.canForceReload && !isUpdatingApp && (
                <button
                  type="button"
                  onClick={handleForceDesktopReload}
                  className="mt-1.5 w-full py-1 px-2 rounded-lg bg-white/80 hover:bg-white border border-emerald-200/80 text-emerald-800 font-bold text-[10px] transition-colors cursor-pointer"
                >
                  نوسازی کامل کش و بارگذاری مجدد
                </button>
              )}
            </div>
          )}

          {/* Compact Utility Row (Settings + Update) */}
          <div
            className={`grid gap-1.5 ${
              isCollapsedDesktop || !(currentUser?.role === 'admin' || currentUser?.permissions?.canAccessAdmin)
                ? 'grid-cols-1'
                : 'grid-cols-2'
            }`}
          >
            {(currentUser?.role === 'admin' || currentUser?.permissions?.canAccessAdmin) && (
              <button
                type="button"
                id="sidebar-btn-settings"
                onClick={onOpenSettings}
                className="flex items-center justify-center gap-1.5 h-8 px-2 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200/80 text-[11px] font-bold transition-colors cursor-pointer"
                title="تنظیمات سیستم"
              >
                <Settings className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                {!isCollapsedDesktop && <span className="truncate">تنظیمات</span>}
              </button>
            )}

            <button
              type="button"
              id="sidebar-btn-update-desktop"
              onClick={handleDesktopUpdateClick}
              disabled={isUpdatingApp || isCheckingUpdate}
              className={`relative flex items-center justify-center gap-1.5 h-8 px-2 rounded-lg border text-[11px] font-bold transition-all cursor-pointer disabled:opacity-75 ${
                hasAvailableUpdate
                  ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300 shadow-xs'
                  : 'bg-sky-50 hover:bg-sky-100 text-sky-800 border-sky-200/80'
              }`}
              title={
                hasAvailableUpdate
                  ? 'نسخه جدید آماده است — برای بروزرسانی کلیک کنید'
                  : 'بررسی بروزرسانی نسخه جدید و نوسازی برنامه'
              }
            >
              {hasAvailableUpdate && !isUpdatingApp && (
                <span aria-hidden="true" className="absolute -top-1 -left-1 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 ring-2 ring-white" />
                </span>
              )}
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${
                  hasAvailableUpdate ? 'text-emerald-600' : 'text-sky-600'
                } ${isUpdatingApp || isCheckingUpdate ? 'animate-spin' : ''}`}
              />
              {!isCollapsedDesktop && (
                <span className="truncate">
                  {isUpdatingApp
                    ? 'بروزرسانی...'
                    : isCheckingUpdate
                    ? 'بررسی...'
                    : hasAvailableUpdate
                    ? 'نسخه جدید'
                    : 'آپدیت'}
                </span>
              )}
            </button>
          </div>

          {/* User Profile Bar */}
          {currentUser ? (
            <div
              className={`rounded-xl bg-white border border-slate-200/80 p-1.5 flex items-center ${
                isCollapsedDesktop ? 'justify-center' : 'justify-between gap-2'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-xs shrink-0">
                  {(currentUser.fullName || currentUser.name) ? (currentUser.fullName || currentUser.name)!.charAt(0) : <User className="w-3.5 h-3.5" />}
                </div>

                {!isCollapsedDesktop && (
                  <div className="min-w-0 flex-1">
                    <span className="font-bold text-[11px] text-slate-800 block truncate leading-tight">
                      {currentUser.fullName || currentUser.name}
                    </span>
                    {roleBadge && (
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded inline-block max-w-full truncate mt-0.5 ${roleBadge.badgeBg} ${roleBadge.badgeText}`}
                      >
                        {roleBadge.label}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {!isCollapsedDesktop && (
                <div className="flex items-center gap-0.5 shrink-0">
                  {onRequestLogin && (
                    <button
                      type="button"
                      onClick={() => onRequestLogin(null)}
                      title="تغییر کاربر"
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {onLogout && (
                    <button
                      type="button"
                      onClick={onLogout}
                      title="خروج از حساب"
                      className="p-1.5 text-rose-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            onRequestLogin && (
              <button
                type="button"
                onClick={() => onRequestLogin(null)}
                className={`w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-bold flex items-center justify-center cursor-pointer transition-colors ${
                  isCollapsedDesktop ? 'h-8 px-0' : 'h-8 px-3 text-xs gap-1.5'
                }`}
                title="ورود کاربر"
              >
                <User className="w-3.5 h-3.5" />
                {!isCollapsedDesktop && <span>ورود کاربر</span>}
              </button>
            )
          )}

          {/* App Name & Version Footer */}
          <div
            className={`pt-1.5 border-t border-slate-200/70 flex items-center ${
              isCollapsedDesktop ? 'flex-col justify-center gap-0.5' : 'justify-between px-1'
            }`}
            title={`${APP_BRAND_NAME} — نسخه ${APP_VERSION_FA}`}
          >
            {isCollapsedDesktop ? (
              <>
                <span className="text-[10px] font-black text-slate-700 leading-none">
                  {APP_BRAND_NAME}
                </span>
                <span className="text-[9px] font-bold text-slate-500 font-mono leading-none">
                  نسخه {APP_VERSION_FA}
                </span>
              </>
            ) : (
              <>
                <span className="text-[11px] font-black text-slate-700 truncate">
                  {APP_BRAND_NAME}
                </span>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 border border-slate-300/60 px-1.5 py-0.5 rounded-md font-mono shrink-0">
                  نسخه {APP_VERSION_FA}
                </span>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* ========================================================================= */}
      {/* 2. MOBILE SIDEBAR DRAWER                                                  */}
      {/* ========================================================================= */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-50 md:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="منوی سایدبار موبایل"
        >
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
            aria-hidden="true"
          />

          <div className="relative w-72 max-w-[85vw] h-full bg-white shadow-2xl flex flex-col z-10">
            {/* Drawer Header */}
            <div className="h-14 px-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/70">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-emerald-600 flex items-center justify-center text-white shrink-0">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h2 className="font-black text-xs text-slate-800 truncate">
                    {safeSettings?.appName || safeSettings?.storeName || APP_BRAND_NAME}
                  </h2>
                  <p className="text-[10px] text-slate-400 truncate">
                    {toPersianDigits(currentDate)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                id="btn-close-mobile-sidebar"
                onClick={onCloseMobile}
                className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
                title="بستن منو"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Fast Action: New Invoice Button */}
            {isTabPermitted('new-invoice', currentUser, safeSettings) && (
              <div className="p-3 pb-1 shrink-0">
                <button
                  type="button"
                  id="mobile-drawer-new-invoice-btn"
                  onClick={() => {
                    onOpenNewInvoice();
                    onCloseMobile();
                  }}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5 px-3.5 rounded-xl transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2"
                >
                  <PlusCircle className="w-4 h-4 stroke-[2.4]" />
                  <span>صدور فاکتور جدید</span>
                </button>
              </div>
            )}

            {/* Navigation Links */}
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {navSections.map((section) => {
                const visibleItems = section.items.filter((it) => it.enabled);
                if (visibleItems.length === 0) return null;

                return (
                  <div key={section.title} className="space-y-1">
                    <span className="px-2 text-[10px] font-bold text-slate-400 block">
                      {section.title}
                    </span>

                    {visibleItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;

                      if (item.id === 'inventory') {
                        return (
                          <div key={item.id} className="space-y-1">
                            <div
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-right transition-all ${
                                isActive
                                  ? 'bg-emerald-50 text-emerald-950 font-bold border border-emerald-200'
                                  : 'text-slate-700 hover:bg-slate-50 font-medium'
                              }`}
                            >
                              <button
                                type="button"
                                id="mobile-drawer-item-inventory"
                                title={item.title}
                                onClick={() => {
                                  if (activeTab !== 'inventory') {
                                    setActiveTab('inventory');
                                    setIsInventoryExpanded(true);
                                  } else {
                                    setIsInventoryExpanded(!isInventoryExpanded);
                                  }
                                }}
                                className="flex items-center gap-2.5 flex-1 min-w-0 text-right cursor-pointer"
                              >
                                <Icon
                                  className={`w-4 h-4 shrink-0 ${
                                    isActive ? 'text-emerald-600' : 'text-slate-500'
                                  }`}
                                />
                                <span className="text-xs truncate flex-1">{item.label}</span>
                                {totalPendingSlips > 0 && (
                                  <span className="shrink-0 min-w-[20px] h-[18px] px-1.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center">
                                    {toPersianDigits(totalPendingSlips)}
                                  </span>
                                )}
                              </button>

                              <button
                                type="button"
                                id="mobile-drawer-inventory-accordion-toggle"
                                aria-expanded={isInventoryExpanded}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsInventoryExpanded(!isInventoryExpanded);
                                }}
                                className="w-6 h-6 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <ChevronDown
                                  className={`w-4 h-4 transition-transform ${
                                    isInventoryExpanded ? 'rotate-180 text-emerald-700' : ''
                                  }`}
                                />
                              </button>
                            </div>

                            {isInventoryExpanded && (
                              <div className="mr-3.5 pr-2.5 border-r border-slate-200 space-y-0.5">
                                {inventorySubItems.map((sub) => {
                                  const isSubActive =
                                    activeTab === 'inventory' &&
                                    (inventorySubTab || 'items') === sub.id;
                                  const SubIcon = sub.icon;
                                  const pending = sub.pendingCount || 0;
                                  return (
                                    <button
                                      key={sub.id}
                                      type="button"
                                      id={`mobile-drawer-subitem-${sub.id}`}
                                      title={sub.title}
                                      onClick={() => {
                                        setActiveTab('inventory');
                                        onSelectInventorySubTab?.(sub.id);
                                        onCloseMobile();
                                      }}
                                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-right text-xs transition-all cursor-pointer ${
                                        isSubActive
                                          ? 'bg-emerald-600 text-white font-bold'
                                          : 'text-slate-600 hover:bg-slate-100 font-medium'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 min-w-0">
                                        <SubIcon
                                          className={`w-3.5 h-3.5 shrink-0 ${
                                            isSubActive ? 'text-white' : 'text-slate-400'
                                          }`}
                                        />
                                        <span className="truncate">{sub.label}</span>
                                      </span>
                                      {pending > 0 && (
                                        <span
                                          className={`shrink-0 min-w-[20px] h-[18px] px-1 rounded-md text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center border ${
                                            isSubActive
                                              ? 'bg-amber-300 text-amber-950 border-amber-200'
                                              : 'bg-amber-100 text-amber-900 border-amber-300'
                                          }`}
                                        >
                                          {toPersianDigits(pending)}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          id={`mobile-drawer-item-${item.id}`}
                          onClick={item.onClick}
                          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-right transition-all cursor-pointer ${
                            isActive
                              ? 'bg-emerald-50 text-emerald-950 font-bold border border-emerald-200'
                              : 'text-slate-700 hover:bg-slate-50 font-medium'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive ? 'text-emerald-600' : 'text-slate-500'
                            }`}
                          />
                          <span className="text-xs truncate flex-1">{item.label}</span>
                          {((item as { badgeCount?: number }).badgeCount || 0) > 0 && (
                            <span className="shrink-0 min-w-[20px] h-[18px] px-1.5 rounded-md bg-rose-100 text-rose-800 border border-rose-200 text-[10px] font-black font-mono tabular-nums inline-flex items-center justify-center">
                              {toPersianDigits((item as { badgeCount?: number }).badgeCount || 0)}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* Mobile Drawer Footer */}
            <div className="p-3 border-t border-slate-100 bg-slate-50/70 space-y-2 shrink-0">
              <div className={`grid gap-2 ${(currentUser?.role === 'admin' || currentUser?.permissions?.canAccessAdmin) ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {(currentUser?.role === 'admin' || currentUser?.permissions?.canAccessAdmin) && (
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMobile();
                      onOpenSettings();
                    }}
                    className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-500" />
                    <span>تنظیمات</span>
                  </button>
                )}

                <button
                  type="button"
                  id="sidebar-btn-update-mobile"
                  onClick={handleUpdateAppCache}
                  disabled={isUpdatingApp}
                  className="flex items-center justify-center gap-1.5 py-2 px-2.5 bg-sky-50 border border-sky-200 rounded-xl text-xs font-bold text-sky-800 cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-sky-600 shrink-0 ${
                      isUpdatingApp ? 'animate-spin' : ''
                    }`}
                  />
                  <span>{isUpdatingApp ? 'در حال آپدیت' : 'آپدیت برنامه'}</span>
                </button>
              </div>

              {currentUser && (
                <div className="p-2 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {(currentUser.fullName || currentUser.name) ? (currentUser.fullName || currentUser.name)!.charAt(0) : <User className="w-3.5 h-3.5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-slate-900 block truncate">
                        {currentUser.fullName || currentUser.name}
                      </span>
                      {roleBadge && (
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded inline-block max-w-full truncate ${roleBadge.badgeBg} ${roleBadge.badgeText}`}
                        >
                          {roleBadge.label}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {onRequestLogin && (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMobile();
                          onRequestLogin(null);
                        }}
                        className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                        title="تعویض کاربر"
                      >
                        <ArrowRightLeft className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {onLogout && (
                      <button
                        type="button"
                        onClick={() => {
                          onCloseMobile();
                          onLogout();
                        }}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                        title="خروج"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* App Name & Version Footer */}
              <div className="pt-1.5 border-t border-slate-200/70 flex items-center justify-between px-1">
                <span className="text-[11px] font-black text-slate-700">
                  {APP_BRAND_NAME}
                </span>
                <span className="text-[10px] font-bold text-slate-600 bg-slate-200/70 border border-slate-300/60 px-1.5 py-0.5 rounded-md font-mono">
                  نسخه {APP_VERSION_FA}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
