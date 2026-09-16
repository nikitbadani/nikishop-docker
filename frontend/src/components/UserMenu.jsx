import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronDown, ClipboardList, LogOut, Settings, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './UserMenu.css';

export default function UserMenu() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const go = (path) => {
    setOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    setOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <div className="user-menu" ref={rootRef}>
      <button type="button" className="user-menu__trigger" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="user-menu__avatar"><User size={17} strokeWidth={2} /></span>
        <span className="user-menu__name">{user}</span>
        <ChevronDown size={15} className={`user-menu__chevron${open ? ' is-open' : ''}`} />
      </button>

      {open && (
        <div className="user-menu__panel" role="menu">
          <button type="button" className="user-menu__item" role="menuitem" onClick={() => go('/orders')}>
            <ClipboardList size={17} strokeWidth={1.75} /> Past orders
          </button>
          <button type="button" className="user-menu__item" role="menuitem" onClick={() => go('/account')}>
            <Settings size={17} strokeWidth={1.75} /> Edit account
          </button>
          <div className="user-menu__divider" />
          <button type="button" className="user-menu__item user-menu__item--danger" role="menuitem" onClick={handleLogout}>
            <LogOut size={17} strokeWidth={1.75} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
