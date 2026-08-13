import React from 'react';

const SkeletonStyle: React.FC = () => (
  <style>{`
    @keyframes shimmer {
      0% { background-position: -200% 0; }
      100% { background-position: 200% 0; }
    }
    .skeleton-pulse {
      background: linear-gradient(90deg, #222222 25%, #383838 50%, #222222 75%);
      background-size: 200% 100%;
      animation: shimmer 0.7s infinite linear;
      border-radius: 4px;
    }
  `}</style>
);

// A. Skeleton Tabel yang Lebih Proporsional
export const TableRowSkeleton: React.FC<{ rows?: number }> = ({ rows = 4 }) => (
  <>
    <SkeletonStyle />
    {Array.from({ length: rows }).map((_, idx) => (
      <tr key={idx}>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '85%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '90%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '60%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '75%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '50%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '70%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '16px', width: '65%' }} /></td>
        <td style={{ padding: '12px', border: '1px solid #444' }}><div className="skeleton-pulse" style={{ height: '28px', width: '100%', borderRadius: '4px' }} /></td>
      </tr>
    ))}
  </>
);

// B. Skeleton Grid Kursi Bioskop
export const SeatGridSkeleton: React.FC = () => (
  <>
    <SkeletonStyle />
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(10, 1fr)', gap: '10px', margin: '30px 0' }}>
      {Array.from({ length: 30 }).map((_, col) => (
        <div key={col} className="skeleton-pulse" style={{ height: '35px', borderRadius: '4px' }} />
      ))}
    </div>
  </>
);