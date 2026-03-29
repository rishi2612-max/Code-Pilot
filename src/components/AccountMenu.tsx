"use client";

import { useEffect, useState } from "react";
import { 
  User, 
  LogOut, 
  Settings, 
  ChevronDown, 
  Database,
  Key
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/utils/supabase/client";
import { syncLocalToSupabase } from "@/lib/database";
import AuthModal from "./AuthModal";

export default function AccountMenu() {
  const [user, setUser] = useState<any>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  
  const supabase = createClient();

  useEffect(() => {
    let isSynced = false;

    const getUserData = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      setUser(user);
      if (user && !isSynced) {
        handleInitialSync();
        isSynced = true;
      }
    };
    getUserData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (_event === 'SIGNED_IN' && !isSynced) {
        handleInitialSync();
        isSynced = true;
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleInitialSync = async () => {
    setIsSyncing(true);
    await syncLocalToSupabase();
    setIsSyncing(false);
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    window.location.reload();
  };

  if (!user) {
    return (
      <>
        <button
          onClick={() => setIsAuthModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] hover:border-[var(--accent-blue)] transition-all text-sm font-medium"
        >
          <User className="w-4 h-4 text-[var(--accent-blue)]" />
          Sign In
        </button>
        <AuthModal 
          isOpen={isAuthModalOpen} 
          onClose={() => setIsAuthModalOpen(false)} 
        />
      </>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsMenuOpen(!isMenuOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--border-primary)] hover:bg-[var(--bg-hover)] transition-all"
      >
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[var(--accent-blue)] to-[var(--accent-purple)] flex items-center justify-center text-xs font-bold text-white uppercase">
          {user.email?.[0] ?? "U"}
        </div>
        <div className="hidden md:block text-left">
          <p className="text-[10px] text-[var(--text-muted)] leading-none mb-1">Signed in as</p>
          <p className="text-xs font-semibold truncate max-w-[120px]">{user.email}</p>
        </div>
        <ChevronDown className={`w-4 h-4 text-[var(--text-muted)] transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {isMenuOpen && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-2 w-56 z-50 glass-card p-2 shadow-2xl border-[var(--border-primary)]"
            >
              <div className="px-3 py-2 mb-2 border-b border-[var(--border-primary)]">
                <p className="text-[10px] font-bold text-[var(--accent-purple)] uppercase tracking-wider">Account</p>
              </div>
              
              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-hover)] text-sm transition-colors text-left group">
                <Settings className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-blue)] transition-colors" />
                <span>Profile Settings</span>
              </button>
              
              <button 
                onClick={handleInitialSync}
                disabled={isSyncing}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-hover)] text-sm transition-colors text-left group"
              >
                <Database className={`w-4 h-4 text-[var(--text-muted)] group-hover:text-[var(--accent-cyan)] transition-colors ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Sync Cloud Data'}</span>
              </button>

              <button className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-[var(--bg-hover)] text-sm transition-colors text-left group">
                <Key className="w-4 h-4 text-[var(--text-muted)] group-hover:text-amber-400 transition-colors" />
                <span>Manage API Keys</span>
              </button>

              <div className="mt-2 pt-2 border-t border-[var(--border-primary)]">
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-red-500/10 text-red-400 text-sm transition-colors text-left group"
                >
                  <LogOut className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  <span>Log Out</span>
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
