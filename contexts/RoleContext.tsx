'use client';

import React, {
  Suspense,
  createContext,
  useContext,
  useState,
  useMemo,
  useEffect,
  useCallback,
} from 'react';
import { usePathname } from 'next/navigation';
import type { AcademicStatus, Role, UnifiedAccountType, User } from '@/types';
import { mockCurrentUser } from '@/lib/mockData';
import {
  getSessionAction,
  toggleAcademicStatusAction,
  logoutAction,
} from '@/app/(auth)/actions';

export interface NotificationItem {
  id: string;
  category: 'Pesanan' | 'Escrow' | 'Sistem';
  title: string;
  desc: string;
  time: string;
  read: boolean;
  route: string;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'ntf-1',
    category: 'Pesanan',
    title: 'Hasil kerja #ORD-2026-881 siap direview',
    desc: 'Anisa Salsabila telah mengunggah hasil akhir. Periksa dan ACC untuk mencairkan Escrow.',
    time: '15 mnt lalu',
    read: false,
    route: '/pesanan',
  },
  {
    id: 'ntf-2',
    category: 'Escrow',
    title: 'Dana Escrow #ORD-2026-870 aktif',
    desc: 'Rp 150.000 telah diamankan di Rekening Bersama Studance.',
    time: '2 jam lalu',
    read: false,
    route: '/dompet',
  },
  {
    id: 'ntf-3',
    category: 'Sistem',
    title: 'Selamat datang di Studance 2026',
    desc: 'Lengkapi profil atau verifikasi email .ac.id untuk mulai membuka jasa.',
    time: '1 hari lalu',
    read: true,
    route: '/profil',
  },
];

export interface RoleContextType {
  /** Tipe akun terpadu Studance: 'guest' | 'user' | 'mahasiswa' | 'admin' */
  accountType: UnifiedAccountType;
  /** Apakah pengguna sudah masuk (bukan Guest) */
  isAuthenticated: boolean;
  /** Apakah pembacaan sesi awal masih berlangsung */
  isLoadingSession: boolean;
  /** Data pengguna sesi aktif (null jika Guest) */
  sessionUser: User | null;
  /** Status akademik Mahasiswa Terverifikasi ('aktif' | 'sibuk') */
  academicStatus: AcademicStatus;
  /** Toggle status akademik Aktif / Sibuk */
  toggleAcademicStatus: () => Promise<void>;
  /** Menyegarkan ulang data sesi dari cookie server */
  refreshSession: () => Promise<void>;
  /** Keluar dari sesi */
  logout: () => Promise<void>;
  /** Daftar notifikasi aplikasi */
  notifications: NotificationItem[];
  /** Jumlah notifikasi belum dibaca */
  unreadNotifCount: number;
  /** Jumlah chat belum dibaca */
  unreadChatCount: number;
  /** Tandai satu notifikasi telah dibaca */
  markNotificationRead: (id: string) => void;
  /** Tandai semua notifikasi telah dibaca */
  markAllNotificationsRead: () => void;

  // ─── Kompatibilitas Mundur (Legacy RoleContext API) ───
  activeRole: Role;
  setActiveRole: (role: Role) => void;
  toggleRole: () => void;
  isVerifiedStudent: boolean;
  setIsVerifiedStudent: (verified: boolean) => void;
  currentUser: User;
}

const RoleContext = createContext<RoleContextType | undefined>(undefined);

function SessionPathWatcher({
  onSync,
}: {
  onSync: () => void;
}) {
  const pathname = usePathname();
  useEffect(() => {
    onSync();
  }, [pathname, onSync]);
  return null;
}

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [sessionUser, setSessionUser] = useState<User | null>(null);
  const [isLoadingSession, setIsLoadingSession] = useState<boolean>(true);
  const [academicStatus, setAcademicStatus] = useState<AcademicStatus>('aktif');
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [unreadChatCount] = useState<number>(1);

  // Legacy fallback state jika komponen lama memanggil setActiveRole/setIsVerifiedStudent
  const [legacyRole, setLegacyRole] = useState<Role>('CLIENT');

  const applySessionSnapshot = useCallback(
    (sesi: Awaited<ReturnType<typeof getSessionAction>>) => {
      if (!sesi) {
        setSessionUser(null);
        setAcademicStatus('aktif');
      } else {
        const mapped: User = {
          id: sesi.id,
          name: sesi.nama,
          email: sesi.email,
          activeRole: sesi.role,
          isVerifiedStudent: Boolean(sesi.isVerifiedStudent),
          isAdmin: Boolean(sesi.isAdmin || sesi.role === 'ADMIN'),
          academicStatus: sesi.academicStatus === 'sibuk' ? 'sibuk' : 'aktif',
          campusName: sesi.campusName,
          campusDomain: sesi.email.includes('@')
            ? sesi.email.split('@')[1]
            : undefined,
          studentId: sesi.nim,
          major: sesi.major,
          avatarUrl: '',
          skills: [],
        };
        setSessionUser(mapped);
        setAcademicStatus(mapped.academicStatus || 'aktif');
        setLegacyRole(sesi.role);
      }
      setIsLoadingSession(false);
    },
    []
  );

  const refreshSession = useCallback(async () => {
    try {
      const sesi = await getSessionAction();
      applySessionSnapshot(sesi);
    } catch {
      setSessionUser(null);
      setIsLoadingSession(false);
    }
  }, [applySessionSnapshot]);

  const triggerBackgroundSync = useCallback(() => {
    getSessionAction()
      .then((sesi) => {
        applySessionSnapshot(sesi);
      })
      .catch(() => {
        setSessionUser(null);
        setIsLoadingSession(false);
      });
  }, [applySessionSnapshot]);

  useEffect(() => {
    triggerBackgroundSync();
  }, [triggerBackgroundSync]);

  const toggleAcademicStatus = useCallback(async () => {
    if (!sessionUser?.isVerifiedStudent) return;
    const optimistic: AcademicStatus =
      academicStatus === 'aktif' ? 'sibuk' : 'aktif';
    setAcademicStatus(optimistic);
    setSessionUser((prev) =>
      prev ? { ...prev, academicStatus: optimistic } : null
    );

    const res = await toggleAcademicStatusAction();
    if (res.success && res.academicStatus) {
      setAcademicStatus(res.academicStatus);
      setSessionUser((prev) =>
        prev ? { ...prev, academicStatus: res.academicStatus } : null
      );
    }
  }, [academicStatus, sessionUser]);

  const logout = useCallback(async () => {
    setSessionUser(null);
    await logoutAction();
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const accountType: UnifiedAccountType = useMemo(() => {
    if (!sessionUser) return 'guest';
    if (sessionUser.isAdmin || sessionUser.activeRole === 'ADMIN') return 'admin';
    if (sessionUser.isVerifiedStudent) return 'mahasiswa';
    return 'user';
  }, [sessionUser]);

  const isVerifiedStudent = Boolean(sessionUser?.isVerifiedStudent);
  const activeRole: Role = sessionUser?.activeRole ?? legacyRole;

  const currentUser: User = useMemo(() => {
    if (sessionUser) {
      return {
        ...sessionUser,
        academicStatus,
      };
    }
    return {
      ...mockCurrentUser,
      activeRole,
      isVerifiedStudent: false,
    };
  }, [sessionUser, academicStatus, activeRole]);

  const unreadNotifCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const setIsVerifiedStudent = useCallback((verified: boolean) => {
    setSessionUser((prev) =>
      prev ? { ...prev, isVerifiedStudent: verified } : prev
    );
  }, []);

  return (
    <RoleContext.Provider
      value={{
        accountType,
        isAuthenticated: Boolean(sessionUser),
        isLoadingSession,
        sessionUser,
        academicStatus,
        toggleAcademicStatus,
        refreshSession,
        logout,
        notifications,
        unreadNotifCount,
        unreadChatCount,
        markNotificationRead,
        markAllNotificationsRead,
        activeRole,
        setActiveRole: setLegacyRole,
        toggleRole: () =>
          setLegacyRole((r) => (r === 'STUDENT' ? 'CLIENT' : 'STUDENT')),
        isVerifiedStudent,
        setIsVerifiedStudent,
        currentUser,
      }}
    >
      <Suspense fallback={null}>
        <SessionPathWatcher onSync={triggerBackgroundSync} />
      </Suspense>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextType {
  const context = useContext(RoleContext);
  if (!context) {
    throw new Error('useRole must be used within a RoleProvider');
  }
  return context;
}

export default RoleContext;
