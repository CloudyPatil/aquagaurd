import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Trophy, Plus, User } from 'lucide-react';

export const Navbar: React.FC = () => {
  const location = useLocation();

  const navItems = [
    { path: '/citizen/dashboard', icon: Home, label: 'Home' },
    { path: '/citizen/leaderboard', icon: Trophy, label: 'Leaderboard' },
    { path: '/citizen/report', icon: Plus, label: 'Report', highlight: true },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 z-50 md:hidden">
      <div className="flex justify-around items-center h-16">
        {navItems.map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;

          if (item.highlight) {
            return (
              <Link
                key={item.path}
                to={item.path}
                className="flex items-center justify-center w-14 h-14 -mt-6 bg-primary-500 text-white rounded-full shadow-lg hover:bg-primary-600 transition"
              >
                <Icon size={28} />
              </Link>
            );
          }

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex flex-col items-center justify-center flex-1 h-full transition ${
                isActive ? 'text-primary-500' : 'text-gray-600'
              }`}
            >
              <Icon size={24} />
              <span className="text-xs mt-1">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};