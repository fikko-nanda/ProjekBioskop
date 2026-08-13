import React from 'react';
import {
  FaFilm,
  FaHourglassHalf,
  FaClock,
  FaTag,
  FaTicketAlt,
  FaLock,
  FaBan,
  FaInfoCircle,
  FaSearch,
  FaPlus,
  FaEdit,
  FaTrash,
  FaTimes,
  FaCamera,
  FaSync,
  FaExclamationTriangle,
  FaCouch,
} from 'react-icons/fa';

export const IconFilm = FaFilm;
export const IconHourglass = FaHourglassHalf;
export const IconClock = FaClock;
export const IconTag = FaTag;
export const IconTicket = FaTicketAlt;
export const IconLock = FaLock;
export const IconBan = FaBan;
export const IconInfo = FaInfoCircle;
export const IconSearch = FaSearch;
export const IconPlus = FaPlus;
export const IconEdit = FaEdit;
export const IconTrash = FaTrash;
export const IconClose = FaTimes;

// Icon Tambahan untuk Scanner Tiket
export const IconCamera = FaCamera;
export const IconSync = FaSync;
export const IconWarning = FaExclamationTriangle;
export const IconSeat = FaCouch;

export const IconX: React.FC<{ size?: number; className?: string }> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <line x1="18" y1="6" x2="6" y2="18"></line>
    <line x1="6" y1="6" x2="18" y2="18"></line>
  </svg>
);

export const IconCheck: React.FC<{ size?: number; className?: string }> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <polyline points="20 6 9 17 4 12"></polyline>
  </svg>
);

export const IconUsers: React.FC<{ size?: number; className?: string }> = ({ size = 20, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);