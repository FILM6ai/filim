'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { BACKEND_URL } from '@/utils/backend';
import {
  FaHome,
  FaShoppingCart,
  FaBars,
  FaAngleDown,
} from 'react-icons/fa';
import Link from 'next/link';
import { MdOutlineLogin } from 'react-icons/md';
import { motion } from 'framer-motion';
import { logout } from '@/utils/authClient';

// Sections only an owner sees. An editor who types the URL anyway still gets
// nothing: the backend checks the role on every request, and hiding a link has
// never been a way to keep anyone out.
const ownerMenuItems = [
  {
    label: 'People',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/team',
    subMenu: [],
  },
  {
    label: 'Activity log',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/activity',
    subMenu: [],
  },
];

const menuItems = [
  {
    label: 'Pages',
    icon: <FaHome size={20} className='mr-3 text-white' />,
    link: '/',
    subMenu: [
      {
        label: 'Home',
        link: '/hero',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'Studio',
        link: '/studio',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'Production', 
        link: '/production',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'Festival',
        link: '/festival',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'FILM6 TV',
        link: '/film6tv',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'News',
        link: '/news',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'Contact',
        link: '/contact',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'Faq',
        link: '/faq',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'Legal pages',
        link: '/terms',
        icon: <FaHome size={16} className='mr-2' />,
      },
      {
        label: 'New design texts',
        link: '/texts',
        icon: <FaHome size={16} className='mr-2' />,
      },
    ],
  },
  {
    label: 'Menu',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/menu',
    subMenu: [], // no sub-menu, so should route
  },
  {
    label: 'Blogs',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/blog',
    subMenu: [], // no sub-menu, so should route
  },
  {
    label: 'Footer',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/footer',
    subMenu: [], // no sub-menu, so should route
  },
  {
    label: 'Email',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/email',
    subMenu: [], // no sub-menu, so should route
  },
  {
    label: 'Creator Space',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/creators',
    subMenu: [],
  },
  {
    label: 'Messages',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/messages',
    subMenu: [],
  },
  {
    label: 'Registrations',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/registrations',
    subMenu: [],
  },
  {
    label: 'Your account',
    icon: <FaShoppingCart size={20} className='mr-3 text-white' />,
    link: '/account',
    subMenu: [],
  },
];

const Sidebar = ({ isOpen, toggleSidebar, user }) => {
  const [showPopup, setShowPopup] = useState(false);
  const handleLogout = () => logout();
  const [openMenus, setOpenMenus] = useState({});

  const items =
    user?.role === 'owner' ? [...menuItems, ...ownerMenuItems] : menuItems;

  // New films / projects waiting for review in the Creator Space: shown as a
  // badge on its menu item, refreshed every minute.
  const [pending, setPending] = useState(0);
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    const load = () =>
      axios
        .get(`${BACKEND_URL}/api/creatoradmin/summary`)
        .then(({ data }) => live && setPending(data?.total || 0))
        .catch(() => {});
    load();
    const t = setInterval(load, 60000);
    return () => {
      live = false;
      clearInterval(t);
    };
  }, [user]);

  // Unread contact-form messages: badge on "Messages", refreshed every
  // minute and right after the Contact page marks them as read.
  const [unreadMsgs, setUnreadMsgs] = useState(0);
  useEffect(() => {
    if (!user) return undefined;
    let live = true;
    const load = () =>
      axios
        .get(`${BACKEND_URL}/api/form/unreadcount`)
        .then(({ data }) => live && setUnreadMsgs(data?.unread || 0))
        .catch(() => {});
    load();
    const t = setInterval(load, 60000);
    window.addEventListener('admin-messages-read', load);
    return () => {
      live = false;
      clearInterval(t);
      window.removeEventListener('admin-messages-read', load);
    };
  }, [user]);

  const toggleSubMenu = (label) => {
    setOpenMenus((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  return (
    <div
      className={`${
        isOpen ? 'w-56' : 'w-20'
      } transition-width duration-300 border-r min-h-screen fixed flex flex-col bg-black`}
    >
      {/* Sidebar Header */}
      <div className='p-4 flex items-center justify-between'>
        <h1
          className={`text-xl text-white font-bold transition-all duration-300 ${
            !isOpen && 'hidden'
          }`}
        >
          Dashboard
        </h1>
        <button className='text-white cursor-pointer' onClick={toggleSidebar}>
          <FaBars size={24} />
        </button>
      </div>

      {/* Who is signed in - with individual accounts this is no longer always
          the same anonymous "admin". */}
      {isOpen && user && (
        <div className='px-4 pb-3 border-b border-gray-800'>
          <p className='text-white text-sm truncate'>{user.name}</p>
          <p className='text-gray-400 text-xs truncate'>
            {user.role === 'owner' ? 'Owner' : 'Editor'}
          </p>
        </div>
      )}

      {/* Navigation Links */}
      <nav className='mt-4 flex-1 overflow-y-auto'>
        {items.map((menu) => (
          <div key={menu.label}>
            {menu.subMenu && menu.subMenu.length > 0 ? (
              // If submenu exists, clicking toggles the submenu
              <div
                className='flex items-center px-4 py-2 hover:bg-blue-500 group cursor-pointer'
                onClick={() => toggleSubMenu(menu.label)}
              >
                {menu.icon}
                <span
                  className={`text-white group-hover:text-white transition-all duration-300 ${
                    !isOpen && 'hidden'
                  }`}
                >
                  {menu.label}
                </span>
                {isOpen && (
                  <FaAngleDown
                    className={`ml-auto text-white transition-transform duration-300 ${
                      openMenus[menu.label] ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </div>
            ) : (
              // If no submenu, wrap the item with Link for navigation
              <Link href={menu.link}>
                <div className='relative flex items-center px-4 py-2 hover:bg-blue-500 group cursor-pointer'>
                  {menu.icon}
                  <span
                    className={`text-white group-hover:text-white transition-all duration-300 ${
                      !isOpen && 'hidden'
                    }`}
                  >
                    {menu.label}
                  </span>
                  {menu.link === '/messages' && unreadMsgs > 0 && (
                    <span
                      title={`${unreadMsgs} new message${unreadMsgs === 1 ? '' : 's'}`}
                      className={`${isOpen ? 'ml-auto' : 'absolute right-2 top-1'} rounded-full bg-yellow-400 px-2 text-xs font-bold text-black`}
                    >
                      {unreadMsgs}
                    </span>
                  )}
                  {menu.link === '/creators' && pending > 0 && (
                    <span
                      title={`${pending} waiting for review`}
                      className={`${isOpen ? 'ml-auto' : 'absolute right-2 top-1'} rounded-full bg-yellow-400 px-2 text-xs font-bold text-black`}
                    >
                      {pending}
                    </span>
                  )}
                </div>
              </Link>
            )}

            {/* Render submenu if it exists */}
            {menu.subMenu && menu.subMenu.length > 0 && (
              <div
                className={`ml-8 overflow-hidden transition-all duration-300 ${
                  openMenus[menu.label] ? 'max-h-96 text-white' : 'max-h-0'
                }`}
              >
                {menu.subMenu.map((sub) => (
                  <Link key={sub.label} href={sub.link}>
                    <div className='flex items-center px-4 py-2 hover:bg-blue-400 group'>
                      {sub.icon}
                      <span className='text-white group-hover:text-white transition-all duration-300'>
                        {sub.label}
                      </span>

                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
        {showPopup && (
          <motion.div className=' fixed top-0 bottom-0 right-0 left-0 inset-0 backdrop-blur-sm bg-opacity-50 z-50 flex justify-center items-center p-2'>
            <motion.div
              initial={{ opacity: 0.2, z: 50 }}
              transition={{ duration: 0.3 }}
              whileInView={{ opacity: 1, z: 0 }}
              viewport={{ once: true }}
              className='flex  shadow-2xl flex-col w-[100%] sm:max-w-[40%] sm:w-full text-gray-800 justify-center bg-white p-5 rounded-md'
            >
              <p className='text-sm font-semibold'>
                Are you sure you want to logout?
              </p>
              <p className='text-sm text-gray-500'>
                You can login back at any time. All the changes you've been made
                will not be lost.
              </p>
              <div className='flex gap-2 justify-end mt-2'>
                <button
                  className='px-3 cursor-pointer py-1 text-black transition duration-300 border rounded hover:bg-gray-100'
                  onClick={() => setShowPopup(false)}
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleLogout();
                    setShowPopup(false);
                  }}
                  className='px-3 py-1 cursor-pointer bg-red-600 text-white hover:bg-red-500 rounded transition-all'
                >
                  Logout
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
        <div
          onClick={() => setShowPopup(true)}
          className='flex items-center gap-2.5  cursor-pointer px-4 py-2 hover:bg-blue-600 text-white hover:text-white  transition-all duration-300 '
        >
          <MdOutlineLogin fontSize={22} />

          <button className=' cursor-pointer '>Logout</button>
        </div>
      </nav>
    </div>
  );
};

export default Sidebar;
