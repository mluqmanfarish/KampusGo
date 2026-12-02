import React from 'react';
import {
  Bell,
  ChevronRight,
  Download,
  Fingerprint,
  Globe,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Store,
  Sun,
  UserCheck,
} from 'lucide-react';
import type { DeviceAuthState } from '../lib/deviceAuth';
import { LANGUAGE_LABELS, t } from '../lib/i18n';
import { KampusGoAppIcon } from './KampusGoBrand';
import { TransactionVerifier } from './TransactionVerifier';
import type { AppMode, Language, StoreState } from '../types';

interface SettingsPageProps {
  mode: AppMode;
  onChangeMode: (nextMode: AppMode) => void;
  lang: Language;
  onChangeLang: (nextLang: Language) => void;
  darkMode: boolean;
  onChangeDarkMode: (dark: boolean) => void;
  canFullscreen: boolean;
  isFullscreen: boolean;
  autoFullscreen: boolean;
  onChangeAutoFullscreen: (enabled: boolean) => void;
  onToggleFullscreen: () => Promise<void>;
  deviceAuth: DeviceAuthState;
  onOpenDeviceAuth: () => void;
  onLockNow: () => void;
  unreadCount: number;
  onOpenNotifications: () => void;
  onExportCsv: () => void;
  store: StoreState;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  mode,
  onChangeMode,
  lang,
  onChangeLang,
  darkMode,
  onChangeDarkMode,
  canFullscreen,
  isFullscreen,
  autoFullscreen,
  onChangeAutoFullscreen,
  onToggleFullscreen,
  deviceAuth,
  onOpenDeviceAuth,
  onLockNow,
  unreadCount,
  onOpenNotifications,
  onExportCsv,
  store,
}) => {
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page Title Header */}
      <div className="flex items-center gap-3">
        <KampusGoAppIcon className="w-10 h-10 rounded-xl shadow-xs shrink-0" />
        <div>
          <p className="text-xs font-medium text-brand-ink dark:text-brand-glow">
            KampusGo Preferences &amp; Tools
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white">
            {t(lang, 'settingsTitle')}
          </h1>
        </div>
      </div>

      {/* 1. App Mode Selection (Moved here from removed Top Bar) */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-zinc-900 dark:text-white">
              App Workspace Mode
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Switch between Student ordering/courier mode and Campus Cafe operations
            </p>
          </div>
          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-brand/12 text-brand-ink dark:text-brand-glow shrink-0">
            {mode === 'user' ? t(lang, 'userMode') : t(lang, 'cafeMode')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onChangeMode('user')}
            className={`text-left rounded-2xl p-4 border transition-colors ${
              mode === 'user'
                ? 'border-brand bg-brand/10'
                : 'border-black/8 dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.03] hover:border-brand/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    mode === 'user'
                      ? 'bg-brand-solid text-white'
                      : 'bg-zinc-200 dark:bg-white/10 text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  <UserCheck className="w-4.5 h-4.5" />
                </div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                  {t(lang, 'userMode')}
                </span>
              </div>
              {mode === 'user' && (
                <span className="text-[11px] font-semibold text-brand-ink dark:text-brand-glow">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              Order food from campus cafes, claim courier gigs, manage parcel lockers, and track live routes.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChangeMode('cafe')}
            className={`text-left rounded-2xl p-4 border transition-colors ${
              mode === 'cafe'
                ? 'border-brand bg-brand/10'
                : 'border-black/8 dark:border-white/10 bg-zinc-50/70 dark:bg-white/[0.03] hover:border-brand/50'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                    mode === 'cafe'
                      ? 'bg-brand-solid text-white'
                      : 'bg-zinc-200 dark:bg-white/10 text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  <Store className="w-4.5 h-4.5" />
                </div>
                <span className="text-sm font-semibold text-zinc-900 dark:text-white">
                  {t(lang, 'cafeMode')}
                </span>
              </div>
              {mode === 'cafe' && (
                <span className="text-[11px] font-semibold text-brand-ink dark:text-brand-glow">
                  Active
                </span>
              )}
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              Accept incoming orders, update menu inventory, withdraw merchant payouts, and inspect analytics.
            </p>
          </button>
        </div>
      </section>

      {/* 2. Transaction QR Verifier */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6">
        <TransactionVerifier store={store} />
      </section>

      {/* 3. Appearance, Language, Display & Security */}
      <section className="surface-card rounded-[24px] overflow-hidden divide-y divide-black/6 dark:divide-white/8">
        {/* Theme */}
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {darkMode ? (
              <Moon className="w-4.5 h-4.5 text-brand-glow" />
            ) : (
              <Sun className="w-4.5 h-4.5 text-amber-500" />
            )}
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">Appearance</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Choose light daylight or dark obsidian theme
              </p>
            </div>
          </div>

          <div className="inline-flex p-1 rounded-full bg-zinc-100 dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={() => onChangeDarkMode(false)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                !darkMode
                  ? 'bg-white text-zinc-900 shadow-xs'
                  : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              Light
            </button>
            <button
              type="button"
              onClick={() => onChangeDarkMode(true)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                darkMode
                  ? 'bg-zinc-800 text-white shadow-xs'
                  : 'text-zinc-500'
              }`}
            >
              Dark
            </button>
          </div>
        </div>

        {/* Language */}
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Globe className="w-4.5 h-4.5 text-zinc-500 dark:text-zinc-400" />
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">Language</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Interface language ({LANGUAGE_LABELS[lang]})
              </p>
            </div>
          </div>

          <div className="inline-flex flex-wrap p-1 rounded-full bg-zinc-100 dark:bg-white/[0.06] gap-0.5">
            {(Object.keys(LANGUAGE_LABELS) as Language[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeLang(code)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  lang === code
                    ? 'bg-brand-solid text-white shadow-xs'
                    : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Full Screen by Default */}
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {isFullscreen ? (
              <Minimize2 className="w-4.5 h-4.5 text-brand dark:text-brand-glow" />
            ) : (
              <Maximize2 className="w-4.5 h-4.5 text-zinc-500 dark:text-zinc-400" />
            )}
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Full Screen Mode
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {autoFullscreen
                  ? 'Full screen by default is active across the workspace'
                  : 'Standard framed view — toggle to expand edge-to-edge'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChangeAutoFullscreen(!autoFullscreen)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                autoFullscreen
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-zinc-100 dark:bg-white/[0.07] text-zinc-600 dark:text-zinc-300'
              }`}
            >
              {autoFullscreen ? 'Default: On' : 'Default: Off'}
            </button>
            {canFullscreen && (
              <button
                type="button"
                onClick={() => void onToggleFullscreen()}
                className="px-3.5 py-1.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
              >
                {isFullscreen ? 'Exit Full Screen' : 'Enter Now'}
              </button>
            )}
          </div>
        </div>

        {/* Security & Biometrics */}
        <div className="px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Fingerprint
              className={`w-4.5 h-4.5 ${
                deviceAuth.enabled ? 'text-emerald-500' : 'text-zinc-400'
              }`}
            />
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Biometrics &amp; Security PIN
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {deviceAuth.enabled
                  ? `${deviceAuth.biometricEnrolled ? deviceAuth.deviceLabel : '4-digit PIN'} active`
                  : 'Protect wallet payouts and food checkouts'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {deviceAuth.enabled && (
              <button
                type="button"
                onClick={onLockNow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-zinc-100 dark:bg-white/[0.07] text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-white/15"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Lock Now</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenDeviceAuth}
              className="px-3.5 py-1.5 rounded-full bg-brand-solid text-white text-xs font-semibold hover:bg-brand-hover"
            >
              Manage
            </button>
          </div>
        </div>

        {/* Notifications */}
        <button
          type="button"
          onClick={onOpenNotifications}
          className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Bell className="w-4.5 h-4.5 text-brand dark:text-brand-glow" />
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                Notifications Center
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {unreadCount > 0
                  ? `${unreadCount} unread campus alerts`
                  : 'All notifications read'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-brand-solid text-white text-[11px] font-semibold font-mono-tabular flex items-center justify-center">
                {unreadCount}
              </span>
            )}
            <ChevronRight className="w-4 h-4 text-zinc-400" />
          </div>
        </button>

        {/* Export Daily Sales CSV */}
        <button
          type="button"
          onClick={onExportCsv}
          className="w-full px-5 py-4 flex items-center justify-between text-left hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
        >
          <div className="flex items-center gap-3">
            <Download className="w-4.5 h-4.5 text-zinc-500 dark:text-zinc-400" />
            <div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">
                {t(lang, 'exportReport')}
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Download daily campus orders, hourly traffic, and menu inventory CSV
              </p>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-zinc-400 shrink-0" />
        </button>
      </section>
    </div>
  );
};
