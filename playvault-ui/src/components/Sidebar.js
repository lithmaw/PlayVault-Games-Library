import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Ellipsis, EyeOff, Flame, Heart, Lock, LayoutGrid, Plus, Star, Users, LogOut } from 'lucide-react';
import { motion, AnimatePresence } from "motion/react";
import { ReactComponent as Logo } from '../Logo.svg';

const ADMIN_AUTH_KEY = 'playvault:adminAuthed';
const getAdminAuthed = () => localStorage.getItem(ADMIN_AUTH_KEY) === 'true';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  const [adminLoginOpen, setAdminLoginOpen] = useState(false);
  const [adminUser, setAdminUser] = useState('');
  const [adminPass, setAdminPass] = useState('');
  const [adminError, setAdminError] = useState('');
  const [intendedAdminPath, setIntendedAdminPath] = useState('/admin/add-game');
  const isAdminAuthed = useMemo(() => getAdminAuthed(), []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onMouseDown = (e) => {
      if (!menuRef.current) return;
      if (!menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('mousedown', onMouseDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  useEffect(() => {
    setMenuOpen(false);
    setAdminLoginOpen(false);
    setAdminError('');
  }, [location.pathname]);

  const navItem = (to, label, Icon, isActive) => (
    <Link
      to={to}
      className={[
        'flex items-center gap-3 px-4 py-3 rounded-lg text-sm transition-colors',
        isActive
          ? 'bg-[#FF7021] text-black font-semibold'
          : 'text-neutral-400 hover:text-white font-medium hover:bg-[#FF7021]/5',
      ].join(' ')}
    >
      <Icon size={18} />
      {label}
    </Link>
  );

  const onLogout = () => {
    localStorage.removeItem(ADMIN_AUTH_KEY);
    navigate('/');
  };

  const onAdminClick = () => {
    if (getAdminAuthed()) {
      navigate('/admin/add-game');
      return;
    }
    setIntendedAdminPath('/admin/add-game');
    setAdminLoginOpen(true);
    setAdminError('');
    setAdminUser('');
    setAdminPass('');
  };

  const onCouponClick = () => {
    if (getAdminAuthed()) {
      navigate('/admin/add-coupon');
      return;
    }
    setIntendedAdminPath('/admin/add-coupon');
    setAdminLoginOpen(true);
    setAdminError('');
    setAdminUser('');
    setAdminPass('');
  };

  const submitAdminLogin = (e) => {
    e?.preventDefault?.();
    if (adminUser === 'admin' && adminPass === 'pass') {
      localStorage.setItem(ADMIN_AUTH_KEY, 'true');
      setAdminLoginOpen(false);
      navigate(intendedAdminPath);
      return;
    }
    setAdminError('Invalid credentials.');
  };

  return (
    <div className="w-[280px] h-[100%] border border-[#1B1B1B] flex flex-col rounded-lg">
      {/* User Profile Card */}
      <div className="bg-[#FF7021] text-black rounded-lg p-3 flex items-center justify-between relative" ref={menuRef}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-black rounded-full overflow-hidden flex-shrink-0">
            <img
              src="https://i.ibb.co/JjDSjJKd/pfp.png"
              alt="Avatar"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-[20px] leading-tight">Lithma</span>
            <span className="text-[12px] font-medium text-black/50">@lithmaw</span>
          </div>
        </div>

        <button
          type="button"
          aria-label="User options"
          onClick={() => setMenuOpen((v) => !v)}
          className="text-black"
        >
          <Ellipsis size={20} />
        </button>
        <AnimatePresence>
          {menuOpen && (
            <motion.div className="absolute right-0 top-8 mt-5 z-50 w-[200px] rounded-xl border border-[#1B1B1B] bg-[#0F0F0F] text-white shadow-2xl overflow-hidden drop-shadow-lg"
              initial={{ y: -20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}>

              <button
                type="button"
                onClick={onAdminClick}
                className="w-full text-left px-3 py-2.5 hover:bg-white/10 transition text-sm flex items-center gap-2"
              >
                <Plus size={16} />
                Add Game
                {isAdminAuthed && <span className="ml-auto text-xs text-white/60">logged in</span>}
              </button>
              <button
                type="button"
                onClick={onCouponClick}
                className="w-full text-left px-3 py-2.5 hover:bg-white/10 transition text-sm flex items-center gap-2"
              >
                <Plus size={16} />
                Add Coupon
                {isAdminAuthed && <span className="ml-auto text-xs text-white/60">logged in</span>}
              </button>

              <AnimatePresence>
                {adminLoginOpen && (
                  <motion.div className="px-3 pb-3"
                    initial={{ y: -20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}>
                    <div className="mt-2 rounded-lg border border-white/10 bg-white/5 p-3">
                      <div className="text-xs uppercase tracking-widest text-white/60">Admin login</div>
                      <form className="mt-2 space-y-2" onSubmit={submitAdminLogin}>
                        <input
                          value={adminUser}
                          onChange={(e) => {
                            setAdminUser(e.target.value);
                            if (adminError) setAdminError('');
                          }}
                          placeholder="Username"
                          className="w-full rounded-lg bg-black/40 border border-[#1B1B1B] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[#FF7021]/50"
                          autoComplete="username"
                        />
                        <input
                          value={adminPass}
                          onChange={(e) => {
                            setAdminPass(e.target.value);
                            if (adminError) setAdminError('');
                          }}
                          placeholder="Password"
                          type="password"
                          className="w-full rounded-lg bg-black/40 border border-[#1B1B1B] px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[#FF7021]/50"
                          autoComplete="current-password"
                        />
                        {adminError && (
                          <div className="text-xs text-red-200">{adminError}</div>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="submit"
                            className="flex-1 rounded-lg bg-[#FF7021] text-black py-2 text-sm font-semibold hover:brightness-95 transition"
                          >
                            Unlock
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setAdminLoginOpen(false);
                              setAdminError('');
                            }}
                            className="flex-1 rounded-lg bg-white/10 text-white py-2 text-sm font-medium hover:bg-white/15 transition"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="h-px bg-white/10" />

              {isAdminAuthed && <button
                type="button"
                onClick={onLogout}
                className="w-full text-left px-3 py-2.5 hover:bg-[#FF0000]/5 transition text-sm text-red-500 flex gap-2 items-center"
              >
                <LogOut size={16} />
                Log out
              </button>}
            </motion.div>

          )}
        </AnimatePresence>
      </div>

      {/* Navigation Menu */}
      <div className="h-[100%] flex flex-col align-middle justify-between py-6 px-6">
        <nav className="space-y-1.5">
          {navItem('/', 'Games Catalog', LayoutGrid, location.pathname === '/')}
          <button
            type=""
            className="w-full flex items-center gap-3 text-neutral-600 px-4 py-3 rounded-lg font-medium text-sm justify-between cursor-not-allowed"
          ><div className='flex gap-3'><Flame size={18} />
              Upcoming Games
            </div>

            <div><Lock size={18} /></div>
          </button>
          <button
            type="button"
            className="w-full flex items-center gap-3 text-neutral-400 px-4 py-3 rounded-lg font-medium text-sm justify-between cursor-not-allowed"
          ><div className='flex gap-3'>
              <Users size={18} />
              Community
            </div>

            <div className="w-fit text-[10px] rounded-lg px-2 bg-[#FF7021]/25 text-[#FF7021]">
              COMING SOON
            </div>
          </button>
          {navItem('/pages/wishlist', 'Wishlist', Heart, location.pathname === '/pages/wishlist')}
          {navItem('/pages/private', 'Private', EyeOff, location.pathname === '/pages/private')}
        </nav>

        <div className="flex items-center w-full h-auto">
  <Logo className="app-logo w-full h-auto opacity-10" />
</div>
      </div>
    </div>
  );
}